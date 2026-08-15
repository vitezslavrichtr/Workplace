/* ==========================================================================
 * Mixer Bridge — page-side volume control
 *
 * Applies the level the widget asked for to every media element in this frame.
 *
 *  0–100%  : plain `element.volume`, which never breaks and never taints media.
 *  >100%   : a WebAudio gain stage, because `element.volume` cannot exceed 1.
 *            createMediaElementSource() silences cross-origin media that has no
 *            CORS headers, so it is attached lazily and rolled back on failure.
 *
 * Runs in every frame (`all_frames`), since audio frequently lives in an iframe.
 * ========================================================================== */

(function () {
    'use strict';

    if (typeof document === 'undefined') return;

    const api = typeof browser !== 'undefined' ? browser : chrome;

    let target = { volume: 1, muted: false };
    let active = false;           // has the widget ever set a level for this tab?

    /** media element -> { context, source, gain, failed } */
    const chains = new WeakMap();
    /** elements we have already wired listeners to */
    const wired = new WeakSet();

    function mediaElements() {
        return document.querySelectorAll('video, audio');
    }

    function ensureGainChain(element) {
        let chain = chains.get(element);
        if (chain) return chain.failed ? null : chain;

        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) {
            chains.set(element, { failed: true });
            return null;
        }

        try {
            const context = new Ctx();
            const source = context.createMediaElementSource(element);
            const gain = context.createGain();
            source.connect(gain);
            gain.connect(context.destination);
            chain = { context, source, gain, failed: false };
            chains.set(element, chain);
            return chain;
        } catch (e) {
            // Already-connected element, or cross-origin media we must not touch.
            chains.set(element, { failed: true });
            return null;
        }
    }

    function applyTo(element) {
        if (!element) return;
        try {
            element.muted = !!target.muted;

            if (target.volume <= 1) {
                const chain = chains.get(element);
                if (chain && !chain.failed) chain.gain.gain.value = 1;
                element.volume = Math.max(0, target.volume);
                return;
            }

            // Boost: element.volume stays at unity and the gain node does the rest.
            const chain = ensureGainChain(element);
            if (chain) {
                element.volume = 1;
                chain.gain.gain.value = target.volume;
                if (chain.context.state === 'suspended') {
                    chain.context.resume().catch(() => { });
                }
            } else {
                element.volume = 1; // boost unavailable here; cap at 100%
            }
        } catch (e) {
            /* element torn down mid-update */
        }
    }

    function applyAll() {
        if (!active) return;
        const elements = mediaElements();
        for (let i = 0; i < elements.length; i++) {
            wire(elements[i]);
            applyTo(elements[i]);
        }
    }

    /* Re-assert on lifecycle events rather than on every `volumechange`: the page
       keeps its own slider working, and we win again the next time it plays. */
    function wire(element) {
        if (wired.has(element)) return;
        wired.add(element);
        ['loadstart', 'loadedmetadata', 'play', 'playing', 'canplay'].forEach((name) => {
            element.addEventListener(name, () => applyTo(element), true);
        });
    }

    const observer = new MutationObserver((records) => {
        if (!active) return;
        let found = false;
        for (const record of records) {
            for (const node of record.addedNodes) {
                if (!(node instanceof Element)) continue;
                if (node.matches && node.matches('video, audio')) {
                    found = true;
                } else if (node.querySelector && node.querySelector('video, audio')) {
                    found = true;
                }
            }
        }
        if (found) applyAll();
    });

    function startObserving() {
        const root = document.documentElement || document;
        if (root) observer.observe(root, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startObserving, { once: true });
    } else {
        startObserving();
    }

    // Catch media created and played entirely from script.
    document.addEventListener('play', (event) => {
        if (!active) return;
        const element = event.target;
        if (element instanceof HTMLMediaElement) {
            wire(element);
            applyTo(element);
        }
    }, true);

    api.runtime.onMessage.addListener((msg) => {
        if (!msg || msg.type !== 'mixer-apply') return;
        target = {
            volume: typeof msg.volume === 'number' ? msg.volume : target.volume,
            muted: typeof msg.muted === 'boolean' ? msg.muted : target.muted,
        };
        active = true;
        applyAll();
    });

    // A fresh document starts at default volume — ask what it should be.
    try {
        const pending = api.runtime.sendMessage({ type: 'mixer-hello' });
        if (pending && typeof pending.then === 'function') {
            pending.then((level) => {
                if (!level) return;
                target = { volume: level.volume, muted: level.muted };
                active = true;
                applyAll();
            }).catch(() => { });
        }
    } catch (e) {
        /* background not ready; it re-applies on tabs.onUpdated */
    }
})();
