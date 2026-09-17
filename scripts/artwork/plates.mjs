/**
 * Plate archetypes for generated placeholder artwork.
 *
 * Every plate is an HTML document rendered by headless Chromium at an exact
 * pixel size. Sizing is expressed in `rem`, and the document sets
 * `html { font-size: 1vw }`, so 1rem === 1% of the plate width and every plate
 * is resolution independent — the same source renders a 2400px hero and a
 * 900px thumbnail identically.
 *
 * Display type is fitted by measuring in the page (see FIT_SCRIPT) rather than
 * by guessing a font-size from string length, so a long Czech project title and
 * a short one both fill their frame without overflowing it.
 *
 * These stand in for real portfolio work until the designer drops his own files
 * over them. They are drawn in the idiom of the work they represent (tournament
 * key art, matchday posters, broadcast overlays, identity sheets, apparel
 * graphics) so composition, cropping and hierarchy can be judged for real
 * rather than against grey boxes.
 */

/* ------------------------------------------------------------------ utils */

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

/** Fine film grain. feTurbulence is cheap and renders identically every run. */
const grain = (opacity = 0.22) => `
  <svg class="grain" aria-hidden="true" style="opacity:${opacity}">
    <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/></filter>
    <rect width="100%" height="100%" filter="url(#g)"/>
  </svg>`

/** Print registration / crop marks. */
const marks = () => `
  <div class="marks" aria-hidden="true">
    <span class="mk tl"></span><span class="mk tr"></span>
    <span class="mk bl"></span><span class="mk br"></span>
  </div>`

/** Halftone dot field — the print texture that runs through sports graphics. */
const halftone = (cls = '') => `<div class="halftone ${cls}" aria-hidden="true"></div>`

/** Solid extrusion behind a letterform, the cheap honest way to fake a render. */
function extrude(colour, depth = 34, stepRem = 0.42) {
  const steps = []
  for (let i = 1; i <= depth; i += 1) {
    const d = (i * stepRem).toFixed(2)
    steps.push(`${d}rem ${d}rem 0 ${colour}`)
  }
  return steps.join(',')
}

/* ----------------------------------------------------------------- plates */

/**
 * Tournament key art: one enormous stacked wordmark cut in two tones by the
 * monolith behind it, edition metadata locked to the corners.
 */
function keyart({ p, r, t }) {
  const words = t.title.toUpperCase().split(' ').slice(0, 3)
  const skew = r.range(-2.5, 2.5).toFixed(2)
  const bandW = r.int(26, 34)
  return {
    css: `
      .stage{position:absolute;inset:0;background:
        radial-gradient(120% 90% at ${r.int(20, 80)}% ${r.int(5, 40)}%, ${p.shade} 0%, ${p.bg} 62%);}
      .band{position:absolute;left:50%;top:-6%;height:112%;width:${bandW}rem;z-index:1;
        transform:translateX(-50%) rotate(${skew}deg);
        background:linear-gradient(174deg, ${p.accent} 0%, ${p.accent} 54%, ${p.shade} 54.2%, ${p.shade} 100%);
        clip-path:polygon(0 0, 100% 0, 100% 94%, 50% 100%, 0 94%);}
      .band::after{content:'';position:absolute;inset:0;
        background:repeating-linear-gradient(90deg, transparent 0 1.8rem, ${p.bg}1f 1.8rem 1.95rem);}
      .wm{position:absolute;left:5rem;right:5rem;top:50%;transform:translateY(-50%);
        display:flex;flex-direction:column;z-index:4;}
      .wm span{display:block;font-weight:800;font-stretch:118%;line-height:.8;
        letter-spacing:-.045em;white-space:nowrap;font-size:20rem;color:${p.ink};
        -webkit-text-stroke:.22rem ${p.bg};paint-order:stroke fill;}
      .edition{position:absolute;left:5rem;bottom:5rem;z-index:6;}
      .locale{position:absolute;right:5rem;bottom:5rem;text-align:right;z-index:6;}
      .topbar{position:absolute;left:5rem;right:5rem;top:5rem;display:flex;
        justify-content:space-between;align-items:baseline;z-index:6;}
      .rule{position:absolute;left:5rem;right:5rem;top:9.4rem;height:.14rem;background:${p.ink};opacity:.4;z-index:6;}`,
    body: `
      <div class="stage"></div>
      <div class="band"></div>
      ${halftone()}
      <div class="wm" data-fitgroup>${words.map((w) => `<span data-fit="line">${esc(w)}</span>`).join('')}</div>
      <div class="topbar"><b class="meta">${esc(t.client)}</b><b class="meta">${esc(t.kicker)}</b></div>
      <div class="rule"></div>
      <div class="edition meta">${esc(t.year)}</div>
      <div class="locale meta">${esc(t.tag)}</div>
      ${marks()}${grain(0.2)}`,
  }
}

/**
 * Matchday poster: a single clean diagonal split into two contested fields,
 * opposing tags, fixture metadata set like a broadcast slate.
 */
