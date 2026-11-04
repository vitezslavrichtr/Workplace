// Turns CMS documents into the data the website reads. Used by the site build
// (scripts/build.mjs) and by the admin's Preview tab, so both show exactly the same thing.
//
// Output (injected into the page as #site-content):
//   categories: [{ id, title, badge, subs: [{ id, title, icon }] }]   in filter-bar order
//   projects:   [{ id, slug, title, kind, date, year, desc, cats, subs, chips, media, latest, archive, cs }]
//   archive:    [{ id, title, year, media }  |  { ref: projectId }]
// Media file records: images { i, w, h, x, c?, g? }, videos { v, x, w, h, p?, g? }
// (g: 0 = viewer only, not a grid card; c: 1 = "Crisp", served with gentle compression).

// Sanity asset ids carry everything the site needs: image-<hash>-<w>x<h>-<ext>, file-<hash>-<ext>.
export function parseImageRef(ref) {
  const m = /^image-([a-f0-9]+)-(\d+)x(\d+)-([a-z0-9]+)$/.exec(ref || '');
  return m ? { i: m[1], w: +m[2], h: +m[3], x: m[4] } : null;
}
export function parseFileRef(ref) {
  const m = /^file-([a-f0-9]+)-([a-z0-9]+)$/.exec(ref || '');
  return m ? { v: m[1], x: m[2] } : null;
}
export const derivedId = assetRef => `derived-${assetRef.replace(/[^a-zA-Z0-9-]/g, '-')}`;

