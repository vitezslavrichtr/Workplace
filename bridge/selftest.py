#!/usr/bin/env python3
"""
Mixer Bridge self-test.

Answers, in order, the questions that matter when the widget sits on
"Connecting to Mixer Bridge" forever:

  1. Is Python able to see the Core Audio libraries at all?
  2. Is the background task installed and running?
  3. Is anything listening on the bridge port?
  4. Does a WebSocket handshake succeed (i.e. is the origin policy in the way)?
  5. What does the bridge actually report — device and channels?

Run it in a second window while `run.bat` is running:

    py -3 selftest.py
    py -3 selftest.py --port 51999
"""

import argparse
import base64
import json
import os
import socket
import struct
import sys

DEFAULT_PORT = 51234
GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

PASS = "  [ OK ] "
FAIL = "  [FAIL] "
WARN = "  [warn] "
INFO = "         "


def check_python():
    print("1. Python")
    print(INFO + "version : %s" % sys.version.split()[0])
    print(INFO + "platform: %s" % sys.platform)
    if sys.version_info < (3, 9):
        print(WARN + "Python 3.9 or newer is recommended.")

    if sys.platform != "win32":
        print(WARN + "Not Windows — the bridge can only run the simulated mixer here.")
        return

    # Check each import the backend needs separately, so a single missing piece
    # is named instead of being reported as "Core Audio unavailable".
    essential = [
        ("comtypes", "import comtypes"),
        ("psutil", "import psutil"),
        ("pycaw", "import pycaw"),
        ("pycaw AudioUtilities", "from pycaw.pycaw import AudioUtilities"),
        ("pycaw IAudioEndpointVolume", "from pycaw.pycaw import IAudioEndpointVolume"),
    ]
    broken = False
    for label, statement in essential:
        try:
            exec(statement, {})
            print(PASS + label)
        except Exception as exc:
            broken = True
            print(FAIL + "%s -- %s" % (label, exc))

    try:
        exec("from pycaw.api.audiometerinformation import IAudioMeterInformation", {})
        print(PASS + "level meters")
    except Exception:
        print(WARN + "level meters unavailable - faders still work, just no level bar")

    if broken:
        print(INFO + "Fix: run START-HERE.bat again, or:")
        print(INFO + "     py -3 -m pip install pycaw comtypes psutil")
        return

    try:
        from pycaw.pycaw import AudioUtilities
        sessions = AudioUtilities.GetAllSessions()
        print(PASS + "Core Audio reachable — %d audio session(s) visible" % len(sessions))
        named = []
        for session in sessions:
            try:
                process = session.Process
                named.append(process.name() if process else "System Sounds")
            except Exception:
                continue
        if named:
            print(INFO + "apps making sound right now: %s" % ", ".join(sorted(set(named))))
    except Exception as exc:
        print(FAIL + "Core Audio call failed: %s" % exc)


def check_autostart(port):
    print("\n2. Automatic startup")
    try:
        import autostart
        for line in autostart.status(port):
            marker = FAIL if ("NOT" in line or "NO" in line.split(":")[-1]) else PASS
            print(marker + line)
    except Exception as exc:
        print(WARN + "could not read the background task state: %s" % exc)


def check_port(host, port):
    print("\n3. Bridge port %s:%d" % (host, port))
    sock = socket.socket()
    sock.settimeout(3)
    try:
        sock.connect((host, port))
        print(PASS + "something is listening")
        return True
    except Exception as exc:
        print(FAIL + "nothing is listening (%s)" % exc)
        print(INFO + "Fix: run START-HERE.bat once — it installs the background task.")
        return False
    finally:
        sock.close()


def handshake(host, port, origin):
    """Minimal client-side WebSocket handshake. Returns (socket, status_line)."""
    sock = socket.socket()
    sock.settimeout(5)
    sock.connect((host, port))

    key = base64.b64encode(os.urandom(16)).decode("ascii")
    request = (
        "GET / HTTP/1.1\r\n"
        "Host: %s:%d\r\n"
        "Upgrade: websocket\r\n"
        "Connection: Upgrade\r\n"
        "Sec-WebSocket-Key: %s\r\n"
        "Sec-WebSocket-Version: 13\r\n" % (host, port, key))
    if origin is not None:
        request += "Origin: %s\r\n" % origin
    request += "\r\n"
    sock.sendall(request.encode("ascii"))

    data = b""
    while b"\r\n\r\n" not in data:
        chunk = sock.recv(4096)
        if not chunk:
            break
        data += chunk
    status = data.split(b"\r\n", 1)[0].decode("latin-1", "replace")
    return sock, status