function matchday({ p, r, t }) {
  const top = r.int(52, 60)
  const bot = top - r.int(8, 14)
  const a = t.tag.slice(0, 3).toUpperCase()
  const b = (t.tag2 || t.client).replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'OPP'
  const seamW = 0.45
  return {
    css: `
      .stage{position:absolute;inset:0;background:${p.bg};}
      .fieldA{position:absolute;inset:0;background:linear-gradient(196deg,${p.accent} 8%,${p.shade} 118%);
        clip-path:polygon(0 0, ${top}% 0, ${bot}% 100%, 0 100%);}
      .fieldB{position:absolute;inset:0;
        background:repeating-linear-gradient(-72deg, ${p.muted} 0 2.6rem, ${p.shade} 2.6rem 5.2rem);
        clip-path:polygon(${top}% 0, 100% 0, 100% 100%, ${bot}% 100%);}
      .seam{position:absolute;inset:0;background:${p.ink};
        clip-path:polygon(${top}% 0, ${top + seamW}% 0, ${bot + seamW}% 100%, ${bot}% 100%);opacity:.9;}
      .vs{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);z-index:5;
        font-weight:800;font-stretch:118%;font-size:22rem;line-height:.8;letter-spacing:-.06em;
        color:${p.ink};-webkit-text-stroke:.5rem ${p.bg};paint-order:stroke fill;}
      .tagA{position:absolute;left:5rem;top:20%;width:24rem;z-index:4;}
      .tagB{position:absolute;right:5rem;bottom:18%;width:24rem;text-align:right;z-index:4;}
      .tagA b,.tagB b{display:block;font-weight:800;font-stretch:72%;line-height:.82;
        letter-spacing:-.02em;white-space:nowrap;font-size:16rem;color:${p.ink};
        -webkit-text-stroke:.2rem ${p.bg};paint-order:stroke fill;}
      .slate{position:absolute;left:5rem;right:5rem;bottom:5rem;display:flex;gap:3rem;z-index:6;
        justify-content:space-between;border-top:.14rem solid ${p.ink};padding-top:1.6rem;}
      .head{position:absolute;left:5rem;right:5rem;top:5rem;display:flex;justify-content:space-between;z-index:6;}`,
    body: `
      <div class="stage"></div>
      <div class="fieldA"></div><div class="fieldB"></div>
      ${halftone('soft')}
      <div class="seam"></div>
      <div class="tagA"><b data-fit="line">${esc(a)}</b></div>
      <div class="vs">VS</div>
      <div class="tagB"><b data-fit="line">${esc(b)}</b></div>
      <div class="head"><b class="meta">${esc(t.client)}</b><b class="meta">${esc(t.kicker)}</b></div>
      <div class="slate">
        <b class="meta">${esc(t.title.toUpperCase())}</b>
        <b class="meta">${esc(t.tag)}</b>
        <b class="meta">${esc(t.year)}</b>
      </div>
      ${marks()}${grain(0.24)}`,
  }
}

/**
 * Thumbnail idiom: brutal two-line type, heavy outline, chevrons pushing the
 * eye across the frame. Built for 16:9 and for being legible at 320px wide.
 */
function thumbnail({ p, r, t }) {
  const words = t.title.toUpperCase().split(' ')
  const cut = Math.ceil(words.length / 2)
  const top = words.slice(0, cut).join(' ')
  const bot = words.slice(cut).join(' ') || t.tag.toUpperCase()
  return {
    css: `
      .stage{position:absolute;inset:0;background:
        radial-gradient(85% 120% at 22% 50%, ${p.shade} 0%, ${p.bg} 70%);}
      .burst{position:absolute;left:-12%;top:50%;width:70rem;height:70rem;transform:translateY(-50%);
        background:conic-gradient(from 0deg, ${p.accent}00 0 6deg, ${p.accent}55 6deg 12deg,
          ${p.accent}00 12deg 18deg);border-radius:50%;filter:blur(.3rem);opacity:.5;}
      .slab{position:absolute;right:0;top:0;bottom:0;width:36%;background:${p.accent};
        clip-path:polygon(24% 0, 100% 0, 100% 100%, 0 100%);}
      .type{position:absolute;left:5rem;width:52rem;top:50%;transform:translateY(-50%);z-index:3;}
      .type b{display:block;font-weight:800;font-stretch:112%;line-height:.84;letter-spacing:-.045em;
        white-space:nowrap;font-size:14rem;}
      .l1{color:${p.ink};}
      .l2{color:transparent;-webkit-text-stroke:.34rem ${p.accent};}
      .chev{position:absolute;right:5rem;bottom:5rem;display:flex;gap:.7rem;z-index:4;}
      .chev i{display:block;width:2.1rem;height:4.4rem;background:${p.bg};
        clip-path:polygon(0 0, 55% 50%, 0 100%, 45% 100%, 100% 50%, 45% 0);}
      .badge{position:absolute;left:5rem;top:5rem;z-index:4;border:.14rem solid ${p.ink};
        padding:.7rem 1.3rem;}`,
    body: `
      <div class="stage"></div><div class="burst"></div><div class="slab"></div>
      ${halftone('soft')}
      <div class="badge meta">${esc(t.client)}</div>
      <div class="type"><b class="l1" data-fit="line">${esc(top)}</b><b class="l2" data-fit="line">${esc(bot)}</b></div>
      <div class="chev"><i></i><i></i><i></i></div>
      ${grain(0.18)}`,
  }
}