// The size a video is watched at, from ffmpeg's stream info (\`ffmpeg -i file\`). Phones often
// save a portrait clip as landscape plus a "turn 90°" flag (shown as a displaymatrix rotation,
// or a rotate tag in older ffmpeg), so width and height swap for a quarter turn.
export function videoDisplaySize(info) {
  const text = String(info || '');
  const m = /Stream #[^\n]*Video:[^\n]*?(\d{2,5})x(\d{2,5})/.exec(text);
  if (!m) return null;
  let w = +m[1], h = +m[2];
  const rest = text.slice(m.index + m[0].length), next = rest.search(/\n\s*Stream #/);
  const block = next < 0 ? rest : rest.slice(0, next); // this stream's metadata and side data only
  const r = /displaymatrix:\s*rotation of\s*(-?\d+(?:\.\d+)?)\s*degrees/.exec(block) || /\brotate\s*:\s*(-?\d+)/.exec(block);
  if (r && Math.abs(Math.round(+r[1] / 90)) % 2 === 1) [w, h] = [h, w];
  return { w, h };
}

export function slugify(s) {
  return String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'project';
}

const byRank = (a, b) => String(a.orderRank || '').localeCompare(String(b.orderRank || '')) || String(a.title || '').localeCompare(String(b.title || ''));
const refOf = x => x?._ref || x?.asset?._ref || null;
const isVideoType = t => t === 'mediaVideo' || t === 'csVideo' || t === 'galleryVideo';

/**
 * docs: published documents (projects, categories, subcategories, archive, derivedMedia).
 * Returns { content, errors, warnings, pending } — pending lists GIFs/videos that still need
 * their video/poster/size worked out (the build does that when it has a write token).
 */
export function normalize(docs, { media, adminOrigins = [] } = {}) {
  const errors = [], warnings = [], pending = new Set();
  const of = type => docs.filter(d => d._type === type && !String(d._id).startsWith('drafts.'));
  const derived = Object.fromEntries(of('derivedMedia').map(d => [d.source, d]));

  // ---- categories + subcategories (filter bar and dropdowns)
  const cats = of('category').sort(byRank);
  const csCat = cats.find(c => c.isCaseStudies) || cats.find(c => slugify(c.title) === 'case-studies');
  const catById = Object.fromEntries(cats.map(c => [c._id, c]));
  const subs = of('subcategory').sort(byRank);
  const subById = Object.fromEntries(subs.map(s => [s._id, s]));
  const catOrder = Object.fromEntries(cats.map((c, i) => [c._id, i]));
  const subOrder = Object.fromEntries(subs.map((s, i) => [s._id, i]));

  // Optional subcategory icon (an SVG you upload), delivered through the media domain.
  function iconURL(s) {
    const f = parseFileRef(refOf(s.icon)) || null, img = parseImageRef(refOf(s.icon));
    if (!media?.host) return '';
    if (img) return `${media.host}/images/${media.projectId}/${media.dataset}/${img.i}-${img.w}x${img.h}.${img.x}`;
    return f ? `${media.host}/files/${media.projectId}/${media.dataset}/${f.v}.${f.x}` : '';
  }

  // ---- one media item (image, GIF or video) → file record. keepGif: a GIF stays the original
  // GIF (Gallery), instead of the small video loop it becomes elsewhere.
  function file(member, where, { keepGif = false } = {}) {
    if (!member) return null;
    const ref = refOf(member);
    if (isVideoType(member._type) || /^file-/.test(ref || '')) {
      const f = parseFileRef(ref);
      if (!f) { errors.push(`${where}: a video has no file uploaded.`); return null; }
      const d = derived[ref];
      const poster = parseImageRef(refOf(member.poster)) || parseImageRef(refOf(d?.poster));
      if (!d) pending.add(ref);
      // Its shape as watched: the frame the build took from it (ffmpeg turns it the way the phone
      // recorded it), else the size the build read, else the cover frame you chose.
      const frame = parseImageRef(refOf(d?.poster));
      const size = frame || (d?.width && d?.height ? { w: d.width, h: d.height } : null) || poster;
      if (!size) warnings.push(`${where}: video size not known yet, shown as 16:9 until processed.`);
      // u: size unknown yet (the page reads it from the file where it can).
      return { v: f.v, x: f.x, w: size?.w || 1920, h: size?.h || 1080, ...(poster ? { p: poster } : {}), ...(size ? {} : { u: 1 }) };
    }
    const img = parseImageRef(ref);
    if (!img) { errors.push(`${where}: an image slot is empty (no file uploaded).`); return null; }
    if (img.x === 'gif' && !keepGif) {
      // GIFs play as small looping videos once converted; until then the GIF itself is used.
      const d = derived[ref];
      const v = parseFileRef(refOf(d?.video));
      if (v) return { v: v.v, x: v.x, w: img.w, h: img.h, ...(parseImageRef(refOf(d.poster)) ? { p: parseImageRef(refOf(d.poster)) } : {}) };
      pending.add(ref);
    }
    return { ...img, ...(member.crisp ? { c: 1 } : {}) };
  }
  const withGrid = (f, grid) => (f && !grid ? { ...f, g: 0 } : f);

  // ---- projects and case studies
  const slugs = new Set();
  const projects = [];
  for (const p of of('project')) {
    const isCS = p.kind === 'caseStudy';
    const title = (p.title || '').trim();
    const where = `"${title || 'Untitled project'}"`;
    if (!title) errors.push(`A ${isCS ? 'case study' : 'project'} has no title.`);
    const catDocs = (p.categories || []).map(r => catById[r._ref]).filter(Boolean).filter(c => c !== csCat)
      .sort((a, b) => catOrder[a._id] - catOrder[b._id]);
    if ((p.categories || []).some(r => !catById[r._ref])) warnings.push(`${where}: a category it used no longer exists.`);
    if (!isCS && !catDocs.length) errors.push(`${where}: choose at least one category.`);
    const catIds = new Set(catDocs.map(c => c._id));
    const subDocs = (p.subcategories || []).map(r => subById[r._ref]).filter(Boolean)
      .filter(s => { const ok = catIds.has(s.category?._ref); if (!ok) warnings.push(`${where}: subcategory "${s.title}" doesn't belong to its categories and is ignored.`); return ok; })
      .sort((a, b) => catOrder[a.category._ref] - catOrder[b.category._ref] || subOrder[a._id] - subOrder[b._id]);
    const catTitles = [...(isCS && csCat ? [csCat.title] : []), ...catDocs.map(c => c.title)];

    let mediaFiles = [];
    let cs;
    if (isCS) {
      const cover = file(p.cover, `${where} cover`);
      if (!cover) errors.push(`${where}: add a cover image.`);
      const blocks = (p.content || []).map((b, i) => block(b, `${where} block ${i + 1}`)).filter(Boolean);
      cs = { intro: p.intro || '', client: p.client || '', role: p.role || '', type: p.projectType || '', tools: toolList(p.tools), blocks };
      // The site shows case studies on their own page from \`cs\`; \`media\` still lists the cover (the
      // Design card) and every visual in it, hidden from the grid.
      mediaFiles = [cover, ...blocks.flatMap(b => b.media || [])].filter(Boolean).map((f, i) => withGrid(f, i === 0));
    } else {
      mediaFiles = (p.media || []).map((m, i) => withGrid(file(m, `${where} image ${i + 1}`), !m.hideInGrid)).filter(Boolean);
      if (!mediaFiles.length) errors.push(`${where}: add at least one image or video.`);
      else if (!mediaFiles.some(f => f.g !== 0)) warnings.push(`${where}: every image is hidden from the grid, so it won't appear in Design.`);
    }

    let slug = p.slug?.current || slugify(title);
    while (slugs.has(slug)) slug += '-2';
    slugs.add(slug);
    const date = p.date || (p._createdAt || '').slice(0, 10);
    projects.push({
      id: p._id, slug, title, kind: isCS ? 'caseStudy' : 'project', date, year: date ? +date.slice(0, 4) : '',
      desc: p.description || '', cats: catTitles,
      subs: subDocs.map(s => `${catById[s.category._ref].title}/${s.title}`),
      chips: [...catTitles, ...subDocs.map(s => s.title)],
      media: mediaFiles, archive: !!p.alsoInArchive, ...(cs ? { cs } : {}),
      _rank: p.orderRank || '',
    });
  }

  function block(b, where) {
    switch (b._type) {
      case 'csImage': { const f = file(b.image, where); return f && { t: 'image', width: b.width || 'full', caption: b.caption || '', media: [f] }; }
      // Gallery: images, GIFs (kept as GIFs, animation intact) and MP4 videos, in the admin's order.
      case 'csGallery': { const media = (b.images || []).map((m, i) => file(m, `${where} item ${i + 1}`, { keepGif: true })).filter(Boolean); return media.length ? { t: 'gallery', columns: b.columns || 2, caption: b.caption || '', media } : null; }
      // Animation: a GIF (image slot, converted to a looping video) or an MP4 loop.
      case 'csAnimation': { const f = b.video?.asset ? file({ ...b.video, _type: 'mediaVideo' }, where) : file(b.animation, where); return f && { t: 'animation', width: b.width || 'inset', caption: b.caption || '', media: [f] }; }
      case 'csVideo': { const f = file({ ...b.file, _type: 'csVideo', poster: b.poster }, where); return f && { t: 'video', width: b.width || 'full', caption: b.caption || '', media: [f] }; }
      case 'csText': return { t: 'text', text: plainBlocks(b.text) };
      case 'csHeading': return b.text ? { t: 'heading', text: b.text } : null;
      case 'csQuote': return b.text ? { t: 'quote', text: b.text, by: b.attribution || '' } : null;
      case 'csDivider': return { t: 'divider' };
      default: return null;
    }
  }

  // Latest: newest date first; the same date keeps the order you dragged in the admin.
  projects.sort((a, b) => String(b.date).localeCompare(String(a.date)) || a._rank.localeCompare(b._rank));
  projects.forEach((p, i) => { p.latest = i; delete p._rank; });

  // Filter bar: categories that have at least one project, subcategories likewise.
  const used = new Set(projects.flatMap(p => p.cats)), usedSubs = new Set(projects.flatMap(p => p.subs));
  const categories = cats.filter(c => used.has(c.title)).map(c => ({
    id: c._id, title: c.title, badge: (c.badge || c.title[0] || '').slice(0, 2),
    subs: subs.filter(s => s.category?._ref === c._id && usedSubs.has(`${c.title}/${s.title}`))
      .map(s => ({ id: s._id, title: s.title, ...(iconURL(s) ? { icon: iconURL(s) } : {}) })),
  }));

  // Archive: your arranged items, then Design projects marked "Also show in Archive".
  const archiveDoc = of('archive')[0];
  const archive = (archiveDoc?.items || []).map((it, i) => {
    const f = file(it, `Archive item ${i + 1}`);
    return f && { id: it._key || `a${i}`, title: it.title || '', year: it.date ? +it.date.slice(0, 4) : '', media: [f] };
  }).filter(Boolean);
  projects.filter(p => p.archive && p.media.some(f => f.g !== 0)).forEach(p => archive.push({ ref: p.id }));

  return {
    content: { v: 1, media, adminOrigins, categories, projects, archive },
    errors, warnings, pending: [...pending],
  };
}

// Case-study tools: typed as one line ("Photoshop, Illustrator, After Effects") → one tag each.
function toolList(value) {
  const list = Array.isArray(value) ? value : String(value || '').split(/[,;\n]/);
  return [...new Set(list.map(t => String(t).trim()).filter(Boolean))];
}

// Case-study text: Portable Text paragraphs → [{ style, spans: [{ text, marks }] }], kept simple.
function plainBlocks(value) {
  return (value || []).filter(b => b._type === 'block').map(b => ({
    style: b.style || 'normal',
    spans: (b.children || []).map(c => ({ text: c.text || '', marks: (c.marks || []).filter(m => m === 'strong' || m === 'em') })),
  }));
}
