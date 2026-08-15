/* ==========================================================================
 * Mixer Bridge — background worker
 *
 * Publishes every audible tab to the local bridge as a `tab:` channel and
 * applies the volume commands the widget sends back. Windows only sees one
 * audio session per browser process, so per-tab level has to be applied inside
 * the page — that is what content.js does.
 *
 * One codebase for Chrome/Edge (service worker) and Firefox (event page); the
 * manifest declares both entry points and each browser ignores the other's.
 * ========================================================================== */

const DEFAULT_PORT = 51234;
const REPORT_INTERVAL_MS = 5000;   // also keeps the MV3 worker alive via socket traffic
const RECONNECT_MIN_MS = 2000;
const RECONNECT_MAX_MS = 30000;
const FAVICON_MAX_BYTES = 24 * 1024;

const api = typeof browser !== 'undefined' ? browser : chrome;

let socket = null;
let reconnectDelay = RECONNECT_MIN_MS;
let reconnectTimer = null;
let reportTimer = null;
let port = DEFAULT_PORT;

/** tabId -> { volume, muted } — the level we believe each tab should have. */
const levels = new Map();
/** favicon URL -> data: URI (or null when it could not be inlined). */
const faviconCache = new Map();
/** windowId -> stable 1-based number for display. */
const windowNumbers = new Map();

/* ── settings ────────────────────────────────────────────────────────────── */

async function loadPort() {
    try {
        const stored = await api.storage.local.get({ port: DEFAULT_PORT });
        const value = parseInt(stored.port, 10);
        port = Number.isFinite(value) && value > 0 && value < 65536 ? value : DEFAULT_PORT;
    } catch (e) {
        port = DEFAULT_PORT;
    }
    return port;
}

/* ── bridge connection ───────────────────────────────────────────────────── */

function connect() {
    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
        return;
    }
    let ws;
    try {
        ws = new WebSocket(`ws://127.0.0.1:${port}/`);
    } catch (e) {
        scheduleReconnect();
        return;
    }
    socket = ws;

    ws.onopen = () => {
        if (socket !== ws) return;
        reconnectDelay = RECONNECT_MIN_MS;
        send({ type: 'hello', role: 'extension', version: 1 });
        reportTabs();
    };

    ws.onmessage = (event) => {
        if (socket !== ws) return;
        let msg;
        try {
            msg = JSON.parse(event.data);
        } catch (e) {
            return;
        }
        if (msg && msg.type === 'set') handleSet(msg);
    };

    ws.onerror = () => { /* onclose drives the retry */ };

    ws.onclose = () => {
        if (socket !== ws) return;
        socket = null;
        scheduleReconnect();
    };
}

function scheduleReconnect() {
    if (reconnectTimer) return;
    reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connect();
    }, reconnectDelay);
    reconnectDelay = Math.min(RECONNECT_MAX_MS, Math.round(reconnectDelay * 1.6));
}

function send(obj) {
    if (!socket || socket.readyState !== WebSocket.OPEN) return false;
    try {
        socket.send(JSON.stringify(obj));
        return true;
    } catch (e) {
        return false;
    }
}

/* ── applying volume ─────────────────────────────────────────────────────── */

function handleSet(msg) {
    const tabId = parseInt(String(msg.id || '').replace(/^tab:/, ''), 10);
    if (!Number.isFinite(tabId)) return;

    const current = levels.get(tabId) || { volume: 1, muted: false };
    const next = {
        volume: typeof msg.volume === 'number' ? Math.max(0, Math.min(5, msg.volume)) : current.volume,
        muted: typeof msg.muted === 'boolean' ? msg.muted : current.muted,
    };
    levels.set(tabId, next);
    applyToTab(tabId, next);
}

function applyToTab(tabId, level) {
    const payload = { type: 'mixer-apply', volume: level.volume, muted: level.muted };
    try {
        // Every frame gets it: media often lives in an iframe.
        api.tabs.sendMessage(tabId, payload).catch(() => { });
    } catch (e) {
        try {
            api.tabs.sendMessage(tabId, payload, () => void api.runtime.lastError);
        } catch (_) { /* tab gone */ }
    }
}

/* ── favicons ────────────────────────────────────────────────────────────── */

function bytesToBase64(bytes) {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
}