/**
 * Broadcast overlay sheet: scoreboard bug, lower third and timer laid over a
 * defocused stage, the way an overlay package is presented for sign-off.
 */
function broadcast({ p, r, t }) {
  const s1 = r.int(0, 2)
  const s2 = r.int(0, 2)
  return {
    css: `
      .stage{position:absolute;inset:0;background:linear-gradient(${r.int(150, 210)}deg,${p.muted},${p.bg});}
      .lights{position:absolute;inset:0;background:
        radial-gradient(40% 55% at 18% 12%, ${p.accent}4d, transparent 70%),
        radial-gradient(45% 60% at 84% 82%, ${p.ink}1a, transparent 72%);filter:blur(2rem);}
      .crowd{position:absolute;left:0;right:0;bottom:0;height:46%;
        background:repeating-linear-gradient(94deg, ${p.shade} 0 .5rem, transparent .5rem 1.5rem),
        repeating-linear-gradient(0deg, ${p.bg}00 0 1rem, ${p.bg}88 1rem 2rem);opacity:.45;filter:blur(.16rem);}
      .bug{position:absolute;left:5rem;top:5rem;display:flex;align-items:stretch;
        border:.14rem solid ${p.ink}33;background:${p.bg}d9;}
      .bug .tm{display:flex;align-items:center;gap:1.1rem;padding:1.1rem 1.6rem;}
      .bug .sq{width:1.7rem;height:1.7rem;background:${p.accent};}
      .bug .sq.b{background:${p.ink};}
      .bug .sc{font-weight:800;font-size:2.6rem;line-height:1;font-stretch:88%;color:${p.ink};
        font-feature-settings:'tnum' 1;}
      .bug .mid{background:${p.accent};color:${p.bg};display:flex;align-items:center;
        padding:0 1.4rem;font-weight:700;}
      .bug .mid.meta{opacity:1;color:${p.bg};}
      .lower{position:absolute;left:5rem;bottom:5rem;max-width:64rem;}
      .lower .bar{height:.5rem;background:${p.accent};width:100%;}
      .lower .nm{background:${p.bg}f0;border-left:.5rem solid ${p.accent};padding:1.6rem 2.2rem;
        display:inline-block;}
      .lower .nm b{display:block;font-weight:800;font-size:5rem;line-height:.92;font-stretch:104%;
        letter-spacing:-.03em;color:${p.ink};white-space:nowrap;}
      .lower .nm .meta{margin-top:.7rem;display:block;}
      .timer{position:absolute;right:5rem;top:5rem;text-align:right;border-right:.4rem solid ${p.accent};
        padding-right:1.4rem;}
      .timer b{display:block;font-weight:700;font-size:4.2rem;line-height:1;color:${p.ink};
        font-feature-settings:'tnum' 1;}`,
    body: `
      <div class="stage"></div><div class="lights"></div><div class="crowd"></div>
      <div class="bug">
        <div class="tm"><span class="sq"></span><b class="meta">${esc(t.tag.slice(0, 3).toUpperCase())}</b><span class="sc">${s1}</span></div>
        <div class="mid meta">MAP ${r.int(1, 3)}</div>
        <div class="tm"><span class="sc">${s2}</span><b class="meta">${esc((t.tag2 || 'OPP').slice(0, 3).toUpperCase())}</b><span class="sq b"></span></div>
      </div>
      <div class="timer"><b>${r.int(10, 59)}:${String(r.int(10, 59)).padStart(2, '0')}</b><span class="meta">ROUND ${r.int(4, 24)}</span></div>
      <div class="lower">
        <div class="nm"><b>${esc(t.title.toUpperCase())}</b><span class="meta">${esc(t.client)} — ${esc(t.kicker)}</span></div>
        <div class="bar"></div>
      </div>
      ${grain(0.16)}`,
  }
}

/**
 * Identity sheet: mark on its construction grid, clear-space diagram, type
 * specimen and colour chips — an identity presented, not just shown.
 */
