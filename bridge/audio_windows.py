"""
Windows Core Audio backend (pycaw / WASAPI).

Every method here must run on one single thread: COM objects created by
`AudioUtilities` are apartment-threaded, so the bridge funnels all enumeration
and all volume writes onto the dedicated audio worker thread.
"""

import os

AVAILABLE = True
IMPORT_ERROR = None
METERS_AVAILABLE = True

# Essential imports only. Anything optional goes in its own try block below --
# a cosmetic feature must never be able to disable the whole backend and drop
# the user into simulated data without noticing.
try:
    from ctypes import POINTER, cast
    import comtypes
    from comtypes import CLSCTX_ALL
    from pycaw.pycaw import AudioUtilities, IAudioEndpointVolume
except Exception as exc:  # pragma: no cover - exercised only off-Windows
    AVAILABLE = False
    IMPORT_ERROR = exc

# Level meters are decoration. Older/newer pycaw layouts move this interface
# around, so losing it just means the faders render without a level indicator.
IAudioMeterInformation = None
try:
    from pycaw.api.audiometerinformation import IAudioMeterInformation
except Exception:
    try:
        from pycaw.pycaw import IAudioMeterInformation
    except Exception:
        METERS_AVAILABLE = False

try:
    from icons import icon_data_uri
except Exception:  # icon extraction is optional
    def icon_data_uri(_path):
        return None


SESSION_STATE_INACTIVE = 0
SESSION_STATE_ACTIVE = 1
SESSION_STATE_EXPIRED = 2

SYSTEM_CHANNEL_ID = "app:system"


def _friendly_name(exe_path, fallback):
    """
    Prefer the executable's FileDescription, which is what the Windows volume
    mixer shows ("Mozilla Firefox" rather than "firefox.exe"). Needs pywin32;
    without it we fall back to a tidied file name.
    """
    if exe_path:
        try:
            import win32api
            info = win32api.GetFileVersionInfo(exe_path, "\\VarFileInfo\\Translation")
            if info:
                lang, codepage = info[0]
                key = u"\\StringFileInfo\\%04X%04X\\FileDescription" % (lang, codepage)
                description = win32api.GetFileVersionInfo(exe_path, key)
                if description and description.strip():
                    return description.strip()
        except Exception:
            pass
    name = fallback or "Unknown"
    if name.lower().endswith(".exe"):
        name = name[:-4]
    return name.replace("_", " ").strip() or "Unknown"


