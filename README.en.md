# App Volume Mixer — an iCUE widget for XENEON EDGE

A per-application volume mixer on the CORSAIR XENEON EDGE — plus a fader for each
audible browser tab, so every window can be set to its own level.

![Vertical faders on a XENEON EDGE L slot](docs/preview-large.png)

> **Česky:** viz [README.md](README.md).

---

## What is in this repository

| Folder | Contents |
|--------|----------|
| `widget/` | iCUE widget source (HTML/CSS/JS) |
| `dist/AppVolumeMixer-Windows.zip` | **Everything in one download** |
| `dist/app-volume-mixer.icuewidget` | The widget package alone |
| `installer/` | `START-HERE.bat` and friends |
| `bridge/` | Mixer Bridge — the Windows companion app |
| `extension/` | Browser extension for per-tab volume |
| `tools/` | Widget validator and packaging scripts |

---

## Why a companion app is required

This is not an optional extra — it is the only architecture that can work:

1. **An iCUE widget is a sandboxed HTML page.** It has no access to the Windows
   Core Audio API (`IAudioSessionManager2` / `ISimpleAudioVolume`), and none of
   the official plugins (Sensors, Media, Link, StreamDeck, FPS, DeviceAction)
   expose application volume. A widget on its own **cannot** change an app's
   volume.
2. **Windows cannot see individual browser tabs.** A browser mixes all of its
   audio into a single session — which is why the Windows Volume Mixer shows one
   "Mozilla Firefox" entry. Per-tab volume only exists **inside the browser**, so
   it has to be applied by an extension.

Hence three parts talking over a local WebSocket:

```
   XENEON EDGE widget  ──ws──┐
                             ├──►  Mixer Bridge  ──►  WASAPI audio sessions
   browser extension   ──ws──┘      (bridge/)         (per-application volume)
                                          │
                                          └──► relays `tab:` commands back to
                                               the extension (per-tab volume)
```

The bridge binds to **`127.0.0.1` only** and refuses connections from web
origins, so a random page on the internet cannot drive your mixer.

---

## Installation

### 1) The widget

1. You need **iCUE 5.47** or newer.
2. Double-click `dist/app-volume-mixer.icuewidget`, or open the widgets section
   in iCUE, click **+** above the list and pick the file.
3. Drag the widget onto your XENEON EDGE.

### 2) Mixer Bridge (required — without it the widget just says "Connecting")

**Easiest — install once, never touch it again:** download
`dist/AppVolumeMixer-Windows.zip`, extract it and double-click
`START-HERE.bat`. It finds or installs Python, pulls the packages, installs the
bridge as a background task and offers to add the widget to iCUE.

After that it runs with no window, starts at every logon, restarts itself if it
ever dies, and is re-checked every 10 minutes. Files are copied to
`%LOCALAPPDATA%\AppVolumeMixer`, so the download folder can be deleted.
`ODINSTALOVAT.bat` removes everything.

*Why a scheduled task and not a Windows service:* a service runs in Session 0,
which has its own audio endpoint and cannot see the logged-in user's audio
sessions at all — it would start happily and report an empty mixer. A task with
`LogonType=InteractiveToken` runs inside the user's session and needs no admin
rights.

**Manually, in the foreground:**

**Manually:**