function identity({ p, r, t }) {
  const init = t.title.replace(/[^A-Za-zÁ-Žá-ž]/g, '').slice(0, 1).toUpperCase() || 'S'
  return {
    css: `
      .stage{position:absolute;inset:0;background:${p.bg};}
      .grid{position:absolute;left:8rem;top:13rem;width:37rem;height:37rem;
        background:
          repeating-linear-gradient(0deg, ${p.ink}1f 0 .1rem, transparent .1rem 4.625rem),
          repeating-linear-gradient(90deg, ${p.ink}1f 0 .1rem, transparent .1rem 4.625rem);
        border:.14rem solid ${p.ink}40;}
      .grid::before{content:'';position:absolute;left:50%;top:0;bottom:0;width:.14rem;background:${p.accent};opacity:.6;}
      .grid::after{content:'';position:absolute;top:50%;left:0;right:0;height:.14rem;background:${p.accent};opacity:.6;}
      .mark{position:absolute;left:8rem;top:13rem;width:37rem;height:37rem;display:grid;place-items:center;}
      .mark b{font-weight:800;font-stretch:118%;font-size:24rem;line-height:.74;color:${p.ink};
        letter-spacing:-.06em;position:relative;z-index:2;}
      .mark .ring{position:absolute;width:27rem;height:27rem;border:.5rem solid ${p.accent};border-radius:50%;}
      .ratio{position:absolute;left:8rem;top:51.6rem;width:37rem;display:flex;justify-content:space-between;}
      .spec{position:absolute;right:8rem;top:13rem;width:36rem;}
      .spec .big{font-weight:800;font-stretch:118%;font-size:11rem;line-height:.84;color:${p.ink};
        letter-spacing:-.05em;}
      .spec .mid{font-weight:500;font-size:3.4rem;line-height:1.1;color:${p.ink};opacity:.82;margin-top:1.8rem;
        letter-spacing:-.01em;}
      .spec .sm{font-weight:400;font-size:1.8rem;line-height:1.4;color:${p.ink};opacity:.55;margin-top:1.8rem;}
      .chips{position:absolute;right:8rem;bottom:12rem;width:36rem;display:grid;
        grid-template-columns:repeat(4,1fr);gap:.9rem;}
      .chips i{display:block;aspect-ratio:1;}
      .head{position:absolute;left:8rem;right:8rem;top:5rem;display:flex;justify-content:space-between;
        border-bottom:.14rem solid ${p.ink}40;padding-bottom:1.4rem;}
      .foot{position:absolute;left:8rem;right:8rem;bottom:5rem;display:flex;justify-content:space-between;}`,
    body: `
      <div class="stage"></div>
      <div class="head"><b class="meta">${esc(t.client)} — IDENTITY</b><b class="meta">${esc(t.year)}</b></div>
      <div class="grid"></div>
      <div class="mark"><span class="ring"></span><b>${esc(init)}</b></div>
      <div class="ratio"><b class="meta">CONSTRUCTION 8×8</b><b class="meta">CLEAR SPACE 1×</b></div>
      <div class="spec">
        <div class="big">Aa</div>
        <div class="mid">ÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ</div>
        <div class="sm">0123456789 — Archivo Variable, weight 100 → 900, width 62 → 125.
        Set tight for display, tracked out for labels.</div>
      </div>
      <div class="chips">
        <i style="background:${p.ink}"></i><i style="background:${p.accent}"></i>
        <i style="background:${p.shade}"></i><i style="background:${p.muted};border:.14rem solid ${p.ink}33"></i>
      </div>
      <div class="foot"><b class="meta">${esc(t.kicker)}</b><b class="meta">${esc(t.tag)}</b></div>
      ${grain(0.14)}`,
  }
}

