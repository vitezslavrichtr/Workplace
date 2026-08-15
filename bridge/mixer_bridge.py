#!/usr/bin/env python3
"""
Mixer Bridge — companion service for the "App Volume Mixer" iCUE widget.

An iCUE widget is a sandboxed HTML page: it has no access to the Windows Core
Audio session API, and the OS in turn cannot see individual browser tabs. This
process is the hub that closes both gaps.

    XENEON EDGE widget  ──ws──┐
                              ├──►  Mixer Bridge  ──►  WASAPI audio sessions
    browser extension   ──ws──┘        (this file)

  * the widget renders faders and sends `set` commands
  * this bridge owns Core Audio and applies per-application volume
  * `tab:` channels are relayed to the browser extension, which applies gain
    inside the page — the only place per-tab audio actually exists

Listens on 127.0.0.1 only. Run with --help for options.
"""

import argparse
import json
import os
import queue
import signal
import sys
import threading
import time
import traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from wsserver import WebSocketServer  # noqa: E402

DEFAULT_PORT = 51234
DEFAULT_INTERVAL = 0.25
TAB_TTL_SECONDS = 15.0


def log_factory(verbose):
    def log(message):
        if verbose:
            sys.stderr.write("[bridge] %s\n" % message)
            sys.stderr.flush()
    return log


def r3(value):
    """Trim float noise so the JSON payload stays small."""
    try:
        return round(float(value), 3)
    except (TypeError, ValueError):
        return 0.0


class TabRegistry(object):
    """Browser-tab channels published by the extension."""

    def __init__(self):
        self._lock = threading.Lock()
        self._tabs = {}
        self._updated = 0.0

    def replace(self, tabs):
        records = {}
        for tab in tabs or []:
            try:
                tab_id = str(tab["id"])
            except (KeyError, TypeError):
                continue
            records["tab:" + tab_id] = {
                "id": "tab:" + tab_id,
                "kind": "tab",
                "name": str(tab.get("title") or "Browser tab")[:120],
                "sub": str(tab.get("sub") or tab.get("windowLabel") or "")[:80],
                "icon": tab.get("favicon") or None,
                "isSystem": False,
                "volume": float(tab.get("volume", 1.0)),
                "muted": bool(tab.get("muted", False)),
                "active": bool(tab.get("audible", False)),
                "peak": 0.0,
            }
        with self._lock:
            self._tabs = records
            self._updated = time.time()

    def clear(self):
        with self._lock:
            self._tabs = {}
            self._updated = 0.0

    def apply_local(self, channel_id, volume=None, muted=None):
        """Reflect a relayed command immediately so the fader does not snap back."""
        with self._lock:
            tab = self._tabs.get(channel_id)
            if not tab:
                return
            if volume is not None:
                tab["volume"] = float(volume)
            if muted is not None:
                tab["muted"] = bool(muted)

    def snapshot(self):
        with self._lock:
            # A disconnected extension should not leave ghost faders behind.
            if not self._tabs or (time.time() - self._updated) > TAB_TTL_SECONDS:
                return []
            return [dict(tab) for tab in self._tabs.values()]


