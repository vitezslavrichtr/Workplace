#!/usr/bin/env node
// Captures the measurable design system of a live page so a recreation can be
// built from real values instead of eyeballed ones.
//
// Usage: node tools/extract-design.mjs <url> [outDir=analysis]
//
// Output (in outDir):
//   screens/<width>.png   full-page screenshots per breakpoint
//   page.html             rendered DOM at desktop width
//   css/*.css             every stylesheet the page loaded
//   assets/*              fonts, images, videos, svgs the page loaded
//   design-report.json    raw aggregated measurements
//   design-report.md      human-readable summary (tokens by frequency)

import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const url = process.argv[2];
const outDir = path.resolve(process.argv[3] || 'analysis');
if (!url) {
  console.error('Usage: node tools/extract-design.mjs <url> [outDir]');
  process.exit(1);
}

const VIEWPORTS = [375, 768, 1024, 1280, 1440, 1920];
const DESKTOP = 1440;

const ASSET_TYPES = /^(font|image|media|stylesheet)$/;

async function ensureDirs() {
  for (const d of ['screens', 'css', 'assets']) {
    await fs.mkdir(path.join(outDir, d), { recursive: true });
  }
}

function assetName(resUrl, contentType) {
  const u = new URL(resUrl);
  let base = path.basename(u.pathname) || 'index';
  base = base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  if (!path.extname(base)) {
    const ext = (contentType || '').split('/')[1]?.split(/[;+]/)[0];
    if (ext) base += '.' + ext;
  }
  const hash = crypto.createHash('md5').update(resUrl).digest('hex').slice(0, 6);
  return `${hash}-${base}`;
}

// Scroll slowly to the bottom so lazy media and scroll-triggered animations fire.
async function autoScroll(page) {
  await page.evaluate(async () => {
    const step = Math.round(window.innerHeight * 0.6);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 250));
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((r) => setTimeout(r, 800));
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 500));
  });
}

