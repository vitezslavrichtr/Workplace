"""
Minimal RFC 6455 WebSocket server (stdlib only).

Deliberately dependency-free: the bridge already needs pycaw for Core Audio, and
asking a user to install an async web stack on top of that is friction for what
amounts to two local clients (the iCUE webview and a browser extension).

Scope: text/binary frames, fragmentation, ping/pong, close handshake, and the
required client-to-server unmasking. Extensions and subprotocols are not
negotiated, which is fine for the two clients this speaks to.
"""

import base64
import hashlib
import json
import socket
import struct
import sys
import threading
import traceback

GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

OP_CONT = 0x0
OP_TEXT = 0x1
OP_BINARY = 0x2
OP_CLOSE = 0x8
OP_PING = 0x9
OP_PONG = 0xA

MAX_MESSAGE_BYTES = 4 * 1024 * 1024

# A page on the open web must not be able to drive the local mixer just because
# the port is reachable from the loopback interface.
#
# The rule is deliberately "block remote web pages" rather than "allow a fixed
# list of schemes": embedded webviews are unpredictable about what they send in
# Origin (file://, null, a custom scheme, or an internal http://localhost server),
# and an allowlist that guesses wrong silently bricks the widget. So anything
# that is not a remote http(s) origin is accepted.
WEB_SCHEMES = ("http://", "https://")
LOOPBACK_HOSTS = ("localhost", "127.0.0.1", "[::1]", "::1")


class Connection(object):
    """One accepted WebSocket client."""

    def __init__(self, sock, addr, origin):
        self.sock = sock
        self.addr = addr
        self.origin = origin
        self.role = None          # 'widget' | 'extension', set by the app layer
        self.closed = False
        self._send_lock = threading.Lock()

    # ── sending ──────────────────────────────────────────────────────────
    def send_text(self, text):
        if isinstance(text, bytes):
            payload = text
        else:
            payload = text.encode("utf-8")
        return self._send_frame(OP_TEXT, payload)

    def send_json(self, obj):
        try:
            return self.send_text(json.dumps(obj, separators=(",", ":")))
        except (TypeError, ValueError):
            return False

    def ping(self):
        return self._send_frame(OP_PING, b"")

    def _send_frame(self, opcode, payload):
        if self.closed:
            return False
        header = bytearray()
        header.append(0x80 | opcode)          # FIN + opcode
        length = len(payload)
        if length < 126:
            header.append(length)             # server frames are never masked
        elif length < 65536:
            header.append(126)
            header.extend(struct.pack(">H", length))
        else:
            header.append(127)
            header.extend(struct.pack(">Q", length))
        try:
            with self._send_lock:
                if self.closed:
                    return False
                self.sock.sendall(bytes(header) + payload)
            return True
        except (OSError, socket.error):
            self.close()
            return False

    def close(self):
        if self.closed:
            return
        self.closed = True
        try:
            self.sock.shutdown(socket.SHUT_RDWR)
        except (OSError, socket.error):
            pass
        try:
            self.sock.close()
        except (OSError, socket.error):
            pass