/** Apparel: jersey panel flats with a graphic system applied across them. */
function apparel({ p, r, t }) {
  const num = r.int(1, 99)
  const stripe = r.pick(['sash', 'hoop', 'chevron'])
  const panel = {
    sash: `linear-gradient(118deg, transparent 0 34%, ${p.accent} 34% 48%, transparent 48% 100%)`,
    hoop: `repeating-linear-gradient(0deg, transparent 0 7rem, ${p.accent} 7rem 9.4rem)`,
    chevron: `repeating-linear-gradient(-58deg, ${p.accent}00 0 3rem, ${p.accent}cc 3rem 4.2rem)`,
  }[stripe]
  return {
    css: `
      .stage{position:absolute;inset:0;background:${p.bg};}
      .rack{position:absolute;inset:11rem 8rem 12rem;display:grid;grid-template-columns:1fr 1fr;gap:5rem;}
      .jsy{position:relative;background:${p.muted};overflow:hidden;
        clip-path:polygon(22% 0, 36% 5%, 64% 5%, 78% 0, 100% 14%, 88% 30%, 88% 100%, 12% 100%, 12% 30%, 0 14%);}
      .jsy .art{position:absolute;inset:0;background:${panel};opacity:.92;}
      .jsy .collar{position:absolute;left:37%;right:37%;top:4.4%;height:2.2rem;background:${p.ink};opacity:.3;
        border-radius:0 0 1rem 1rem;}
      .jsy .crest{position:absolute;left:50%;top:22%;width:6.4rem;height:7.4rem;
        transform:translateX(-50%);background:${p.ink};
        clip-path:polygon(0 0,100% 0,100% 62%,50% 100%,0 62%);opacity:.9;}
      .jsy .sponsor{position:absolute;left:26%;right:26%;top:46%;height:2.4rem;background:${p.ink};opacity:.28;}
      .jsy .sleeve{position:absolute;left:13%;right:13%;top:62%;height:.4rem;background:${p.ink};opacity:.2;}
      .jsy .nm{position:absolute;left:12%;right:12%;top:26%;text-align:center;font-weight:700;
        font-size:2.6rem;letter-spacing:.2em;color:${p.ink};opacity:.85;white-space:nowrap;}
      .jsy .numwrap{position:absolute;left:12%;right:12%;top:33%;height:34%;display:grid;place-items:center;}
      .jsy .num{font-weight:800;font-stretch:${r.int(72, 90)}%;font-size:24rem;line-height:.8;
        color:${p.ink};letter-spacing:-.04em;}
      .head{position:absolute;left:8rem;right:8rem;top:5rem;display:flex;justify-content:space-between;
        border-bottom:.14rem solid ${p.ink}40;padding-bottom:1.4rem;}
      .foot{position:absolute;left:8rem;right:8rem;bottom:5rem;display:flex;gap:3rem;}`,
    body: `
      <div class="stage"></div>
      <div class="head"><b class="meta">${esc(t.client)} — APPAREL</b><b class="meta">${esc(t.year)}</b></div>
      <div class="rack">
        <div class="jsy"><div class="art"></div><div class="collar"></div><div class="crest"></div>
          <div class="sponsor"></div><div class="sleeve"></div></div>
        <div class="jsy"><div class="art"></div><div class="collar"></div>
          <div class="nm">${esc(t.tag.toUpperCase().slice(0, 10))}</div>
          <div class="numwrap"><div class="num">${num}</div></div></div>
      </div>
      <div class="foot"><b class="meta">FRONT</b><b class="meta">BACK</b><b class="meta">${esc(stripe.toUpperCase())} SYSTEM</b></div>
      ${grain(0.16)}`,
  }
}

/** Visual-system sheet: a motif grid, the way a system is handed over. */
function system({ p, r, t }) {
  const cells = 12
  const motif = (i) => {
    const k = (i + r.int(0, 5)) % 6
    const base = `position:absolute;inset:0;`
    return [
      `<i style="${base}background:repeating-linear-gradient(${45 + k * 15}deg, ${p.accent} 0 .8rem, transparent .8rem 2.4rem)"></i>`,
      `<i style="${base}background:${p.accent};clip-path:polygon(0 0,100% 0,100% 62%,50% 100%,0 62%)"></i>`,
      `<i style="${base}border:.6rem solid ${p.accent};border-radius:50%"></i>`,
      `<i style="${base}background:radial-gradient(circle at 50% 50%, ${p.accent} 0 28%, transparent 28%)"></i>`,
      `<i style="${base}background:conic-gradient(${p.accent} 0 25%, transparent 0 50%, ${p.accent} 0 75%, transparent 0)"></i>`,
      `<i style="${base}background:${p.shade};clip-path:polygon(0 18%,100% 0,100% 82%,0 100%)"></i>`,
    ][k]
  }
  return {
    css: `
      .stage{position:absolute;inset:0;background:${p.bg};}
      .sheet{position:absolute;inset:11rem 8rem 11rem;display:grid;
        grid-template-columns:repeat(4,1fr);grid-auto-rows:1fr;gap:1.2rem;}
      .cell{position:relative;background:${p.muted};overflow:hidden;}
      .cell b{position:absolute;left:.9rem;bottom:.6rem;z-index:2;font-size:1.3rem;font-weight:600;
        letter-spacing:.16em;color:${p.ink};opacity:.5;}
      .head{position:absolute;left:8rem;right:8rem;top:5rem;display:flex;justify-content:space-between;
        border-bottom:.14rem solid ${p.ink}40;padding-bottom:1.4rem;}
      .foot{position:absolute;left:8rem;right:8rem;bottom:5rem;display:flex;justify-content:space-between;}`,
    body: `
      <div class="stage"></div>
      <div class="head"><b class="meta">${esc(t.client)} — VISUAL SYSTEM</b><b class="meta">${esc(t.year)}</b></div>
      <div class="sheet">
        ${Array.from({ length: cells }, (_, i) => `<div class="cell">${motif(i)}<b>${String(i + 1).padStart(2, '0')}</b></div>`).join('')}
      </div>
      <div class="foot"><b class="meta">${esc(t.kicker)}</b><b class="meta">${cells} MODULES</b></div>
      ${grain(0.14)}`,
  }
}