/* Inline the favicon so the widget itself never makes an outbound request. */
async function faviconDataUri(url) {
    if (!url) return null;
    if (url.startsWith('data:')) return url;
    if (faviconCache.has(url)) return faviconCache.get(url);

    faviconCache.set(url, null); // avoid stampeding while the fetch is in flight
    try {
        const response = await fetch(url, { credentials: 'omit', cache: 'force-cache' });
        if (!response.ok) return null;
        const buffer = await response.arrayBuffer();
        if (buffer.byteLength === 0 || buffer.byteLength > FAVICON_MAX_BYTES) return null;
        const type = (response.headers.get('content-type') || 'image/png').split(';')[0].trim();
        if (!type.startsWith('image/')) return null;
        const uri = `data:${type};base64,${bytesToBase64(new Uint8Array(buffer))}`;
        faviconCache.set(url, uri);
        return uri;
    } catch (e) {
        return null;
    }
}

/* ── reporting tabs ──────────────────────────────────────────────────────── */

function windowNumber(windowId) {
    if (!windowNumbers.has(windowId)) {
        windowNumbers.set(windowId, windowNumbers.size + 1);
    }
    return windowNumbers.get(windowId);
}

function hostnameOf(url) {
    try {
        return new URL(url).hostname.replace(/^www\./, '');
    } catch (e) {
        return '';
    }
}

async function reportTabs() {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;

    let tabs;
    try {
        tabs = await api.tabs.query({});
    } catch (e) {
        return;
    }

    const live = new Set(tabs.map(t => t.id));
    for (const id of Array.from(levels.keys())) {
        if (!live.has(id)) levels.delete(id);
    }

    // Show tabs that are making sound, plus any tab the user has already
    // adjusted — otherwise a tab you just muted would vanish from the mixer.
    const interesting = tabs.filter(t => t.audible || t.mutedInfo?.muted || levels.has(t.id));

    const payload = await Promise.all(interesting.map(async (tab) => {
        const level = levels.get(tab.id) || { volume: 1, muted: !!tab.mutedInfo?.muted };
        const host = hostnameOf(tab.url);
        return {
            id: String(tab.id),
            title: tab.title || host || 'Browser tab',
            sub: [host, `Window ${windowNumber(tab.windowId)}`].filter(Boolean).join(' · '),
            favicon: await faviconDataUri(tab.favIconUrl),
            volume: level.volume,
            muted: level.muted,
            audible: !!tab.audible,
        };
    }));

    send({ type: 'tabs', tabs: payload });
}

/* ── lifecycle ───────────────────────────────────────────────────────────── */

function startReporting() {
    if (reportTimer) clearInterval(reportTimer);
    reportTimer = setInterval(reportTabs, REPORT_INTERVAL_MS);
}

async function boot() {
    await loadPort();
    connect();
    startReporting();
    try {
        await api.alarms.create('mixer-keepalive', { periodInMinutes: 0.5 });
    } catch (e) { /* alarms unavailable */ }
}

api.alarms?.onAlarm.addListener(() => {
    connect();
    reportTabs();
});

api.runtime.onStartup?.addListener(boot);
api.runtime.onInstalled?.addListener(boot);

api.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    // Re-apply after a navigation: the fresh document has default volume.
    if (changeInfo.status === 'complete' && levels.has(tabId)) {
        applyToTab(tabId, levels.get(tabId));
    }
    if (changeInfo.audible !== undefined || changeInfo.status === 'complete'
        || changeInfo.title !== undefined || changeInfo.favIconUrl !== undefined) {
        reportTabs();
    }
});

api.tabs.onRemoved.addListener((tabId) => {
    levels.delete(tabId);
    reportTabs();
});

api.tabs.onCreated.addListener(() => reportTabs());

api.storage.onChanged.addListener(async (changes, area) => {
    if (area !== 'local' || !changes.port) return;
    await loadPort();
    if (socket) {
        try { socket.close(); } catch (e) { /* already closing */ }
        socket = null;
    }
    reconnectDelay = RECONNECT_MIN_MS;
    connect();
});

/* A freshly loaded content script asks for the level it should be at. */
api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg && msg.type === 'mixer-hello' && sender.tab && levels.has(sender.tab.id)) {
        sendResponse(levels.get(sender.tab.id));
        return true;
    }
    sendResponse(null);
    return true;
});

boot();