class Bridge(object):
    def __init__(self, args):
        self.args = args
        self.log = log_factory(args.verbose)
        self.commands = queue.Queue()
        self.tabs = TabRegistry()
        self.stopping = threading.Event()

        self.group_by_app = True
        self.want_meters = True
        self._settings_lock = threading.Lock()

        self._force_full_state = True
        self._last_signature = None

        self.backend = self._make_backend()
        self.server = WebSocketServer(
            host=args.host,
            port=args.port,
            on_message=self.on_message,
            on_open=self.on_open,
            on_close=self.on_close,
            allow_web_origins=args.allow_web_origins,
            log=self.log,
        )

    # ── backend selection ────────────────────────────────────────────────
    def _make_backend(self):
        if self.args.mock:
            from audio_mock import MockAudioBackend
            return MockAudioBackend(self.log)

        try:
            from audio_windows import (WindowsAudioBackend, AVAILABLE,
                                       IMPORT_ERROR, METERS_AVAILABLE)
            if not AVAILABLE:
                raise RuntimeError(IMPORT_ERROR)
            if not METERS_AVAILABLE:
                sys.stderr.write(
                    "   Note: level meters are unavailable in this pycaw build; "
                    "faders work, they just have no level indicator.\n")
            return WindowsAudioBackend(self.log)
        except Exception as exc:
            # Falling back to fake data on Windows is worse than failing: the
            # widget looks like it works and quietly shows apps you do not have.
            if sys.platform == "win32":
                sys.stderr.write(
                    "\n"
                    "  ############################################################\n"
                    "  #  CORE AUDIO IS NOT AVAILABLE - CANNOT READ REAL VOLUMES  #\n"
                    "  ############################################################\n"
                    "\n"
                    "  Reason: %s\n"
                    "\n"
                    "  Fix it with one of these, then start this again:\n"
                    "    1. Run START-HERE.bat once more (it installs what is missing)\n"
                    "    2. Or manually:  py -3 -m pip install pycaw comtypes psutil\n"
                    "\n"
                    "  Not starting with simulated data - that would look like it\n"
                    "  works while showing applications you are not running.\n"
                    "  (If you really want the demo mixer, add --mock.)\n"
                    "\n" % exc)
                raise SystemExit(2)

            sys.stderr.write(
                "\n!! Core Audio is only available on Windows; using the simulated mixer.\n"
                "   Reason: %s\n\n" % exc)
            from audio_mock import MockAudioBackend
            return MockAudioBackend(self.log)

    # ── socket callbacks (run on client threads) ─────────────────────────
    def on_open(self, conn):
        self.log("client connected from %s (origin %r)" % (conn.addr[0], conn.origin))

    def on_close(self, conn):
        self.log("client disconnected (role=%s)" % conn.role)
        if conn.role == "extension":
            if not any(c.role == "extension" for c in self.server.clients()):
                self.tabs.clear()
                self._force_full_state = True

    def on_message(self, conn, text):
        try:
            msg = json.loads(text)
        except ValueError:
            return
        if not isinstance(msg, dict):
            return

        kind = msg.get("type")

        if kind == "hello":
            role = msg.get("role")
            conn.role = role if role in ("widget", "extension") else "widget"
            self.log("client identified as %s" % conn.role)
            if conn.role == "widget":
                self._force_full_state = True
            return

        if kind == "config":
            with self._settings_lock:
                if "groupByApp" in msg:
                    self.group_by_app = bool(msg["groupByApp"])
                if "meters" in msg:
                    self.want_meters = bool(msg["meters"])
            self._force_full_state = True
            return

        if kind == "tabs":
            self.tabs.replace(msg.get("tabs"))
            self._force_full_state = True
            return

        if kind == "set":
            self._handle_set(msg)
            return

        if kind == "ping":
            conn.send_json({"type": "pong"})
            return

    def _handle_set(self, msg):
        channel_id = msg.get("id")
        if not isinstance(channel_id, str) or not channel_id:
            return
        volume = msg.get("volume")
        muted = msg.get("muted")

        if channel_id.startswith("tab:"):
            # Only the browser can change a tab's volume, so relay it there.
            self.tabs.apply_local(channel_id, volume, muted)
            self.server.broadcast_json(
                {"type": "set", "id": channel_id, "volume": volume, "muted": muted},
                predicate=lambda c: c.role == "extension")
            return

        self.commands.put((channel_id, volume, muted))

    # ── audio worker (single owner of every COM object) ──────────────────
    def audio_loop(self):
        try:
            self.backend.open()
        except Exception as exc:
            sys.stderr.write("!! audio backend failed to start: %s\n" % exc)
            self.stopping.set()
            return

        interval = max(0.05, float(self.args.interval))
        try:
            while not self.stopping.is_set():
                deadline = time.time() + interval

                self._drain_commands()

                with self._settings_lock:
                    group_by_app = self.group_by_app
                    want_meters = self.want_meters

                try:
                    device = self.backend.device_state(want_meters)
                    channels = self.backend.snapshot(group_by_app, want_meters)
                except Exception:
                    self.log("snapshot failed:\n" + traceback.format_exc())
                    device, channels = None, []

                channels = channels + self.tabs.snapshot()
                self._publish(device, channels)

                # Commands must not wait a whole tick to be applied.
                while True:
                    remaining = deadline - time.time()
                    if remaining <= 0:
                        break
                    try:
                        item = self.commands.get(timeout=min(remaining, 0.02))
                    except queue.Empty:
                        continue
                    self._apply(item)
                    self._drain_commands()
        finally:
            try:
                self.backend.close()
            except Exception:
                pass

    def _drain_commands(self):
        while True:
            try:
                item = self.commands.get_nowait()
            except queue.Empty:
                return
            self._apply(item)

    def _apply(self, item):
        channel_id, volume, muted = item
        try:
            if channel_id == "device:default":
                self.backend.set_device(volume, muted)
            else:
                self.backend.set_channel(channel_id, volume, muted)
        except Exception:
            self.log("failed to apply %s:\n%s" % (channel_id, traceback.format_exc()))

    # ── publishing ───────────────────────────────────────────────────────
    @staticmethod
    def _signature(device, channels):
        """What makes a payload structurally different (i.e. worth a full send)."""
        parts = [device["name"] if device else ""]
        for channel in channels:
            parts.append("%s|%s|%s|%d|%s" % (
                channel["id"], channel["name"], channel.get("sub", ""),
                1 if channel.get("icon") else 0, channel.get("kind", "app")))
        return "\n".join(parts)

    def _publish(self, device, channels):
        widgets = [c for c in self.server.clients() if c.role == "widget"]
        if not widgets:
            self._last_signature = None
            self._force_full_state = True
            return

        signature = self._signature(device, channels)
        full = self._force_full_state or signature != self._last_signature
        self._force_full_state = False
        self._last_signature = signature

        if full:
            payload = {
                "type": "state",
                # The widget labels simulated data loudly so it can never be
                # mistaken for the real mixer.
                "backend": self.backend.name,
                "device": self._device_payload(device),
                "channels": [{
                    "id": c["id"],
                    "kind": c.get("kind", "app"),
                    "name": c.get("name", ""),
                    "sub": c.get("sub", ""),
                    "icon": c.get("icon") or None,
                    "isSystem": bool(c.get("isSystem")),
                    "volume": r3(c.get("volume", 0)),
                    "muted": bool(c.get("muted")),
                    "active": bool(c.get("active")),
                    "peak": r3(c.get("peak", 0)),
                } for c in channels],
            }
        else:
            # Steady state: only the numbers move, so skip names and icons.
            payload = {
                "type": "levels",
                "device": self._device_payload(device),
                "c": dict((c["id"], [r3(c.get("volume", 0)),
                                     1 if c.get("muted") else 0,
                                     1 if c.get("active") else 0,
                                     r3(c.get("peak", 0))]) for c in channels),
            }

        self.server.broadcast_json(payload, predicate=lambda c: c.role == "widget")

    @staticmethod
    def _device_payload(device):
        if not device:
            return None
        return {
            "name": device.get("name", "Default output"),
            "volume": r3(device.get("volume", 0)),
            "muted": bool(device.get("muted")),
            "peak": r3(device.get("peak", 0)),
        }

    # ── run ──────────────────────────────────────────────────────────────
    def run(self):
        try:
            self.server.start()
        except OSError as exc:
            sys.stderr.write(
                "!! Could not listen on %s:%d — %s\n"
                "   Another copy of Mixer Bridge may already be running, or the port is taken.\n"
                % (self.args.host, self.args.port, exc))
            return 1

        print("Mixer Bridge is running.")
        print("  listening : ws://%s:%d" % (self.args.host, self.args.port))
        print("  backend   : %s" % self.backend.name)
        print("  poll rate : %d ms" % int(self.args.interval * 1000))
        print("")
        print("Set the same port in the widget's iCUE settings, then leave this window open.")
        print("Press Ctrl+C to stop.")

        worker = threading.Thread(target=self.audio_loop, name="audio")
        worker.daemon = True
        worker.start()

        try:
            while not self.stopping.is_set():
                time.sleep(0.3)
                if not worker.is_alive():
                    break
        except KeyboardInterrupt:
            pass
        finally:
            self.stopping.set()
            self.server.stop()
            worker.join(timeout=2.0)
        print("\nMixer Bridge stopped.")
        return 0