/** 3D / Blender idiom: an extruded letterform under studio lighting. */
function dimensional({ p, r, t }) {
  const glyph = (t.tag || 'SIN').slice(0, 3).toUpperCase()
  return {
    css: `
      .stage{position:absolute;inset:0;background:
        linear-gradient(180deg, ${p.muted} 0%, ${p.bg} 55%, ${p.shade} 100%);}
      .horizon{position:absolute;left:0;right:0;top:62%;height:.14rem;background:${p.ink};opacity:.12;}
      .floor{position:absolute;left:0;right:0;top:62%;bottom:0;
        background:linear-gradient(180deg, ${p.bg}00, ${p.bg}cc),
          repeating-linear-gradient(90deg, ${p.ink}14 0 .12rem, transparent .12rem 5rem);}
      .key{position:absolute;left:52%;top:-16%;width:76rem;height:76rem;transform:translateX(-50%);
        background:radial-gradient(circle, ${p.accent}4d 0%, transparent 62%);filter:blur(3rem);}
      .solid,.rim{position:absolute;left:46%;top:44%;width:62rem;
        transform:translate(-50%,-50%);text-align:center;}
      .solid{z-index:3;} .rim{z-index:4;pointer-events:none;}
      .solid b,.rim b{display:block;font-weight:800;font-stretch:112%;font-size:30rem;
        line-height:.78;letter-spacing:-.055em;white-space:nowrap;}
      .solid b{color:${p.accent};text-shadow:${extrude(p.accent, 26, 0.5)};}
      .rim b{color:transparent;
        background:linear-gradient(162deg, ${p.ink} 0%, ${p.ink} 28%, ${p.accent} 78%, ${p.shade} 100%);
        -webkit-background-clip:text;background-clip:text;}
      .shadow{position:absolute;left:44%;top:70%;width:62rem;height:11rem;transform:translateX(-50%);
        background:radial-gradient(ellipse, ${p.bg} 0%, transparent 70%);filter:blur(2rem);opacity:.9;z-index:2;}
      .head{position:absolute;left:5rem;right:5rem;top:5rem;display:flex;justify-content:space-between;z-index:6;}
      .foot{position:absolute;left:5rem;right:5rem;bottom:5rem;display:flex;justify-content:space-between;z-index:6;}`,
    body: `
      <div class="stage"></div><div class="key"></div>
      <div class="horizon"></div><div class="floor"></div>
      <div class="shadow"></div>
      <div class="solid"><b data-fit="line">${esc(glyph)}</b></div>
      <div class="rim"><b data-fit="line">${esc(glyph)}</b></div>
      <div class="head"><b class="meta">${esc(t.client)}</b><b class="meta">BLENDER / CYCLES</b></div>
      <div class="foot"><b class="meta">${esc(t.title.toUpperCase())}</b><b class="meta">${esc(t.year)}</b></div>
      ${grain(0.2)}`,
  }
}

/** Social set: three stacked story panels with a shared type hierarchy. */
function social({ p, r, t }) {
  const cards = [
    { label: 'ANNOUNCE', lines: [t.tag.toUpperCase()] },
    { label: 'MATCHDAY', lines: ['GAME', 'DAY'] },
    { label: 'RESULT', lines: ['GG'] },
  ]
  return {
    css: `
      .stage{position:absolute;inset:0;background:${p.bg};}
      .set{position:absolute;inset:10rem 6rem 10rem;display:grid;grid-template-columns:repeat(3,1fr);gap:2rem;}
      .card{position:relative;overflow:hidden;background:${p.muted};display:flex;flex-direction:column;
        justify-content:flex-end;padding:2.2rem;}
      .card:nth-child(1){background:linear-gradient(200deg,${p.accent},${p.muted} 72%);}
      .card:nth-child(2)::before{content:'';position:absolute;inset:0;
        background:repeating-linear-gradient(-60deg, ${p.accent}00 0 2rem, ${p.accent}45 2rem 2.8rem);}
      .card:nth-child(3){background:${p.shade};}
      .card:nth-child(3)::before{content:'';position:absolute;left:-28%;top:-18%;width:86%;height:86%;
        border:.7rem solid ${p.accent};border-radius:50%;}
      .card .hd{position:relative;z-index:2;}
      .card .hd b{display:block;font-weight:800;font-stretch:108%;line-height:.86;letter-spacing:-.04em;
        color:${p.ink};white-space:nowrap;font-size:7rem;}
      .card .meta{position:relative;z-index:2;margin-bottom:.9rem;}
      .tagline{position:absolute;left:6rem;top:5rem;}
      .foot{position:absolute;left:6rem;right:6rem;bottom:4rem;display:flex;justify-content:space-between;}`,
    body: `
      <div class="stage"></div>
      <div class="tagline meta">${esc(t.client)} — SOCIAL SYSTEM</div>
      <div class="set">
        ${cards
          .map(
            (c, i) => `<div class="card">
              <span class="meta">${String(i + 1).padStart(2, '0')} / ${esc(c.label)}</span>
              <div class="hd">${c.lines.map((l) => `<b data-fit="line">${esc(l)}</b>`).join('')}</div>
            </div>`,
          )
          .join('')}
      </div>
      <div class="foot"><b class="meta">1080 × 1350</b><b class="meta">${esc(t.year)}</b></div>
      ${grain(0.14)}`,
  }
}