class WebSocketServer(object):
    """
    Threaded WebSocket server. One thread per connection; callbacks run on that
    connection's thread, so anything touching shared state must lock (or, as the
    bridge does, hand the work to a single owner thread).
    """

    def __init__(self, host, port, on_message, on_open=None, on_close=None,
                 allow_web_origins=False, log=None):
        self.host = host
        self.port = port
        self.on_message = on_message
        self.on_open = on_open
        self.on_close = on_close
        self.allow_web_origins = allow_web_origins
        self.log = log or (lambda *a: None)

        self._server = None
        self._running = False
        self._clients = set()
        self._clients_lock = threading.Lock()

    # ── lifecycle ────────────────────────────────────────────────────────
    def start(self):
        self._server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self._server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self._server.bind((self.host, self.port))
        self._server.listen(16)
        self._running = True
        thread = threading.Thread(target=self._accept_loop, name="ws-accept")
        thread.daemon = True
        thread.start()
        return thread

    def stop(self):
        self._running = False
        if self._server:
            try:
                self._server.close()
            except (OSError, socket.error):
                pass
        for client in self.clients():
            client.close()

    def clients(self):
        with self._clients_lock:
            return list(self._clients)

    def broadcast_json(self, obj, predicate=None):
        try:
            text = json.dumps(obj, separators=(",", ":"))
        except (TypeError, ValueError):
            return 0
        sent = 0
        for client in self.clients():
            if predicate and not predicate(client):
                continue
            if client.send_text(text):
                sent += 1
        return sent

    # ── accept / handshake ───────────────────────────────────────────────
    def _accept_loop(self):
        while self._running:
            try:
                sock, addr = self._server.accept()
            except (OSError, socket.error):
                if self._running:
                    continue
                return
            thread = threading.Thread(
                target=self._handle_client, args=(sock, addr), name="ws-client")
            thread.daemon = True
            thread.start()

    def _handle_client(self, sock, addr):
        conn = None
        try:
            sock.settimeout(10)
            request = self._read_http_request(sock)
            if request is None:
                sock.close()
                return

            headers = self._parse_headers(request)
            key = headers.get("sec-websocket-key")
            upgrade = headers.get("upgrade", "").lower()
            if not key or upgrade != "websocket":
                self._refuse(sock, "400 Bad Request", "Not a WebSocket handshake")
                return

            origin = headers.get("origin", "")
            if not self._origin_allowed(origin):
                # Always visible: a silently refused handshake is otherwise
                # indistinguishable from "the bridge is not running".
                sys.stderr.write(
                    "[bridge] refused a connection from remote web origin %r.\n"
                    "         If this is your widget, rerun with --allow-web-origins.\n"
                    % origin)
                sys.stderr.flush()
                self._refuse(sock, "403 Forbidden", "Origin not allowed")
                return
            self.log("accepted handshake from %s (origin %r)" % (addr[0], origin))

            accept = base64.b64encode(
                hashlib.sha1((key + GUID).encode("ascii")).digest()).decode("ascii")
            sock.sendall((
                "HTTP/1.1 101 Switching Protocols\r\n"
                "Upgrade: websocket\r\n"
                "Connection: Upgrade\r\n"
                "Sec-WebSocket-Accept: %s\r\n"
                "\r\n" % accept).encode("ascii"))

            sock.settimeout(None)
            conn = Connection(sock, addr, origin)
            with self._clients_lock:
                self._clients.add(conn)
            if self.on_open:
                self.on_open(conn)

            self._read_loop(conn)
        except (OSError, socket.error):
            pass
        except Exception:
            self.log("client thread crashed:\n" + traceback.format_exc())
        finally:
            if conn is not None:
                conn.close()
                with self._clients_lock:
                    self._clients.discard(conn)
                if self.on_close:
                    try:
                        self.on_close(conn)
                    except Exception:
                        self.log("on_close failed:\n" + traceback.format_exc())
            else:
                try:
                    sock.close()
                except (OSError, socket.error):
                    pass

    def _origin_allowed(self, origin):
        if self.allow_web_origins:
            return True
        value = (origin or "").strip().lower()

        # Not a web page: file://, null, chrome-extension://, a webview's own
        # custom scheme, or no Origin header at all.
        if not value.startswith(WEB_SCHEMES):
            return True

        # A web origin, but served from this machine — that is software the user
        # already runs locally (including webviews backed by an internal HTTP
        # server), not an arbitrary site on the internet.
        authority = value.split("://", 1)[1].split("/", 1)[0]
        if authority.startswith("["):                 # IPv6 literal
            hostname = authority.split("]", 1)[0] + "]"
        else:
            hostname = authority.split(":", 1)[0]
        return hostname in LOOPBACK_HOSTS

    @staticmethod
    def _refuse(sock, status, message):
        try:
            body = message.encode("utf-8")
            sock.sendall((
                "HTTP/1.1 %s\r\n"
                "Content-Type: text/plain; charset=utf-8\r\n"
                "Content-Length: %d\r\n"
                "Connection: close\r\n"
                "\r\n" % (status, len(body))).encode("ascii") + body)
        except (OSError, socket.error):
            pass
        finally:
            try:
                sock.close()
            except (OSError, socket.error):
                pass

    @staticmethod
    def _read_http_request(sock):
        data = b""
        while b"\r\n\r\n" not in data:
            try:
                chunk = sock.recv(4096)
            except (OSError, socket.error):
                return None
            if not chunk:
                return None
            data += chunk
            if len(data) > 65536:
                return None
        return data.decode("latin-1", "replace")

    @staticmethod
    def _parse_headers(request):
        headers = {}
        for line in request.split("\r\n")[1:]:
            if not line:
                break
            if ":" not in line:
                continue
            name, _, value = line.partition(":")
            headers[name.strip().lower()] = value.strip()
        return headers

    # ── frame reading ────────────────────────────────────────────────────
    def _read_loop(self, conn):
        buffer = bytearray()
        buffer_opcode = None

        while not conn.closed:
            frame = self._read_frame(conn.sock)
            if frame is None:
                return
            fin, opcode, payload = frame

            if opcode == OP_CLOSE:
                conn._send_frame(OP_CLOSE, b"")
                return
            if opcode == OP_PING:
                conn._send_frame(OP_PONG, payload)
                continue
            if opcode == OP_PONG:
                continue

            if opcode == OP_CONT:
                if buffer_opcode is None:
                    return  # continuation without a start frame
            else:
                if buffer_opcode is not None:
                    return  # new message started before the previous finished
                buffer_opcode = opcode
                buffer = bytearray()

            buffer.extend(payload)
            if len(buffer) > MAX_MESSAGE_BYTES:
                return

            if not fin:
                continue

            message_opcode, message = buffer_opcode, bytes(buffer)
            buffer_opcode, buffer = None, bytearray()

            if message_opcode != OP_TEXT:
                continue
            try:
                text = message.decode("utf-8")
            except UnicodeDecodeError:
                return
            try:
                self.on_message(conn, text)
            except Exception:
                self.log("on_message failed:\n" + traceback.format_exc())

    @staticmethod
    def _recv_exact(sock, count):
        chunks = []
        remaining = count
        while remaining > 0:
            try:
                chunk = sock.recv(remaining)
            except (OSError, socket.error):
                return None
            if not chunk:
                return None
            chunks.append(chunk)
            remaining -= len(chunk)
        return b"".join(chunks)

    @classmethod
    def _read_frame(cls, sock):
        header = cls._recv_exact(sock, 2)
        if header is None:
            return None
        fin = bool(header[0] & 0x80)
        opcode = header[0] & 0x0F
        masked = bool(header[1] & 0x80)
        length = header[1] & 0x7F

        if length == 126:
            extra = cls._recv_exact(sock, 2)
            if extra is None:
                return None
            length = struct.unpack(">H", extra)[0]
        elif length == 127:
            extra = cls._recv_exact(sock, 8)
            if extra is None:
                return None
            length = struct.unpack(">Q", extra)[0]

        if length > MAX_MESSAGE_BYTES:
            return None

        # RFC 6455: every client-to-server frame must be masked.
        if not masked:
            return None
        mask = cls._recv_exact(sock, 4)
        if mask is None:
            return None

        payload = cls._recv_exact(sock, length) if length else b""
        if payload is None:
            return None
        if length:
            unmasked = bytearray(payload)
            for i in range(length):
                unmasked[i] ^= mask[i & 3]
            payload = bytes(unmasked)

        return fin, opcode, payload
