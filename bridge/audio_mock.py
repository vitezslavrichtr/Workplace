"""
Simulated mixer backend.

Used automatically when Core Audio is unavailable (non-Windows, or pycaw not
installed) and on demand via `--mock`. It keeps the whole widget/extension
protocol exercisable for development and layout work without a Corsair device.
"""

import math
import time


class MockAudioBackend(object):
    name = "mock"

    def __init__(self, log=None):
        self.log = log or (lambda *a: None)
        self._device = {"name": "Headphones (Mock Device)", "volume": 0.62, "muted": False}
        self._apps = [
            {"id": "app:system", "name": "System Sounds", "sub": "Windows",
             "volume": 0.80, "muted": False, "system": True, "busy": 0.0},
            {"id": "app:steamwebhelper.exe", "name": "Steam Client WebHelper",
             "sub": "steamwebhelper.exe", "volume": 0.55, "muted": False,
             "system": False, "busy": 0.35},
            {"id": "app:firefox.exe", "name": "Mozilla Firefox", "sub": "firefox.exe",
             "volume": 0.90, "muted": False, "system": False, "busy": 0.7},
            {"id": "app:spotify.exe", "name": "Spotify", "sub": "spotify.exe",
             "volume": 0.35, "muted": True, "system": False, "busy": 0.0},
            {"id": "app:discord.exe", "name": "Discord", "sub": "discord.exe",
             "volume": 0.5, "muted": False, "system": False, "busy": 0.2},
        ]
        self._start = time.time()

    def open(self):
        self.log("using the simulated mixer backend (no Core Audio access)")

    def close(self):
        pass

    def _peak(self, busy, phase):
        if busy <= 0:
            return 0.0
        t = time.time() - self._start
        wave = 0.5 + 0.5 * math.sin(t * 3.1 + phase)
        return max(0.0, min(1.0, busy * wave))

    def device_state(self, want_meters):
        return {
            "name": self._device["name"],
            "volume": self._device["volume"],
            "muted": self._device["muted"],
            "peak": self._peak(0.6, 0.0) if want_meters and not self._device["muted"] else 0.0,
        }

    def snapshot(self, group_by_app=True, want_meters=True):
        channels = []
        for index, app in enumerate(self._apps):
            peak = 0.0
            if want_meters and not app["muted"]:
                peak = self._peak(app["busy"], index * 1.3)
            channels.append({
                "id": app["id"],
                "kind": "app",
                "name": app["name"],
                "sub": app["sub"],
                "icon": None,
                "isSystem": app["system"],
                "volume": app["volume"],
                "muted": app["muted"],
                "active": app["busy"] > 0,
                "peak": peak,
            })
        return channels

    def set_device(self, volume=None, muted=None):
        if volume is not None:
            self._device["volume"] = max(0.0, min(1.0, float(volume)))
        if muted is not None:
            self._device["muted"] = bool(muted)
        return True

    def set_channel(self, channel_id, volume=None, muted=None):
        for app in self._apps:
            if app["id"] != channel_id:
                continue
            if volume is not None:
                app["volume"] = max(0.0, min(1.0, float(volume)))
            if muted is not None:
                app["muted"] = bool(muted)
            return True
        return False