/** Editorial spread: process documentation, the way a case study shows work. */
function spread({ p, r, t }) {
  const n = String(r.int(1, 9)).padStart(2, '0')
  return {
    css: `
      .stage{position:absolute;inset:0;background:${p.bg};}
      .gutter{position:absolute;left:50%;top:0;bottom:0;width:.14rem;background:${p.ink};opacity:.14;}
      .left{position:absolute;left:7rem;top:13rem;bottom:9rem;width:34rem;display:flex;
        flex-direction:column;justify-content:space-between;}
      .num{font-weight:800;font-stretch:66%;font-size:30rem;line-height:.72;color:${p.ink};
        letter-spacing:-.06em;opacity:.22;}
      .cap{font-size:1.8rem;line-height:1.5;color:${p.ink};opacity:.62;max-width:25rem;}
      .right{position:absolute;right:7rem;top:13rem;bottom:9rem;width:36rem;display:grid;
        grid-template-rows:1.25fr 1fr;gap:1.4rem;}
      .plate1{position:relative;background:${p.muted};overflow:hidden;
        background-image:repeating-linear-gradient(0deg, ${p.ink}12 0 .1rem, transparent .1rem 2.6rem),
          repeating-linear-gradient(90deg, ${p.ink}12 0 .1rem, transparent .1rem 2.6rem);}
      .plate1 .sk{position:absolute;inset:16% 14%;border:.3rem solid ${p.accent};}
      .plate1 .sk::before{content:'';position:absolute;left:0;top:0;right:0;height:26%;
        background:${p.accent};opacity:.75;}
      .plate1 .sk::after{content:'';position:absolute;left:8%;bottom:10%;width:46%;height:10%;
        background:${p.ink};opacity:.35;}
      .plate1 .dim{position:absolute;left:14%;right:14%;bottom:7%;height:.12rem;background:${p.ink};opacity:.4;}
      .strip{display:grid;grid-template-columns:repeat(3,1fr);gap:1.4rem;}
      .strip i{position:relative;background:${p.muted};overflow:hidden;}
      .strip i::after{content:'';position:absolute;inset:22%;border:.3rem solid ${p.ink};opacity:.28;}
      .strip i:nth-child(2)::after{background:${p.accent};border-color:${p.accent};opacity:.85;}
      .head{position:absolute;left:7rem;right:7rem;top:5rem;display:flex;justify-content:space-between;
        border-bottom:.14rem solid ${p.ink}33;padding-bottom:1.3rem;}
      .foot{position:absolute;left:7rem;right:7rem;bottom:4rem;display:flex;justify-content:space-between;}`,
    body: `
      <div class="stage"></div><div class="gutter"></div>
      <div class="head"><b class="meta">${esc(t.client)}</b><b class="meta">PROCESS</b></div>
      <div class="left">
        <div class="num">${n}</div>
        <div class="cap">${esc(t.caption || 'Development sheet. Replace with real process material — sketches, rejected routes, build screenshots.')}</div>
      </div>
      <div class="right">
        <div class="plate1"><span class="sk"></span><span class="dim"></span></div>
        <div class="strip"><i></i><i></i><i></i></div>
      </div>
      <div class="foot"><b class="meta">${esc(t.title.toUpperCase())}</b><b class="meta">${esc(t.year)}</b></div>
      ${grain(0.14)}`,
  }
}

/** Portrait stand-in — a graphic mark, never a fake photograph of a person. */
function portrait({ p, r, t }) {
  return {
    css: `
      .stage{position:absolute;inset:0;background:
        radial-gradient(90% 70% at 50% 18%, ${p.shade}, ${p.bg} 72%);}
      .col{position:absolute;inset:0;
        background:repeating-linear-gradient(90deg, ${p.ink}0d 0 .14rem, transparent .14rem 6rem);}
      .form{position:absolute;left:50%;bottom:0;width:62rem;height:80%;transform:translateX(-50%);
        background:linear-gradient(174deg, ${p.accent} 0%, ${p.muted} 68%);
        clip-path:polygon(50% 0, 78% 11%, 86% 34%, 100% 100%, 0 100%, 14% 34%, 22% 11%);opacity:.92;}
      .form::after{content:'';position:absolute;inset:0;
        background:repeating-linear-gradient(0deg, ${p.bg}00 0 1.8rem, ${p.bg}2e 1.8rem 2rem);}
      .ini{position:absolute;left:50%;top:31%;transform:translate(-50%,-50%);font-weight:800;
        font-stretch:122%;font-size:22rem;line-height:.8;color:${p.ink};letter-spacing:-.05em;z-index:3;
        -webkit-text-stroke:.3rem ${p.bg};paint-order:stroke fill;}
      .foot{position:absolute;left:4rem;right:4rem;bottom:4rem;display:flex;justify-content:space-between;z-index:4;}`,
    body: `
      <div class="stage"></div><div class="col"></div>
      ${halftone('soft')}
      <div class="form"></div>
      <div class="ini">VR</div>
      <div class="foot"><b class="meta">${esc(t.client)}</b><b class="meta">${esc(t.year)}</b></div>
      ${grain(0.2)}`,
  }
}

