/* ==========================================================================
 * App Volume Mixer — iCUE widget runtime
 *
 * Talks to the "Mixer Bridge" companion app over a loopback WebSocket
 * (ws://127.0.0.1:<port>). The bridge owns the Windows Core Audio session API;
 * the widget is a pure client. Browser-tab faders are relayed by the bridge to
 * the Mixer Bridge browser extension.
 *
 * No outbound network access: the only socket opened is to 127.0.0.1.
 * ========================================================================== */

/* iCUE API binding — bare assignment is intentional. Adding var/let/const keeps
   the object local when iCUE evaluates this file in a sandboxed Function()
   context, which silently breaks the event bridge. */
icueEvents = {
    'onDataUpdated': onIcueDataUpdated,
    'onICUEInitialized': onIcueInitialized
};

(function () {
    'use strict';

    /* ── Constants ───────────────────────────────────────────────────────── */

    var DEFAULT_PORT = '51234';
    var SEND_THROTTLE_MS = 40;      // max ~25 volume messages/second while dragging
    var LOCAL_HOLD_MS = 600;        // ignore echoed values for a channel we just moved
    var RECONNECT_MIN_MS = 1000;
    var RECONNECT_MAX_MS = 8000;
    var BOOT_RETRY_MS = 100;
    var BOOT_RETRY_MAX = 15;        // ~1.5s grace window before assuming plain browser

    /* ── Element handles ─────────────────────────────────────────────────── */

    var elChannels = document.getElementById('channels');
    var elMasthead = document.getElementById('masthead');
    var elDeviceName = document.getElementById('deviceName');
    var elDeviceValue = document.getElementById('deviceValue');
    var elDeviceFader = document.getElementById('deviceFader');
    var elDeviceMute = document.getElementById('deviceMute');
    var elStateLoading = document.getElementById('stateLoading');
    var elStateError = document.getElementById('stateError');
    var elStateEmpty = document.getElementById('stateEmpty');
    var elLoadingHint = document.getElementById('loadingHint');
    var elErrorHint = document.getElementById('errorHint');
    var elOfflineChip = document.getElementById('offlineChip');
    var elDemoChip = document.getElementById('demoChip');

    /* ── State ───────────────────────────────────────────────────────────── */

    var socket = null;
    var connected = false;
    var everConnected = false;
    var connectAttempts = 0;
    var reconnectDelay = RECONNECT_MIN_MS;
    var reconnectTimer = null;
    var activePort = DEFAULT_PORT;

    var device = null;          // { name, volume, muted, peak }
    var backend = null;         // 'windows' | 'mock' — reported by the bridge
    var channels = [];          // normalised channel records from the bridge
    var previewMode = false;    // rendering mock data outside iCUE / without a bridge

    var cards = Object.create(null);   // channel id -> { root, refs... }
    var localHold = Object.create(null); // channel id -> timestamp of last local edit
    var pendingSend = Object.create(null);
    var sendTimer = null;

    /* ── iCUE property access ────────────────────────────────────────────── */

    /* iCUE may inject properties as sandbox locals rather than window
       properties, so both lookup paths are required. This is the narrowly
       scoped Function() compatibility helper from the official template. */
    function getIcueProperty(name) {
        if (typeof window !== 'undefined' && Object.prototype.hasOwnProperty.call(window, name)) {
            var value = window[name];
            if (value !== undefined && value !== null && value !== '') return value;
        }
        try {
            var local = Function('return typeof ' + name + ' !== "undefined" ? ' + name + ' : undefined')();
            if (local !== undefined && local !== null && local !== '') return local;
        } catch (e) { /* CSP or sandbox may forbid Function(); window path already tried */ }
        return undefined;
    }

    function propString(name, fallback) {
        var v = getIcueProperty(name);
        return (typeof v === 'string' && v) ? v : fallback;
    }

    function propBool(name, fallback) {
        var v = getIcueProperty(name);
        if (v === true || v === 'true' || v === 1) return true;
        if (v === false || v === 'false' || v === 0) return false;
        return fallback;
    }

    function propNumber(name, min, max, fallback) {
        var v = Number(getIcueProperty(name));
        if (!isFinite(v)) return fallback;
        return Math.max(min, Math.min(max, v));
    }

    /* getIcueProperty() builds a Function() per lookup, which is far too heavy
       to run for nine properties on every pointermove. Resolve once and
       invalidate whenever iCUE reports a property change. */
    var cfgCache = null;

    function invalidateSettings() { cfgCache = null; }

    function settings() {
        if (cfgCache) return cfgCache;
        cfgCache = readSettings();
        return cfgCache;
    }

    function readSettings() {
        return {
            port: (propString('bridgePort', DEFAULT_PORT) || DEFAULT_PORT).replace(/[^0-9]/g, '') || DEFAULT_PORT,
            viewMode: propString('viewMode', 'all'),
            layoutMode: propString('layoutMode', 'auto'),
            groupByApp: propBool('groupByApp', true),
            showDeviceVolume: propBool('showDeviceVolume', true),
            showSystemSounds: propBool('showSystemSounds', true),
            hideSilent: propBool('hideSilent', false),
            showMeters: propBool('showMeters', true),
            maxBoost: propNumber('maxBoost', 100, 300, 100)
        };
    }

    /* ── Helpers ─────────────────────────────────────────────────────────── */

    function clamp01(v) { return Math.max(0, Math.min(1, v)); }

    function now() { return Date.now(); }

    function isVertical() {
        var v = getComputedStyle(document.documentElement).getPropertyValue('--orient');
        return v.trim() === 'v';
    }

    function initialsFor(name) {
        var parts = String(name || '?').trim().split(/[\s._-]+/).filter(Boolean);
        if (!parts.length) return '?';
        if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
        return (parts[0].slice(0, 1) + parts[1].slice(0, 1)).toUpperCase();
    }

    /* Ceiling of a channel's fader: apps top out at 100%, browser tabs may be
       boosted above unity when the user raises the boost limit. */
    function ceilingFor(channel, cfg) {
        if (channel.kind === 'tab' && cfg.maxBoost > 100) return cfg.maxBoost / 100;
        return 1;
    }

    function formatPercent(volume) {
        return Math.round(volume * 100) + '%';
    }

    /* ── Bridge connection ───────────────────────────────────────────────── */

    function bridgeUrl(port) {
        return 'ws://127.0.0.1:' + port + '/';
    }

    function connect() {
        var cfg = settings();
        activePort = cfg.port;
        connectAttempts++;

        if (elLoadingHint) elLoadingHint.textContent = '127.0.0.1:' + activePort;
        if (elErrorHint) {
            elErrorHint.textContent = 'On your PC, double-click START-HERE.bat and leave its '
                + 'window open. This widget then connects on its own. '
                + '(127.0.0.1:' + activePort + ', attempt ' + connectAttempts + ')';
        }

        closeSocket();

        var ws;
        try {
            ws = new WebSocket(bridgeUrl(activePort));
        } catch (e) {
            scheduleReconnect();
            return;
        }
        socket = ws;

        ws.onopen = function () {
            if (socket !== ws) return;
            connected = true;
            everConnected = true;
            previewMode = false;
            reconnectDelay = RECONNECT_MIN_MS;
            sendRaw({ type: 'hello', role: 'widget', version: 1 });
            pushConfig();
            render();
        };

        ws.onmessage = function (event) {
            if (socket !== ws) return;
            var msg;
            try {
                msg = JSON.parse(event.data);
            } catch (e) {
                return;
            }
            handleMessage(msg);
        };

        ws.onerror = function () { /* onclose follows and drives the retry */ };

        ws.onclose = function () {
            if (socket !== ws) return;
            connected = false;
            socket = null;
            render();
            scheduleReconnect();
        };
    }

    function closeSocket() {
        if (!socket) return;
        var old = socket;
        socket = null;
        try { old.onopen = old.onmessage = old.onerror = old.onclose = null; old.close(); } catch (e) { }
        connected = false;
    }

    function scheduleReconnect() {
        if (reconnectTimer) return;
        reconnectTimer = setTimeout(function () {
            reconnectTimer = null;
            connect();
        }, reconnectDelay);
        reconnectDelay = Math.min(RECONNECT_MAX_MS, Math.round(reconnectDelay * 1.6));
    }

    function sendRaw(obj) {
        if (!socket || socket.readyState !== 1) return false;
        try {
            socket.send(JSON.stringify(obj));
            return true;
        } catch (e) {
            return false;
        }
    }

    function pushConfig() {
        var cfg = settings();
        sendRaw({
            type: 'config',
            groupByApp: cfg.groupByApp,
            meters: cfg.showMeters,
            maxBoost: cfg.maxBoost / 100
        });
    }

    /* Coalesce rapid fader movement into one message per channel per tick. */
    function queueSend(id, patch) {
        var entry = pendingSend[id] || (pendingSend[id] = { id: id });
        for (var k in patch) {
            if (Object.prototype.hasOwnProperty.call(patch, k)) entry[k] = patch[k];
        }
        if (sendTimer) return;
        sendTimer = setTimeout(flushSend, SEND_THROTTLE_MS);
    }

    function flushSend() {
        sendTimer = null;
        var ids = Object.keys(pendingSend);
        for (var i = 0; i < ids.length; i++) {
            var entry = pendingSend[ids[i]];
            delete pendingSend[ids[i]];
            sendRaw({
                type: 'set',
                id: entry.id,
                volume: entry.volume,
                muted: entry.muted
            });
        }
    }

    function handleMessage(msg) {
        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'state') {
            if (typeof msg.backend === 'string') backend = msg.backend;
            device = msg.device || null;
            channels = Array.isArray(msg.channels) ? msg.channels : [];
            applyLocalHolds();
            render();
            return;
        }

        /* Steady-state tick: names and icons are unchanged, so the bridge sends
           only the moving numbers as [volume, muted, active, peak]. */
        if (msg.type === 'levels') {
            if (msg.device) {
                device = device || {};
                device.name = msg.device.name || device.name;
                device.volume = msg.device.volume;
                device.muted = msg.device.muted;
                device.peak = msg.device.peak;
            }
            var levels = msg.c || {};
            for (var i = 0; i < channels.length; i++) {
                var entry = levels[channels[i].id];
                if (!entry) continue;
                channels[i].volume = entry[0];
                channels[i].muted = !!entry[1];
                channels[i].active = !!entry[2];
                channels[i].peak = entry[3];
            }
            applyLocalHolds();
            render();
            return;
        }

        if (msg.type === 'error' && msg.message) {
            if (elErrorHint) elErrorHint.textContent = String(msg.message);
        }
    }

    /* A fader the user is still moving must not snap back to a stale value that
       was already in flight when we sent ours. */
    function applyLocalHolds() {
        var t = now();
        for (var i = 0; i < channels.length; i++) {
            var held = localHold[channels[i].id];
            if (held && (t - held) < LOCAL_HOLD_MS) {
                var card = cards[channels[i].id];
                if (card && typeof card.localVolume === 'number') {
                    channels[i].volume = card.localVolume;
                    channels[i].muted = card.localMuted;
                }
            }
        }
        if (device && localHold['device:default'] && (t - localHold['device:default']) < LOCAL_HOLD_MS) {
            if (typeof deviceLocal.volume === 'number') {
                device.volume = deviceLocal.volume;
                device.muted = deviceLocal.muted;
            }
        }
    }

    var deviceLocal = {};

    /* ── Preview / offline mock data ─────────────────────────────────────── */

    function loadMockData() {
        previewMode = true;
        backend = 'mock';
        device = { name: 'Headphones (Arctis Nova 7)', volume: 0.62, muted: false, peak: 0.3 };
        channels = [
            { id: 'mock:1', kind: 'app', name: 'System Sounds', sub: 'Windows', volume: 0.8, muted: false, active: false, peak: 0, isSystem: true },
            { id: 'mock:2', kind: 'app', name: 'Steam Client WebHelper', sub: 'steamwebhelper.exe', volume: 0.55, muted: false, active: true, peak: 0.42 },
            { id: 'mock:3', kind: 'app', name: 'Mozilla Firefox', sub: 'firefox.exe', volume: 0.9, muted: false, active: true, peak: 0.66 },
            { id: 'mock:4', kind: 'app', name: 'Spotify', sub: 'spotify.exe', volume: 0.35, muted: true, active: false, peak: 0 },
            { id: 'mock:5', kind: 'tab', name: 'YouTube — Lo-fi radio', sub: 'Firefox · Window 1', volume: 0.7, muted: false, active: true, peak: 0.5 },
            { id: 'mock:6', kind: 'tab', name: 'Twitch — esl_csgo', sub: 'Firefox · Window 2', volume: 0.45, muted: false, active: true, peak: 0.28 }
        ];
        render();
    }

    /* ── Rendering ───────────────────────────────────────────────────────── */

    function visibleChannels(cfg) {
        var out = [];
        for (var i = 0; i < channels.length; i++) {
            var c = channels[i];
            if (!c || !c.id) continue;
            if (cfg.viewMode === 'apps' && c.kind !== 'app') continue;
            if (cfg.viewMode === 'tabs' && c.kind !== 'tab') continue;
            if (!cfg.showSystemSounds && c.isSystem) continue;
            if (cfg.hideSilent && !c.active && !c.isSystem) continue;
            out.push(c);
        }
        return out;
    }

    function showState(name) {
        elStateLoading.hidden = name !== 'loading';
        elStateError.hidden = name !== 'error';
        elStateEmpty.hidden = name !== 'empty';
        elChannels.hidden = name !== 'content';
    }

    function render() {
        var cfg = settings();

        // Simulated data comes either from the bridge's mock backend or from
        // this widget's own browser-preview fallback. Say so, loudly.
        elDemoChip.hidden = !(previewMode || backend === 'mock');

        // Layout override from the settings panel; 'auto' leaves it to the
        // aspect-ratio media queries in CSS.
        var root = document.documentElement;
        root.classList.toggle('mode-strips', cfg.layoutMode === 'strips');
        root.classList.toggle('mode-rows', cfg.layoutMode === 'rows');

        var list = visibleChannels(cfg);

        // Masthead
        var showDevice = cfg.showDeviceVolume && !!device;
        elMasthead.hidden = !showDevice;
        if (showDevice) renderDevice(device);

        // Non-content states. "Connecting" is only honest for the first couple
        // of attempts — after that the bridge is not there and the widget has to
        // say so instead of spinning forever.
        if (!connected && !previewMode && channels.length === 0) {
            showState((!everConnected && connectAttempts <= 2) ? 'loading' : 'error');
            elOfflineChip.hidden = true;
            clearCards();
            return;
        }
        if (list.length === 0) {
            showState('empty');
            elOfflineChip.hidden = connected || previewMode;
            clearCards();
            return;
        }

        showState('content');
        // Keep the last known mix on screen while the bridge is away, but say so.
        elOfflineChip.hidden = connected || previewMode;

        renderChannels(list, cfg);
    }

    function renderDevice(dev) {
        elDeviceName.textContent = dev.name || 'Default output';
        var vol = clamp01(Number(dev.volume) || 0);
        elDeviceFader.style.setProperty('--v', dev.muted ? 0 : vol);
        elDeviceFader.style.setProperty('--m', settings().showMeters && !dev.muted ? clamp01(Number(dev.peak) || 0) : 0);
        elDeviceValue.textContent = dev.muted ? 'Muted' : formatPercent(vol);
        elDeviceMute.classList.toggle('is-off', !!dev.muted);
    }

    function clearCards() {
        var ids = Object.keys(cards);
        for (var i = 0; i < ids.length; i++) {
            var card = cards[ids[i]];
            if (card.root.parentNode) card.root.parentNode.removeChild(card.root);
            delete cards[ids[i]];
        }
    }

    function renderChannels(list, cfg) {
        var seen = Object.create(null);

        for (var i = 0; i < list.length; i++) {
            var c = list[i];
            seen[c.id] = true;
            var card = cards[c.id] || (cards[c.id] = buildCard(c));
            updateCard(card, c, cfg);

            // Keep DOM order in sync with the model without rebuilding nodes.
            var expected = elChannels.children[i];
            if (expected !== card.root) elChannels.insertBefore(card.root, expected || null);
        }

        var ids = Object.keys(cards);
        for (var j = 0; j < ids.length; j++) {
            if (seen[ids[j]]) continue;
            var stale = cards[ids[j]];
            if (stale.root.parentNode) stale.root.parentNode.removeChild(stale.root);
            delete cards[ids[j]];
            delete localHold[ids[j]];
        }
    }

    var MUTE_SVG =
        '<svg class="ico-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" ' +
        'stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M11 5 6 9H3v6h3l5 4V5z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /></svg>' +
        '<svg class="ico-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" ' +
        'stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M11 5 6 9H3v6h3l5 4V5z" /><path d="m17 9 4 6M21 9l-4 6" /></svg>';

    function buildCard(channel) {
        var root = document.createElement('article');
        root.className = 'channel';
        root.setAttribute('data-id', channel.id);

        var id = document.createElement('div');
        id.className = 'ch-id';

        var icon = document.createElement('div');
        icon.className = 'ch-icon';

        var text = document.createElement('div');
        text.className = 'ch-text';

        var name = document.createElement('p');
        name.className = 'ch-name';

        var sub = document.createElement('p');
        sub.className = 'ch-sub';

        text.appendChild(name);
        text.appendChild(sub);
        id.appendChild(icon);
        id.appendChild(text);

        var track = document.createElement('div');
        track.className = 'track';
        track.setAttribute('role', 'slider');
        track.setAttribute('aria-valuemin', '0');
        track.setAttribute('aria-valuemax', '100');

        var meter = document.createElement('div');
        meter.className = 'track-meter';
        var fill = document.createElement('div');
        fill.className = 'track-fill';
        var limit = document.createElement('div');
        limit.className = 'track-limit';
        track.appendChild(meter);
        track.appendChild(fill);
        track.appendChild(limit);

        var value = document.createElement('p');
        value.className = 'ch-value';

        var mute = document.createElement('button');
        mute.className = 'icon-btn';
        mute.type = 'button';
        mute.innerHTML = MUTE_SVG;

        root.appendChild(id);
        root.appendChild(track);
        root.appendChild(value);
        root.appendChild(mute);

        var card = {
            root: root, icon: icon, name: name, sub: sub, track: track,
            value: value, mute: mute, iconKey: null,
            localVolume: null, localMuted: false, channel: channel
        };

        attachFader(card, track);
        mute.addEventListener('click', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            toggleMute(card);
        });

        return card;
    }

    function updateCard(card, channel, cfg) {
        card.channel = channel;

        var ceiling = ceilingFor(channel, cfg);
        var vol = Math.max(0, Math.min(ceiling, Number(channel.volume) || 0));
        var frac = ceiling > 0 ? vol / ceiling : 0;

        card.root.style.setProperty('--v', channel.muted ? 0 : frac);
        card.root.style.setProperty('--m',
            (cfg.showMeters && !channel.muted) ? clamp01(Number(channel.peak) || 0) * frac : 0);
        card.root.style.setProperty('--limit', ceiling > 0 ? (1 / ceiling) : 1);

        card.root.classList.toggle('is-muted', !!channel.muted);
        card.root.classList.toggle('no-meter', !cfg.showMeters);
        card.root.classList.toggle('can-boost', ceiling > 1);

        if (card.name.textContent !== channel.name) card.name.textContent = channel.name || '';
        var subText = channel.sub || '';
        if (card.sub.textContent !== subText) card.sub.textContent = subText;

        var iconKey = channel.icon || ('initials:' + channel.name);
        if (card.iconKey !== iconKey) {
            card.iconKey = iconKey;
            if (channel.icon) {
                card.icon.textContent = '';
                var img = document.createElement('img');
                img.alt = '';
                img.src = channel.icon;
                card.icon.appendChild(img);
            } else {
                card.icon.textContent = initialsFor(channel.name);
            }
        }

        card.value.textContent = channel.muted ? 'Muted' : formatPercent(vol);
        card.mute.classList.toggle('is-off', !!channel.muted);
        card.mute.setAttribute('aria-label', (channel.muted ? 'Unmute ' : 'Mute ') + (channel.name || ''));
        card.track.setAttribute('aria-valuenow', String(Math.round(vol * 100)));
        card.track.setAttribute('aria-label', (channel.name || 'Channel') + ' volume');
    }

    /* ── Fader interaction ───────────────────────────────────────────────── */

    function valueFromPointer(trackEl, clientX, clientY) {
        var rect = trackEl.getBoundingClientRect();
        if (isVertical()) {
            if (rect.height <= 0) return 0;
            return clamp01((rect.bottom - clientY) / rect.height);
        }
        if (rect.width <= 0) return 0;
        return clamp01((clientX - rect.left) / rect.width);
    }

    function attachFader(card, trackEl) {
        var dragging = false;

        function commit(ev) {
            var cfg = settings();
            var ceiling = ceilingFor(card.channel, cfg);
            var frac = valueFromPointer(trackEl, ev.clientX, ev.clientY);
            var volume = frac * ceiling;

            card.localVolume = volume;
            card.localMuted = false;
            localHold[card.channel.id] = now();

            // Optimistic paint so the fader tracks the finger even if the
            // bridge is a frame or two behind.
            card.channel.volume = volume;
            card.channel.muted = false;
            updateCard(card, card.channel, cfg);

            queueSend(card.channel.id, { volume: volume, muted: false });
        }

        trackEl.addEventListener('pointerdown', function (ev) {
            if (ev.button !== undefined && ev.button !== 0) return;
            dragging = true;
            card.root.classList.add('is-dragging');
            try { trackEl.setPointerCapture(ev.pointerId); } catch (e) { }
            commit(ev);
            ev.preventDefault();
        });

        trackEl.addEventListener('pointermove', function (ev) {
            if (!dragging) return;
            commit(ev);
            ev.preventDefault();
        });

        function end(ev) {
            if (!dragging) return;
            dragging = false;
            card.root.classList.remove('is-dragging');
            try { trackEl.releasePointerCapture(ev.pointerId); } catch (e) { }
            flushSend();
        }

        trackEl.addEventListener('pointerup', end);
        trackEl.addEventListener('pointercancel', end);
    }

    function toggleMute(card) {
        var cfg = settings();
        var next = !card.channel.muted;
        card.channel.muted = next;
        card.localMuted = next;
        card.localVolume = card.channel.volume;
        localHold[card.channel.id] = now();
        updateCard(card, card.channel, cfg);
        queueSend(card.channel.id, { volume: card.channel.volume, muted: next });
        flushSend();
    }

    /* Master fader in the masthead */
    (function attachDeviceFader() {
        var bar = elDeviceFader.querySelector('.hbar');
        var dragging = false;

        function commit(ev) {
            if (!device) return;
            var rect = bar.getBoundingClientRect();
            if (rect.width <= 0) return;
            var volume = clamp01((ev.clientX - rect.left) / rect.width);
            device.volume = volume;
            device.muted = false;
            deviceLocal = { volume: volume, muted: false };
            localHold['device:default'] = now();
            renderDevice(device);
            queueSend('device:default', { volume: volume, muted: false });
        }

        bar.addEventListener('pointerdown', function (ev) {
            if (ev.button !== undefined && ev.button !== 0) return;
            dragging = true;
            try { bar.setPointerCapture(ev.pointerId); } catch (e) { }
            commit(ev);
            ev.preventDefault();
        });
        bar.addEventListener('pointermove', function (ev) {
            if (!dragging) return;
            commit(ev);
            ev.preventDefault();
        });
        function end(ev) {
            if (!dragging) return;
            dragging = false;
            try { bar.releasePointerCapture(ev.pointerId); } catch (e) { }
            flushSend();
        }
        bar.addEventListener('pointerup', end);
        bar.addEventListener('pointercancel', end);

        elDeviceMute.addEventListener('click', function (ev) {
            ev.preventDefault();
            if (!device) return;
            device.muted = !device.muted;
            deviceLocal = { volume: device.volume, muted: device.muted };
            localHold['device:default'] = now();
            renderDevice(device);
            queueSend('device:default', { volume: device.volume, muted: device.muted });
            flushSend();
        });
    })();

    /* ── iCUE lifecycle ──────────────────────────────────────────────────── */

    function applyStyles() {
        var root = document.documentElement;
        root.style.setProperty('--text-color', propString('textColor', '#ffffff'));
        root.style.setProperty('--accent-color', propString('accentColor', '#4cc2ff'));
        root.style.setProperty('--bg-color', propString('backgroundColor', '#000000'));
        root.style.setProperty('--bg-opacity', propNumber('transparency', 0, 100, 100) / 100);
    }

    var lastPort = null;
    var lastConfigKey = null;

    function handleDataUpdated() {
        invalidateSettings();
        applyStyles();

        var cfg = settings();

        // Reconnect only when the port actually changed.
        if (lastPort !== null && lastPort !== cfg.port) {
            everConnected = false;
            reconnectDelay = RECONNECT_MIN_MS;
            if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
            connect();
        }
        lastPort = cfg.port;

        var configKey = cfg.groupByApp + '|' + cfg.showMeters + '|' + cfg.maxBoost;
        if (configKey !== lastConfigKey) {
            lastConfigKey = configKey;
            pushConfig();
        }

        render();
    }

    function handleInitialized() {
        invalidateSettings();
        applyStyles();
        lastPort = settings().port;
        connect();
        handleDataUpdated();
    }

    /* Exposed under a private namespace so the page-scope iCUE handlers can
       delegate without shadowing themselves. */
    window.__mixerBridge = {
        dataUpdated: handleDataUpdated,
        initialized: handleInitialized
    };

    /* A single false read of iCUE_initialized is a race, not proof this is a
       browser — retry for a short grace window before falling back. */
    var bootAttempts = 0;
    function bootCheck() {
        if (typeof iCUE_initialized !== 'undefined' && iCUE_initialized) {
            handleInitialized();
            return;
        }
        if (bootAttempts < BOOT_RETRY_MAX) {
            bootAttempts++;
            setTimeout(bootCheck, BOOT_RETRY_MS);
            return;
        }
        // Genuinely outside iCUE: still try the bridge, and show mock data
        // meanwhile so the layout can be inspected in a plain browser.
        applyStyles();
        lastPort = settings().port;
        connect();
        setTimeout(function () {
            if (!connected) loadMockData();
        }, 1200);
        render();
    }

    // Re-evaluate the resolved orientation when the slot changes shape.
    window.addEventListener('resize', function () { render(); });

    bootCheck();
})();

/* Page-scope handlers referenced by the icueEvents map at the top of this file.
   They are hoisted, so the map above captures them before the IIFE runs. */
function onIcueDataUpdated() {
    if (window.__mixerBridge) window.__mixerBridge.dataUpdated();
}

function onIcueInitialized() {
    if (window.__mixerBridge) window.__mixerBridge.initialized();
}