def parse_args(argv=None):
    parser = argparse.ArgumentParser(
        description="Companion service for the App Volume Mixer iCUE widget.")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT,
                        help="TCP port to listen on (default: %d)" % DEFAULT_PORT)
    parser.add_argument("--host", default="127.0.0.1",
                        help="interface to bind (default: 127.0.0.1; do not expose this)")
    parser.add_argument("--interval", type=float, default=DEFAULT_INTERVAL,
                        help="seconds between mixer polls (default: %.2f)" % DEFAULT_INTERVAL)
    parser.add_argument("--mock", action="store_true",
                        help="force the simulated mixer instead of Core Audio")
    parser.add_argument("--allow-web-origins", action="store_true",
                        help="also accept http(s) origins (debugging only — lets any "
                             "open web page drive your mixer)")
    parser.add_argument("--verbose", action="store_true", help="verbose logging")
    parser.add_argument("--selftest", action="store_true",
                        help="diagnose why a widget cannot connect, then exit "
                             "(run this in a second window while the bridge is up)")
    parser.add_argument("--install", action="store_true",
                        help="install as a hidden background task that starts at "
                             "logon and restarts itself, then exit")
    parser.add_argument("--uninstall", action="store_true",
                        help="remove the background task and installed files")
    return parser.parse_args(argv)


def main(argv=None):
    args = parse_args(argv)

    if args.install:
        import autostart
        return autostart.install(port=args.port)

    if args.uninstall:
        import autostart
        return autostart.uninstall()

    if args.selftest:
        import selftest
        return selftest.main(["--port", str(args.port), "--host", args.host])
    bridge = Bridge(args)

    def handle_signal(_signum, _frame):
        bridge.stopping.set()

    for name in ("SIGINT", "SIGTERM"):
        if hasattr(signal, name):
            try:
                signal.signal(getattr(signal, name), handle_signal)
            except (ValueError, OSError):
                pass

    return bridge.run()


def cli(argv=None):
    """
    Entry point for the packaged .pyz.

    zipapp generates a `__main__.py` that calls the target and throws the return
    value away, so a plain `main` would always exit 0 and every installer check
    of `errorlevel` would read a failure as success. Exiting here keeps the real
    status code.
    """
    sys.exit(main(argv))


if __name__ == "__main__":
    cli()