export const PLATES = {
  keyart,
  matchday,
  thumbnail,
  broadcast,
  identity,
  apparel,
  system,
  dimensional,
  social,
  spread,
  portrait,
}

export const plateNames = Object.keys(PLATES)

/* ------------------------------------------------------------- document */

/**
 * Fits every [data-fit="line"] element to the width of its containing block by
 * binary search, after webfonts have loaded. Chromium runs this before the
 * screenshot is taken, so display type always fills its frame exactly and never
 * overflows — regardless of how long the project title happens to be.
 */
const FIT_SCRIPT = `
(function(){
  function fitLine(el){
    var box = el.parentElement;
    var avail = box.clientWidth -
      (parseFloat(getComputedStyle(box).paddingLeft) + parseFloat(getComputedStyle(box).paddingRight));
    if (!avail || !el.textContent.trim()) return;
    var lo = 4, hi = 1600;
    for (var i = 0; i < 26; i++) {
      var mid = (lo + hi) / 2;
      el.style.fontSize = mid + 'px';
      if (el.scrollWidth <= avail) lo = mid; else hi = mid;
    }
    el.style.fontSize = lo.toFixed(2) + 'px';
  }
  function run(){
    var nodes = document.querySelectorAll('[data-fit="line"]');
    for (var i = 0; i < nodes.length; i++) fitLine(nodes[i]);
    // Sibling display lines share the smallest size so a stack stays optically even.
    document.querySelectorAll('[data-fitgroup]').forEach(function(g){
      var kids = g.querySelectorAll('[data-fit="line"]');
      var min = Infinity;
      kids.forEach(function(k){ min = Math.min(min, parseFloat(k.style.fontSize)); });
      if (isFinite(min)) kids.forEach(function(k){ k.style.fontSize = min + 'px'; });
    });
    document.documentElement.setAttribute('data-fitted', '1');
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(run); else window.addEventListener('load', run);
})();`

const FONT_SANS = 'file://' + process.cwd() + '/src/fonts/Archivo-subset.woff2'
const FONT_MONO = 'file://' + process.cwd() + '/src/fonts/IBMPlexMono-Regular-subset.woff2'

export function document_({ plate, p, r, t, width, height }) {
  const fn = PLATES[plate]
  if (!fn) throw new Error(`Unknown plate "${plate}". Known: ${plateNames.join(', ')}`)
  const { css, body } = fn({ p, r, t })
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<style>
  @font-face{font-family:'AR';src:url('${FONT_SANS}') format('woff2');
    font-weight:100 900;font-stretch:62% 125%;font-display:block;}
  @font-face{font-family:'MO';src:url('${FONT_MONO}') format('woff2');
    font-weight:400;font-display:block;}
  *{margin:0;padding:0;box-sizing:border-box;}
  html{font-size:1vw;}
  body{width:${width}px;height:${height}px;overflow:hidden;font-family:'AR',sans-serif;
    background:${p.bg};color:${p.ink};-webkit-font-smoothing:antialiased;}
  .plate{position:relative;width:100%;height:100%;overflow:hidden;}
  .meta{font-family:'MO',monospace;font-size:1.3rem;font-weight:400;letter-spacing:.14em;
    text-transform:uppercase;color:${p.ink};opacity:.72;}
  .grain{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;
    mix-blend-mode:overlay;z-index:9;}
  .halftone{position:absolute;inset:0;pointer-events:none;z-index:2;
    background-image:radial-gradient(${p.ink}33 22%, transparent 23%);
    background-size:.9rem .9rem;
    -webkit-mask-image:linear-gradient(${r.int(120, 240)}deg, #000 0%, transparent 62%);
    mask-image:linear-gradient(${r.int(120, 240)}deg, #000 0%, transparent 62%);opacity:.5;}
  .halftone.soft{opacity:.28;background-size:1.4rem 1.4rem;}
  .marks{position:absolute;inset:0;pointer-events:none;z-index:8;}
  .mk{position:absolute;width:2.2rem;height:2.2rem;opacity:.45;}
  .mk::before,.mk::after{content:'';position:absolute;background:${p.ink};}
  .mk::before{left:0;top:50%;width:100%;height:.1rem;}
  .mk::after{top:0;left:50%;height:100%;width:.1rem;}
  .mk.tl{left:2rem;top:2rem;} .mk.tr{right:2rem;top:2rem;}
  .mk.bl{left:2rem;bottom:2rem;} .mk.br{right:2rem;bottom:2rem;}
${css}
</style></head><body><div class="plate">${body}</div>
<script>${FIT_SCRIPT}</script></body></html>`
}