class WindowsAudioBackend(object):
    name = "windows"

    def __init__(self, log=None):
        self.log = log or (lambda *a: None)
        self._endpoint = None
        self._endpoint_meter = None
        self._device_name = "Default output"
        self._channels = {}     # channel id -> list of pycaw AudioSession
        self._meta_cache = {}   # pid -> {name, sub, icon, exe}
        self._icon_cache = {}   # exe path -> data uri or None

    # ── lifecycle ────────────────────────────────────────────────────────
    def open(self):
        if not AVAILABLE:
            raise RuntimeError(
                "pycaw is not installed. Run: pip install -r requirements.txt "
                "(original import error: %s)" % (IMPORT_ERROR,))
        comtypes.CoInitialize()
        self._refresh_endpoint()

    def close(self):
        self._endpoint = None
        self._endpoint_meter = None
        try:
            comtypes.CoUninitialize()
        except Exception:
            pass

    def _refresh_endpoint(self):
        try:
            speakers = AudioUtilities.GetSpeakers()
            interface = speakers.Activate(IAudioEndpointVolume._iid_, CLSCTX_ALL, None)
            self._endpoint = cast(interface, POINTER(IAudioEndpointVolume))
            self._endpoint_meter = None
            if IAudioMeterInformation is not None:
                try:
                    meter = speakers.Activate(IAudioMeterInformation._iid_, CLSCTX_ALL, None)
                    self._endpoint_meter = cast(meter, POINTER(IAudioMeterInformation))
                except Exception:
                    self._endpoint_meter = None
            try:
                self._device_name = AudioUtilities.CreateDevice(speakers).FriendlyName
            except Exception:
                self._device_name = "Default output"
        except Exception as exc:
            self.log("could not open the default output device: %s" % exc)
            self._endpoint = None
            self._endpoint_meter = None

    # ── reading ──────────────────────────────────────────────────────────
    def device_state(self, want_meters):
        if self._endpoint is None:
            self._refresh_endpoint()
        if self._endpoint is None:
            return None
        try:
            volume = float(self._endpoint.GetMasterVolumeLevelScalar())
            muted = bool(self._endpoint.GetMute())
        except Exception:
            # The default endpoint can vanish when the user switches devices.
            self._refresh_endpoint()
            return None
        peak = 0.0
        if want_meters and self._endpoint_meter is not None:
            try:
                peak = float(self._endpoint_meter.GetPeakValue())
            except Exception:
                peak = 0.0
        return {"name": self._device_name, "volume": volume, "muted": muted, "peak": peak}

    def _session_meta(self, session):
        """Resolve display name / subtitle / icon for a session, cached per pid."""
        pid = getattr(session, "ProcessId", 0) or 0
        process = getattr(session, "Process", None)

        if process is None or pid == 0:
            return {"name": "System Sounds", "sub": "Windows", "icon": None,
                    "exe": None, "system": True}

        cached = self._meta_cache.get(pid)
        if cached:
            return cached

        exe_path = None
        exe_name = None
        try:
            exe_name = process.name()
        except Exception:
            exe_name = None
        try:
            exe_path = process.exe()
        except Exception:
            exe_path = None

        icon = None
        if exe_path:
            if exe_path in self._icon_cache:
                icon = self._icon_cache[exe_path]
            else:
                try:
                    icon = icon_data_uri(exe_path)
                except Exception:
                    icon = None
                self._icon_cache[exe_path] = icon

        meta = {
            "name": _friendly_name(exe_path, exe_name),
            "sub": exe_name or (os.path.basename(exe_path) if exe_path else ""),
            "icon": icon,
            "exe": (exe_name or "").lower(),
            "system": False,
        }
        self._meta_cache[pid] = meta
        return meta

    @staticmethod
    def _instance_id(session):
        try:
            return session._ctl.GetSessionInstanceIdentifier()
        except Exception:
            return None

    def snapshot(self, group_by_app=True, want_meters=True):
        """Enumerate live sessions into widget channel records."""
        try:
            sessions = AudioUtilities.GetAllSessions()
        except Exception as exc:
            self.log("session enumeration failed: %s" % exc)
            return []

        channels = {}
        order = []
        self._channels = {}

        for session in sessions:
            try:
                state = int(session.State)
            except Exception:
                state = SESSION_STATE_ACTIVE
            if state == SESSION_STATE_EXPIRED:
                continue

            volume_ctl = session.SimpleAudioVolume
            if volume_ctl is None:
                continue

            meta = self._session_meta(session)

            if meta["system"]:
                channel_id = SYSTEM_CHANNEL_ID
                sub = meta["sub"]
            elif group_by_app:
                channel_id = "app:" + (meta["exe"] or meta["name"].lower())
                sub = meta["sub"]
            else:
                # Ungrouped == one fader per audio session, which is the closest
                # the OS gets to "per window": browsers and games open several.
                instance = self._instance_id(session)
                pid = getattr(session, "ProcessId", 0) or 0
                suffix = str(abs(hash(instance)) % 100000) if instance else "0"
                channel_id = "sess:%d:%s" % (pid, suffix)
                sub = "%s · PID %d" % (meta["sub"], pid) if meta["sub"] else "PID %d" % pid

            try:
                volume = float(volume_ctl.GetMasterVolume())
                muted = bool(volume_ctl.GetMute())
            except Exception:
                continue

            peak = 0.0
            if want_meters and IAudioMeterInformation is not None:
                try:
                    meter = session._ctl.QueryInterface(IAudioMeterInformation)
                    peak = float(meter.GetPeakValue())
                except Exception:
                    peak = 0.0

            existing = channels.get(channel_id)
            if existing is None:
                channels[channel_id] = {
                    "id": channel_id,
                    "kind": "app",
                    "name": meta["name"],
                    "sub": sub,
                    "icon": meta["icon"],
                    "isSystem": meta["system"],
                    "volume": volume,
                    "muted": muted,
                    "active": state == SESSION_STATE_ACTIVE,
                    "peak": peak,
                }
                order.append(channel_id)
                self._channels[channel_id] = [session]
            else:
                # Grouped app: loudest member wins the fader, muted only when
                # every stream of that app is muted — same as the Windows mixer.
                existing["volume"] = max(existing["volume"], volume)
                existing["muted"] = existing["muted"] and muted
                existing["active"] = existing["active"] or state == SESSION_STATE_ACTIVE
                existing["peak"] = max(existing["peak"], peak)
                if not existing["icon"] and meta["icon"]:
                    existing["icon"] = meta["icon"]
                self._channels[channel_id].append(session)

        # System sounds first, then loud/active apps, then the rest by name.
        def sort_key(cid):
            channel = channels[cid]
            return (0 if channel["isSystem"] else 1,
                    0 if channel["active"] else 1,
                    channel["name"].lower())

        return [channels[cid] for cid in sorted(order, key=sort_key)]

    # ── writing ──────────────────────────────────────────────────────────
    def set_device(self, volume=None, muted=None):
        if self._endpoint is None:
            self._refresh_endpoint()
        if self._endpoint is None:
            return False
        ok = False
        try:
            if volume is not None:
                self._endpoint.SetMasterVolumeLevelScalar(max(0.0, min(1.0, float(volume))), None)
                ok = True
            if muted is not None:
                self._endpoint.SetMute(bool(muted), None)
                ok = True
        except Exception as exc:
            self.log("could not set device volume: %s" % exc)
            self._refresh_endpoint()
            return False
        return ok

    def set_channel(self, channel_id, volume=None, muted=None):
        sessions = self._channels.get(channel_id)
        if not sessions:
            return False
        ok = False
        for session in sessions:
            try:
                control = session.SimpleAudioVolume
                if control is None:
                    continue
                if volume is not None:
                    control.SetMasterVolume(max(0.0, min(1.0, float(volume))), None)
                    ok = True
                if muted is not None:
                    control.SetMute(bool(muted), None)
                    ok = True
            except Exception:
                # The process may have exited between snapshot and write.
                continue
        return ok