// Runs inside the page. Returns aggregated computed-style statistics.
function collectInPage() {
  const tally = (map, key, extra) => {
    if (key === undefined || key === null || key === '') return;
    const e = map.get(key) || { count: 0, examples: [] };
    e.count++;
    if (extra && e.examples.length < 3) e.examples.push(extra);
    map.set(key, e);
  };
  const toList = (map) =>
    [...map.entries()].map(([value, v]) => ({ value, ...v })).sort((a, b) => b.count - a.count);

  const isVisible = (el, cs) => {
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const describe = (el) => {
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 3).join('.') : '';
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (cls ? '.' + cls : '');
  };
  const ownText = (el) =>
    [...el.childNodes]
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

  const maps = {
    typography: new Map(),
    fontFamilies: new Map(),
    textColors: new Map(),
    bgColors: new Map(),
    gradients: new Map(),
    borderColors: new Map(),
    borders: new Map(),
    radii: new Map(),
    shadows: new Map(),
    padding: new Map(),
    margin: new Map(),
    gaps: new Map(),
    maxWidths: new Map(),
    gridTemplates: new Map(),
    transitions: new Map(),
    animations: new Map(),
    filters: new Map(),
    zIndex: new Map(),
  };

  const sides = (cs, prop) =>
    ['Top', 'Right', 'Bottom', 'Left'].map((s) => cs[prop + s]).join(' ');

  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (!isVisible(el, cs)) continue;
    const who = describe(el);
    const text = ownText(el);

    if (text) {
      const key = [cs.fontFamily, cs.fontSize, cs.fontWeight, cs.lineHeight, cs.letterSpacing, cs.textTransform, cs.fontStyle].join(' | ');
      tally(maps.typography, key, { el: who, text: text.slice(0, 60) });
      tally(maps.fontFamilies, cs.fontFamily, who);
      tally(maps.textColors, cs.color, who);
    }
    if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)') tally(maps.bgColors, cs.backgroundColor, who);
    if (cs.backgroundImage !== 'none' && cs.backgroundImage.includes('gradient')) tally(maps.gradients, cs.backgroundImage, who);
    if (cs.borderTopStyle !== 'none' || cs.borderBottomStyle !== 'none' || cs.borderLeftStyle !== 'none') {
      tally(maps.borders, [cs.borderTop, cs.borderRight, cs.borderBottom, cs.borderLeft].join(' / '), who);
      tally(maps.borderColors, cs.borderTopColor, who);
    }
    if (cs.borderRadius !== '0px') tally(maps.radii, cs.borderRadius, who);
    if (cs.boxShadow !== 'none') tally(maps.shadows, cs.boxShadow, who);
    const pad = sides(cs, 'padding');
    if (pad !== '0px 0px 0px 0px') tally(maps.padding, pad, who);
    const mar = sides(cs, 'margin');
    if (mar !== '0px 0px 0px 0px') tally(maps.margin, mar, who);
    if (cs.rowGap !== 'normal' || cs.columnGap !== 'normal') {
      const g = `${cs.rowGap} ${cs.columnGap}`;
      if (g !== '0px 0px') tally(maps.gaps, g, who);
    }
    if (cs.maxWidth !== 'none') tally(maps.maxWidths, cs.maxWidth, who);
    if (cs.display.includes('grid')) tally(maps.gridTemplates, `${cs.gridTemplateColumns} / gap ${cs.columnGap}`, who);
    if (cs.transitionDuration !== '0s') tally(maps.transitions, `${cs.transitionProperty} ${cs.transitionDuration} ${cs.transitionTimingFunction} ${cs.transitionDelay}`, who);
    if (cs.animationName !== 'none') tally(maps.animations, `${cs.animationName} ${cs.animationDuration} ${cs.animationTimingFunction} ${cs.animationIterationCount}`, who);
    if (cs.filter !== 'none' || cs.backdropFilter !== 'none') tally(maps.filters, `filter:${cs.filter} backdrop:${cs.backdropFilter}`, who);
    if (cs.position !== 'static' && cs.zIndex !== 'auto') tally(maps.zIndex, `${cs.position} z${cs.zIndex}`, who);
  }

  // Readable stylesheet rules (cross-origin sheets are saved from network instead).
  const media = new Map();
  const fontFaces = [];
  const keyframes = [];
  const rootVars = {};
  const walk = (rules, cond) => {
    for (const r of rules) {
      if (r instanceof CSSMediaRule) {
        tally(media, r.conditionText || r.media.mediaText);
        walk(r.cssRules, r.conditionText);
      } else if (r instanceof CSSFontFaceRule) {
        fontFaces.push(r.cssText.slice(0, 600));
      } else if (r instanceof CSSKeyframesRule) {
        keyframes.push(r.cssText.slice(0, 1500));
      } else if (r instanceof CSSStyleRule && !cond && /^(:root|html|body)$/.test(r.selectorText)) {
        for (const p of r.style) if (p.startsWith('--')) rootVars[p] = r.style.getPropertyValue(p).trim();
      } else if (r.cssRules) {
        walk(r.cssRules, cond);
      }
    }
  };
  for (const sheet of document.styleSheets) {
    try { walk(sheet.cssRules); } catch { /* cross-origin */ }
  }

  // Interactive components.
  const components = [...document.querySelectorAll('a, button, [role=button], input, select, textarea')]
    .filter((el) => isVisible(el, getComputedStyle(el)))
    .slice(0, 150)
    .map((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        el: describe(el),
        text: (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().slice(0, 60),
        href: el.getAttribute('href'),
        box: [Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)],
        style: {
          font: `${cs.fontWeight} ${cs.fontSize}/${cs.lineHeight} ${cs.fontFamily}`,
          letterSpacing: cs.letterSpacing,
          textTransform: cs.textTransform,
          textDecoration: cs.textDecorationLine,
          color: cs.color,
          background: cs.backgroundColor,
          border: cs.border,
          radius: cs.borderRadius,
          padding: sides(cs, 'padding'),
          shadow: cs.boxShadow,
          transition: cs.transition,
          cursor: cs.cursor,
        },
      };
    });

  // Media.
  const media_ = [...document.querySelectorAll('img, video, picture source, svg, canvas, iframe')]
    .filter((el) => el.tagName.toLowerCase() === 'source' || isVisible(el, getComputedStyle(el)))
    .map((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const tag = el.tagName.toLowerCase();
      const o = {
        tag,
        el: describe(el),
        box: [Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)],
        radius: cs.borderRadius,
        objectFit: cs.objectFit,
        objectPosition: cs.objectPosition,
        filter: cs.filter,
      };
      if (tag === 'img') Object.assign(o, { src: el.currentSrc || el.src, alt: el.alt, natural: [el.naturalWidth, el.naturalHeight], loading: el.loading });
      if (tag === 'video') Object.assign(o, { src: el.currentSrc || el.src, poster: el.poster, autoplay: el.autoplay, loop: el.loop, muted: el.muted });
      if (tag === 'source') Object.assign(o, { srcset: el.srcset, media: el.media, type: el.type });
      if (tag === 'svg' && r.width <= 64 && r.height <= 64) o.markup = el.outerHTML.slice(0, 2000);
      if (tag === 'iframe') o.src = el.src;
      return o;
    });

  const bgImages = [...document.querySelectorAll('body *')]
    .map((el) => [describe(el), getComputedStyle(el).backgroundImage])
    .filter(([, b]) => b.startsWith('url('))
    .slice(0, 50);

  // Page outline: top-level blocks with their vertical rhythm.
  const outline = [];
  const root = document.querySelector('main') || document.body;
  const blocks = [...root.children].length === 1 ? [...root.children[0].children] : [...root.children];
  for (const el of [document.querySelector('header'), ...blocks, document.querySelector('footer')]) {
    if (!el || outline.some((o) => o.node === el)) continue;
    const cs = getComputedStyle(el);
    if (!isVisible(el, cs)) continue;
    const r = el.getBoundingClientRect();
    outline.push({
      node: el,
      el: describe(el),
      top: Math.round(r.y + scrollY),
      height: Math.round(r.height),
      width: Math.round(r.width),
      padding: sides(cs, 'padding'),
      background: cs.backgroundColor,
      heading: el.querySelector('h1,h2,h3')?.innerText.trim().slice(0, 80) || '',
      position: cs.position,
    });
  }

  const bodyCs = getComputedStyle(document.body);
  return {
    title: document.title,
    lang: document.documentElement.lang,
    meta: Object.fromEntries([...document.querySelectorAll('meta[name], meta[property]')].map((m) => [m.getAttribute('name') || m.getAttribute('property'), m.content])),
    generator: document.querySelector('meta[name=generator]')?.content || '',
    body: { font: bodyCs.font, color: bodyCs.color, background: bodyCs.backgroundColor, fontSmoothing: bodyCs.webkitFontSmoothing },
    docHeight: document.documentElement.scrollHeight,
    ...Object.fromEntries(Object.entries(maps).map(([k, m]) => [k, toList(m)])),
    mediaQueries: toList(media),
    fontFaces,
    keyframes,
    rootVars,
    components,
    media: media_,
    bgImages,
    outline: outline.map(({ node, ...o }) => o),
    fontsLoaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight} ${f.style}`),
  };
}

// Hover each distinct interactive element and record which styles change.
async function collectHoverStates(page) {
  const handles = await page.$$('a, button, [role=button]');
  const seen = new Set();
  const out = [];
  for (const h of handles.slice(0, 60)) {
    const read = () =>
      h.evaluate((el) => {
        const cs = getComputedStyle(el);
        const pick = (e) => {
          const c = getComputedStyle(e);
          return { color: c.color, bg: c.backgroundColor, border: c.borderColor, shadow: c.boxShadow, transform: c.transform, opacity: c.opacity, textDecoration: c.textDecorationLine, filter: c.filter };
        };
        const child = el.querySelector('img, svg, span, div');
        return { key: el.tagName + '|' + el.className + '|' + cs.fontSize, self: pick(el), child: child ? pick(child) : null, text: (el.innerText || '').trim().slice(0, 40) };
      });
    try {
      if (!(await h.isVisible())) continue;
      const before = await read();
      if (seen.has(before.key)) continue;
      seen.add(before.key);
      await h.scrollIntoViewIfNeeded();
      await h.hover({ timeout: 2000 });
      await page.waitForTimeout(700);
      const after = await read();
      await page.mouse.move(0, 0);
      const diff = {};
      for (const part of ['self', 'child']) {
        if (!before[part] || !after[part]) continue;
        for (const k of Object.keys(before[part])) {
          if (before[part][k] !== after[part][k]) diff[`${part}.${k}`] = [before[part][k], after[part][k]];
        }
      }
      if (Object.keys(diff).length) out.push({ text: before.text, key: before.key, diff });
    } catch { /* detached or covered */ }
  }
  return out;
}

function mdTable(rows, cols, limit = 25) {
  if (!rows?.length) return '_none found_\n';
  const head = `| ${cols.join(' | ')} |\n| ${cols.map(() => '---').join(' | ')} |\n`;
  return head + rows.slice(0, limit).map((r) => `| ${cols.map((c) => String(r[c] ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')).join(' | ')} |`).join('\n') + '\n';
}

function toMarkdown(report) {
  const d = report.desktop;
  const ex = (r) => ({ ...r, examples: (r.examples || []).map((e) => (typeof e === 'string' ? e : `${e.el}: "${e.text}"`)).join('; ') });
  const sec = (title, rows, cols = ['value', 'count', 'examples'], limit) => `## ${title}\n\n${mdTable(rows?.map(ex), cols, limit)}\n`;
  let md = `# Design report: ${report.url}\n\nCaptured ${report.capturedAt}. Title: ${d.title}. Generator: ${d.generator || 'n/a'}.\n\n`;
  md += `Body: \`${d.body.font}\`, color \`${d.body.color}\`, background \`${d.body.background}\`. Document height at ${DESKTOP}px: ${d.docHeight}px.\n\n`;
  md += `Fonts loaded: ${d.fontsLoaded.join(', ') || 'none reported'}\n\n`;
  md += sec('Typography (family | size | weight | line-height | tracking | transform | style)', d.typography, undefined, 40);
  md += sec('Text colors', d.textColors);
  md += sec('Background colors', d.bgColors);
  md += sec('Gradients', d.gradients);
  md += sec('Borders', d.borders);
  md += sec('Border radii', d.radii);
  md += sec('Shadows', d.shadows);
  md += sec('Padding', d.padding, undefined, 40);
  md += sec('Margin', d.margin, undefined, 40);
  md += sec('Gaps (row column)', d.gaps);
  md += sec('Max widths (containers)', d.maxWidths);
  md += sec('Grid templates', d.gridTemplates);
  md += sec('Transitions', d.transitions);
  md += sec('Animations', d.animations);
  md += sec('Filters', d.filters);
  md += sec('Media queries (breakpoints)', d.mediaQueries, ['value', 'count'], 60);
  md += `## CSS custom properties on :root\n\n\`\`\`css\n${Object.entries(d.rootVars).map(([k, v]) => `${k}: ${v};`).join('\n') || '/* none readable */'}\n\`\`\`\n\n`;
  md += `## @font-face\n\n\`\`\`css\n${d.fontFaces.join('\n\n') || '/* none readable */'}\n\`\`\`\n\n`;
  md += `## @keyframes\n\n\`\`\`css\n${d.keyframes.join('\n\n') || '/* none readable */'}\n\`\`\`\n\n`;
  md += `## Page outline at ${DESKTOP}px\n\n${mdTable(d.outline, ['el', 'top', 'height', 'width', 'padding', 'background', 'position', 'heading'], 80)}\n`;
  md += `## Interactive components\n\n${mdTable(d.components.map((c) => ({ ...c, box: c.box.join(','), ...c.style })), ['el', 'text', 'box', 'font', 'color', 'background', 'border', 'radius', 'padding', 'transition'], 80)}\n`;
  md += `## Hover states\n\n${mdTable(report.hover.map((h) => ({ text: h.text, key: h.key, diff: Object.entries(h.diff).map(([k, [a, b]]) => `${k}: ${a} → ${b}`).join('; ') })), ['text', 'key', 'diff'], 60)}\n`;
  md += `## Media\n\n${mdTable(d.media.map((m) => ({ ...m, box: m.box.join(','), natural: m.natural?.join('x'), src: m.src || m.srcset || '' })), ['tag', 'el', 'box', 'natural', 'radius', 'objectFit', 'src'], 80)}\n`;
  md += `## Responsive changes\n\n${mdTable(report.responsive, ['width', 'docHeight', 'topTypography', 'bodyFont'], 10)}\n`;
  md += `## Network assets saved\n\n${mdTable(report.assets, ['type', 'file', 'bytes', 'url'], 200)}\n`;
  return md;
}

async function main() {
  await ensureDirs();
  const browser = await chromium.launch();
  const assets = [];
  const report = { url, capturedAt: new Date().toISOString(), responsive: [], assets };

  for (const width of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    if (width === DESKTOP) {
      page.on('response', async (res) => {
        const type = res.request().resourceType();
        if (!ASSET_TYPES.test(type) || res.status() >= 300) return;
        try {
          const body = await res.body();
          const ct = res.headers()['content-type'] || '';
          const file = assetName(res.url(), ct);
          const dir = type === 'stylesheet' ? 'css' : 'assets';
          await fs.writeFile(path.join(outDir, dir, file), body);
          assets.push({ type, file: `${dir}/${file}`, bytes: body.length, url: res.url() });
        } catch { /* body unavailable (e.g. redirect) */ }
      });
    }
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
    await autoScroll(page);
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(outDir, 'screens', `${width}.png`), fullPage: true });
    const data = await page.evaluate(collectInPage);
    report.responsive.push({
      width,
      docHeight: data.docHeight,
      topTypography: data.typography.slice(0, 5).map((t) => `${t.value} (${t.count})`).join('<br>'),
      bodyFont: data.body.font,
    });
    if (width === DESKTOP) {
      report.desktop = data;
      await fs.writeFile(path.join(outDir, 'page.html'), await page.content());
      report.hover = await collectHoverStates(page);
    } else {
      report[`w${width}`] = { typography: data.typography.slice(0, 20), outline: data.outline, maxWidths: data.maxWidths, gridTemplates: data.gridTemplates, padding: data.padding.slice(0, 20) };
    }
    await context.close();
    console.log(`captured ${width}px`);
  }

  await browser.close();
  await fs.writeFile(path.join(outDir, 'design-report.json'), JSON.stringify(report, null, 2));
  await fs.writeFile(path.join(outDir, 'design-report.md'), toMarkdown(report));
  console.log(`Wrote ${path.relative(process.cwd(), outDir)}/design-report.md and ${assets.length} assets`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
