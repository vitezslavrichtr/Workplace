/* Options page: bridge port plus a live reachability check. */

const api = typeof browser !== 'undefined' ? browser : chrome;
const DEFAULT_PORT = 51234;

const portInput = document.getElementById('port');
const saveButton = document.getElementById('save');
const statusText = document.getElementById('status');
const connText = document.getElementById('conn');
const dot = document.getElementById('dot');

async function load() {
    let value = DEFAULT_PORT;
    try {
        const stored = await api.storage.local.get({ port: DEFAULT_PORT });
        value = stored.port;
    } catch (e) { /* keep default */ }
    portInput.value = value;
    probe(value);
}

function currentPort() {
    const value = parseInt(portInput.value, 10);
    return Number.isFinite(value) && value > 0 && value < 65536 ? value : null;
}

async function save() {
    const value = currentPort();
    if (value === null) {
        statusText.style.color = 'var(--bad)';
        statusText.textContent = 'Enter a port between 1 and 65535.';
        return;
    }
    await api.storage.local.set({ port: value });
    statusText.style.color = 'var(--ok)';
    statusText.textContent = 'Saved.';
    probe(value);
}

/* Open a short-lived socket purely to report whether the bridge is up. */
function probe(value) {
    dot.className = 'dot';
    connText.textContent = 'Checking connection…';

    let settled = false;
    let ws;
    try {
        ws = new WebSocket(`ws://127.0.0.1:${value}/`);
    } catch (e) {
        settle(false);
        return;
    }

    const timer = setTimeout(() => {
        try { ws.close(); } catch (e) { /* already gone */ }
        settle(false);
    }, 2500);

    function settle(up) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        dot.className = 'dot ' + (up ? 'on' : 'off');
        connText.textContent = up
            ? `Connected to Mixer Bridge on port ${value}.`
            : `No Mixer Bridge found on port ${value}. Start it on this PC.`;
    }

    ws.onopen = () => {
        settle(true);
        try { ws.close(); } catch (e) { /* already gone */ }
    };
    ws.onerror = () => settle(false);
    ws.onclose = () => settle(settled ? true : false);
}

saveButton.addEventListener('click', save);
portInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') save();
});

load();