Needs **Python 3.9+** ([python.org](https://www.python.org/downloads/); tick
*Add python.exe to PATH*).

**Fastest — a single file:** grab `dist/mixer-bridge.pyz`, then:

```bat
py -3 -m pip install pycaw comtypes psutil
py -3 mixer-bridge.pyz
```

**From the repository:**

```bat
cd bridge
install.bat      :: installs pycaw + comtypes + psutil
run.bat          :: starts the bridge — leave the window open
```

The optional packages (`pywin32`, `Pillow`) give you **real application icons**
in the widget instead of generated initials; `install.bat` offers them.

To start it with Windows, put a shortcut to `bridge/run-silent.vbs` into
`shell:startup` (Win+R → `shell:startup`). It runs without a console window.

### 3) Browser extension (optional — only for per-tab faders)

Without it the application mixer works normally; you just do not get tab faders.

**Chrome / Edge**
1. `chrome://extensions` → enable **Developer mode**
2. **Load unpacked** → select the `extension/` folder

**Firefox**
1. `about:debugging#/runtime/this-firefox`
2. **Load Temporary Add-on** → select `extension/manifest.json`
   *(temporary add-ons are removed when Firefox restarts; a permanent install
   needs signing via [addons.mozilla.org](https://addons.mozilla.org))*

If you change the port, set it in the extension's options too — it shows live
whether it reached the bridge.

---

## Widget settings (iCUE panel)

| Setting | What it does | Default |
|---------|--------------|---------|
| **Bridge Port** | Port Mixer Bridge listens on | `51234` |
| **Show** | All / applications only / browser only | All |
| **Layout** | Automatic / vertical faders / horizontal rows | Automatic |
| **Group Windows By App** | On = one fader per application (like the Windows mixer). Off = **one fader per audio session**, so apps with several streams get separate faders | On |
| **Show Output Device** | Master fader for the output device in the header | On |
| **Show System Sounds** | Show the System Sounds channel | On |
| **Hide Silent Apps** | Hide applications that are not currently playing | Off |
| **Show Level Meters** | Live level indicator inside each fader | On |
| **Browser Tab Boost** | Ceiling for tab faders — above 100 % adds WebAudio gain | `100 %` |

Personalization: **Text Color**, **Accent Color**, **Background Color**,
**Background Transparency**. On XENEON EDGE a **Custom Style** switch appears
next to the colors; turning it off applies the device's default scheme.

### Setting each window to a different volume

Two routes, and they combine:

* **Browser tabs** — with the extension installed, every audible tab gets its own
  fader, labelled with its site and window number (`youtube.com · Window 2`).
* **Everything else** — turn **Group Windows By App** off. The widget then lists
  each audio session separately (`PID 1234`). That is as close to "per window" as
  Windows allows: the OS tracks audio per session, not per window.

---

## Using it

* **Drag** along a fader to set the volume (touch or mouse).
* **Tap** the speaker icon to mute or unmute.
* **Scroll** the list with a finger when there are more channels than fit.

The widget handles connecting, bridge-offline, nothing-playing and normal states.
If the bridge goes away, the last known mix stays on screen with a *Bridge
offline* chip and the widget reconnects on its own.

---

## Troubleshooting

### The widget is stuck on "Connecting to Mixer Bridge"

Almost always this means **the bridge is not running**. The widget is only a
display surface; it cannot reach Windows audio by itself. Confirm with one
command:

Double-click `ZKONTROLUJ-CO-je-spatne.bat` in the same folder, or run
`py -3 mixer-bridge.pyz --selftest`.

The self-test reports exactly where the chain breaks:

```
1. Python              -> is pycaw installed? can it see Core Audio?
2. Automatic startup   -> is the background task installed and running?
3. Bridge port         -> is anything listening on 127.0.0.1:51234?
4. WebSocket handshake -> is the origin policy blocking the connection?
5. Live data           -> what device and channels the bridge actually reports
```

Common outcomes:

| Self-test says | Fix |
|----------------|-----|
| `background task: NOT installed` | Run `START-HERE.bat`; re-running it is safe |
| `nothing is listening` | The bridge is not running — run `START-HERE.bat` again |
| `pycaw is NOT installed` | Run `install.bat`, or `py -3 -m pip install pycaw comtypes psutil` |
| `Core Audio call failed` | Restart the bridge; if it persists, send the output |
| Everything OK but the widget still fails | Check that **Bridge Port** in the widget matches the bridge's port |

After a few failed attempts the widget switches from "Connecting" to **Bridge
offline**, showing the attempt count and the port it is trying.

### The widget lists apps I do not even have (Spotify, Discord…)

If an amber banner reads **"Demo data — these are not your real apps"**, the
bridge is running its simulated backend rather than reading your audio. That
means Core Audio failed to start.

Close the bridge window and run **`START-HERE.bat`** again — it now prints in
large type what is missing and **refuses to start** in that situation, rather
than quietly substituting fake data that looks like it works.

`ZKONTROLUJ-CO-je-spatne.bat` names the exact cause: it checks each required
library separately instead of reporting one blanket failure.

### The bridge runs but the widget will not connect

Start it with `--verbose`; it prints the Origin of every incoming connection. If
you see `refused a connection from remote web origin`, run it temporarily with
`--allow-web-origins` and report which origin appeared so it can be allowed
properly.

---

## Development

```bash
python3 tools/validate_widget.py widget    # structure, meta tags, translation coverage
./tools/package.sh                         # → dist/app-volume-mixer.icuewidget
python3 bridge/mixer_bridge.py --mock      # simulated mixer, runs anywhere
```

`widget/index.html` opens directly in a browser — outside iCUE it falls back to
sample data after a moment, so layout work needs no hardware.

On Windows with the official
[iCUE Widget CLI](https://www.corsair.com/downloads) installed, use
`tools/package.ps1`, which calls `icuewidget validate` and `icuewidget package`.

### Tested resolutions

Responsive across every XENEON EDGE slot — S/M/L/XL, horizontal and vertical
(840×344, 696×416, 840×696, 696×840, 1688×696, 696×1688, 2536×696, 696×2536).
Wide slots get vertical faders, tall slots get horizontal rows.

---

## Bridge protocol

WebSocket, JSON, `ws://127.0.0.1:51234/`.

**Client → bridge**

```jsonc
{"type":"hello","role":"widget"|"extension","version":1}
{"type":"config","groupByApp":true,"meters":true,"maxBoost":1.0}
{"type":"set","id":"app:firefox.exe","volume":0.5,"muted":false}
{"type":"tabs","tabs":[{"id":"42","title":"…","favicon":"data:…","volume":1,"muted":false,"audible":true}]}
```

**Bridge → client**

```jsonc
// full state: on connect and whenever the channel structure changes
{"type":"state","device":{"name":"…","volume":0.62,"muted":false,"peak":0.3},
 "channels":[{"id":"app:firefox.exe","kind":"app","name":"Mozilla Firefox",
              "sub":"firefox.exe","icon":null,"isSystem":false,
              "volume":0.9,"muted":false,"active":true,"peak":0.66}]}

// steady-state tick: numbers only, [volume, muted, active, peak]
{"type":"levels","device":{…},"c":{"app:firefox.exe":[0.9,0,1,0.66]}}

// command relayed to the extension
{"type":"set","id":"tab:42","volume":0.3,"muted":false}
```

---

## Known limitations

* **Windows only.** The Core Audio session API exists nowhere else; on other
  platforms the bridge falls back to the simulated mixer.
* **Tab volume above 100 %** uses WebAudio. Cross-origin media without CORS
  headers cannot be routed through it, so such tabs cap at 100 %.
* **Pages that play purely through WebAudio** (some games) have no
  `<video>`/`<audio>` element, so the tab fader will not affect them — use the
  browser's application fader instead.
* **Firefox** add-ons loaded via `about:debugging` are temporary and disappear on
  restart.
* The widget makes exactly one network connection, to `127.0.0.1`. Favicons are
  inlined as `data:` URIs by the extension so the widget never reaches out.

---

## License

MIT