def check_origins(host, port):
    print("\n4. WebSocket handshake")
    # The widget's real Origin depends on how iCUE hosts the page, so try the
    # plausible shapes and report which ones the bridge accepts.
    candidates = [
        (None, "no Origin header"),
        ("null", "null (sandboxed page)"),
        ("file://", "file:// (local page)"),
        ("http://localhost:8080", "http://localhost (internal server)"),
        ("chrome-extension://abcdefghijklmnop", "browser extension"),
        ("https://example.com", "remote website (must be refused)"),
    ]
    results = {}
    for origin, label in candidates:
        try:
            sock, status = handshake(host, port, origin)
            sock.close()
            accepted = "101" in status
            results[label] = accepted
            print(("%s%-38s %s" % (PASS if accepted else WARN, label, status)))
        except Exception as exc:
            results[label] = False
            print(FAIL + "%-38s %s" % (label, exc))

    if not results.get("remote website (must be refused)", True):
        print(INFO + "Good: a remote web page cannot drive your mixer.")
    else:
        print(WARN + "A remote website was accepted — did you pass --allow-web-origins?")
    return any(v for k, v in results.items() if "remote" not in k)


def read_frame(sock):
    def exact(n):
        buf = b""
        while len(buf) < n:
            chunk = sock.recv(n - len(buf))
            if not chunk:
                return None
            buf += chunk
        return buf

    header = exact(2)
    if not header:
        return None
    length = header[1] & 0x7F
    if length == 126:
        length = struct.unpack(">H", exact(2))[0]
    elif length == 127:
        length = struct.unpack(">Q", exact(8))[0]
    payload = exact(length) if length else b""
    return payload


def check_state(host, port):
    print("\n5. Live data from the bridge")
    try:
        sock, status = handshake(host, port, "file://")
    except Exception as exc:
        print(FAIL + "could not connect: %s" % exc)
        return
    if "101" not in status:
        print(FAIL + "handshake refused: %s" % status)
        sock.close()
        return

    # Client frames must be masked; this is a masked text frame.
    def send(obj):
        payload = json.dumps(obj).encode("utf-8")
        mask = os.urandom(4)
        masked = bytearray(payload)
        for i in range(len(masked)):
            masked[i] ^= mask[i & 3]
        header = bytearray([0x81])
        if len(payload) < 126:
            header.append(0x80 | len(payload))
        else:
            header.append(0x80 | 126)
            header.extend(struct.pack(">H", len(payload)))
        sock.sendall(bytes(header) + mask + bytes(masked))

    try:
        send({"type": "hello", "role": "widget", "version": 1})
        sock.settimeout(6)
        for _ in range(10):
            payload = read_frame(sock)
            if payload is None:
                break
            try:
                msg = json.loads(payload.decode("utf-8"))
            except Exception:
                continue
            if msg.get("type") != "state":
                continue

            device = msg.get("device")
            channels = msg.get("channels", [])
            backend = msg.get("backend", "unknown")
            print(PASS + "bridge answered")

            if backend == "mock":
                print(FAIL + "the bridge is running the SIMULATED mixer, not your real audio")
                print(INFO + "Everything below is fake. Close the bridge window, run")
                print(INFO + "START-HERE.bat again and read what it prints at startup.")
            else:
                print(PASS + "backend: %s (real Windows audio)" % backend)

            print(INFO + "output device: %s" % (device.get("name") if device else "(none)"))
            print(INFO + "channels: %d" % len(channels))
            for channel in channels:
                print(INFO + "  %-34s %3d%%%s" % (
                    channel.get("name", "?")[:34],
                    round(float(channel.get("volume", 0)) * 100),
                    "  (muted)" if channel.get("muted") else ""))
            if not channels:
                print(WARN + "No audio sessions — play something and run this again.")
            return
        print(FAIL + "no state message arrived within the timeout")
    finally:
        sock.close()


def main(argv=None):
    parser = argparse.ArgumentParser(description="Diagnose the Mixer Bridge connection.")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT)
    parser.add_argument("--host", default="127.0.0.1")
    args = parser.parse_args(argv)

    print("Mixer Bridge self-test\n" + "=" * 60)
    check_python()
    check_autostart(args.port)
    if check_port(args.host, args.port):
        if check_origins(args.host, args.port):
            check_state(args.host, args.port)
    print("\n" + "=" * 60)
    print("Send this whole output along if you need to report a problem.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
