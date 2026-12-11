/* WeO Directory — dial engine. No dependencies; runs from file:// */
(() => {
'use strict';

const CAT = window.WEO_CATALOG || { collections: [], items: [], generated: '' };
const NS = 'http://www.w3.org/2000/svg';
const $ = (s, r = document) => r.querySelector(s);
const svg = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const LS = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
document.documentElement.classList.toggle('dark', LS.get('weo.theme', '') === 'dark');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- geometry (degrees, clockwise from 12 o'clock) ---------- */
const R = { core: 262, band0: 284, band1: 326, img0: 331, img1: 500, acc1: 340, wave: 232 };
const pt = (r, a) => { const t = a * Math.PI / 180; return (r * Math.sin(t)).toFixed(1) + ' ' + (-r * Math.cos(t)).toFixed(1); };
function sector(r0, r1, a0, a1) {
  const L = a1 - a0 > 180 ? 1 : 0;
  return `M${pt(r1, a0)}A${r1} ${r1} 0 ${L} 1 ${pt(r1, a1)}L${pt(r0, a1)}A${r0} ${r0} 0 ${L} 0 ${pt(r0, a0)}Z`;
}
function arc(r, a0, a1, ccw) {
  return ccw ? `M${pt(r, a1)}A${r} ${r} 0 0 0 ${pt(r, a0)}` : `M${pt(r, a0)}A${r} ${r} 0 0 1 ${pt(r, a1)}`;
}
function bbox(r0, r1, a0, a1) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const n = Math.max(2, Math.ceil((a1 - a0) / 6));
  for (let i = 0; i <= n; i++) {
    const t = (a0 + (a1 - a0) * i / n) * Math.PI / 180, s = Math.sin(t), c = -Math.cos(t);
    for (const r of [r0, r1]) { const x = r * s, y = r * c; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return [x0, y0, x1 - x0, y1 - y0];
}

/* ---------- formatting ---------- */
const fmtDur = s => s == null ? '' : Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
const fmtLong = s => s >= 90 ? Math.round(s / 60) + ' min' : Math.round(s) + ' s';
const fmtSize = b => !b ? '' : b >= 1e9 ? (b / 1073741824).toFixed(1) + ' GB' : b >= 1e6 ? Math.round(b / 1048576) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const enc = p => p.split('/').map(encodeURIComponent).join('/');
const pad2 = n => String(n).padStart(2, '0');

/* ---------- icons ---------- */
const ICON = {
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  page: '<svg viewBox="0 0 24 24"><path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/></svg>',
  drive: '<svg viewBox="0 0 24 24"><path d="M9 4h6l6 10.5-3 5.5H6l-3-5.5z"/><path d="M9 4l6 10.5M3 14.5h12M15 4L9 14.5"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M7 3h7l4 4v14H7zM14 3v4h4"/></svg>',
  dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A1.5 1.5 0 016.5 5H15"/></svg>',
  pen: '<svg viewBox="0 0 24 24"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  out: '<svg viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-8 8M11 6H6v12h12v-5"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  sync: '<svg viewBox="0 0 24 24"><path d="M19 8a8 8 0 00-14.5 2M5 16a8 8 0 0014.5-2M19 4v4h-4M5 20v-4h4"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/></svg>',
  on: '<svg viewBox="0 0 24 24"><path d="M4 10v4h3l5 4V6l-5 4zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/></svg>',
  off: '<svg viewBox="0 0 24 24"><path d="M4 10v4h3l5 4V6l-5 4zM16 9.5l5 5M21 9.5l-5 5"/></svg>',
};
const NEXT = '<svg class="nxa" viewBox="0 0 40 24" aria-hidden="true"><path d="M4 5l7 7-7 7"/><path d="M16 5l7 7-7 7"/><path d="M28 5l7 7-7 7"/></svg>';   // three chevrons; two wait off to the left until hover
const GLYPH = { // drawn on wedges that have no picture, 60-unit box centred on 0,0
  add: 'M0 -22V22M-22 0H22', page: 'M-10 -18L-26 0L-10 18M10 -18L26 0L10 18',
  drive: 'M-10 -24H10L30 10L20 28H-20L-30 10ZM-10 -24L10 10M-30 10H10M10 -24L-10 10', file: 'M-16 -26H6L18 -14V26H-16ZM6 -26V-14H18',
};

/* ---------- data ---------- */
let notes = LS.get('weo.notes', {});          // id -> {t,s,g}  (your own edits, per browser)
const TEAM = window.WEO_TEAM || null;          // team site: {folder, key}. No local files; every clip streams from Drive.
let FRESH = [];                                // team site: files on Drive that the catalog does not know yet
const BAKED = TEAM ? [] : window.WEO_SOURCES || [];        // folders listed at build time (drive-sources.js), no key needed
let sources = TEAM ? [] : BAKED.concat(LS.get('weo.drive', []).filter(s => !BAKED.some(b => b.id === s.id)));   // [{id,name,items?,err?,baked?}]
const saveSources = () => LS.set('weo.drive', sources.filter(s => !s.baked));
let driveKey = LS.get('weo.driveKey', '');
const collById = Object.fromEntries(CAT.collections.map(c => [c.id, c]));

const DRIVE_OF = {};                           // local path -> Drive file id, from the baked listing
BAKED.forEach(s => s.items.forEach(f => { if (f.path && !DRIVE_OF[f.path]) DRIVE_OF[f.path] = f.id; }));
const driveLink = id => `https://drive.google.com/file/d/${id}/view?usp=sharing`;
function localNode(it) {
  const c = collById[it.folder] || {};
  return { type: 'item', src: 'local', id: it.id, kind: it.kind, title: it.title, summary: it.summary, tags: it.tags || [],
    file: it.file, path: it.path, url: '../' + enc(it.path), poster: it.poster ? enc(it.poster) : '', posterHi: it.posterHi ? enc(it.posterHi) : '', dur: it.dur, w: it.w, h: it.h,
    ratio: it.ratio || (/9x16/.test(it.file) ? '9:16' : '16:9'), size: it.size, date: it.mtime, audio: it.audio, wave: it.wave,
    color: c.color, ink: c.ink, coll: c.label || it.folder, folder: it.folder, driveId: it.driveId || DRIVE_OF[it.path] || '',
    ...(TEAM && { kind: it.kind === 'video' ? 'drive-video' : 'drive-file', url: `https://drive.google.com/file/d/${it.driveId}/preview` }) };
}
const HOUSEKEEPING = /^(09|10|11|12)-/;       // proxies, duplicates, superseded, pending: not shown on the team site
const ITEMS = CAT.items.filter(it => !TEAM || !HOUSEKEEPING.test(it.folder)).map(localNode), byPath = Object.fromEntries(ITEMS.map(x => [x.path, x]));
// A Drive file that is a copy of a local clip plays the local file; Drive stays the place to share it from.
const driveItem = (f, src) => byPath[f.path] ? { ...byPath[f.path], driveId: f.id, coll: src.name + ' · ' + byPath[f.path].coll } : driveNode(f, src);

/* ---------- links, stars, order ---------- */
const baseName = f => f.replace(/\.[a-z0-9]{2,5}$/i, '');
const SLUG = {}; ITEMS.forEach(x => { const b = baseName(x.file); SLUG[b] = b in SLUG ? null : x; });   // short name when unique, else the full id
const slugOf = n => n.src !== 'local' ? '' : SLUG[baseName(n.file)] ? baseName(n.file) : n.id;
const SHARE = !!TEAM && /^https?:$/.test(location.protocol);     // on the team site a clip's link is the site itself
const clipLink = n => SHARE && slugOf(n) ? location.origin + location.pathname + '#' + encodeURIComponent(slugOf(n)) : n.driveId ? driveLink(n.driveId) : '';
const copyTitle = SHARE ? 'Copy link to this clip' : 'Copy Drive share link';
const stars = new Set(LS.get('weo.stars', []));
const toggleStar = n => { stars.has(n.id) ? stars.delete(n.id) : stars.add(n.id); LS.set('weo.stars', [...stars]); return stars.has(n.id); };
const SORTS = [['', 'Order'], ['new', 'Newest'], ['long', 'Longest'], ['az', 'A–Z']];
let SORT = LS.get('weo.sort', ''); if (!SORTS.some(x => x[0] === SORT)) SORT = '';
const sorted = a => SORT === 'new' ? [...a].sort((x, y) => (y.date || '').localeCompare(x.date || '')) : SORT === 'long' ? [...a].sort((x, y) => (y.dur || 0) - (x.dur || 0)) : SORT === 'az' ? [...a].sort((x, y) => x.title.localeCompare(y.title)) : a;

/* ---------- filters ---------- */
const F = LS.get('weo.filters', { ratio: '', sound: false, ship: false });
const filtering = () => !!(F.ratio || F.sound || F.ship);
const pass = n => (!F.ratio || n.ratio === F.ratio) && (!F.sound || n.audio === true) && (!F.ship || !HOUSEKEEPING.test(n.folder));
function withNotes(n) { const o = notes[n.id]; return o ? { ...n, title: o.t || n.title, summary: o.s != null ? o.s : n.summary, tags: o.g || n.tags, edited: true } : n; }

function driveNode(f, src) {
  const mt = f.mimeType || '', vid = mt.startsWith('video/'), img = mt.startsWith('image/');
  const vm = f.videoMediaMetadata || {}, im = f.imageMediaMetadata || {};
  const w = +vm.width || +im.width || +f.w || 0, hh = +vm.height || +im.height || +f.h || 0, c = collById[f.folder] || {};
  return { type: 'item', src: 'drive', id: 'drive:' + f.id, driveId: f.id, kind: vid ? 'drive-video' : img ? 'drive-image' : 'drive-file',
    title: f.title || (f.name || 'Untitled').replace(/\.[a-z0-9]{2,5}$/i, ''), summary: f.summary || f.description || '', tags: f.tags || [vid ? 'video' : img ? 'image' : (mt.split('/').pop() || 'file')],
    file: f.name, path: f.name, url: `https://drive.google.com/file/d/${f.id}/preview`, link: `https://drive.google.com/file/d/${f.id}/view`,
    poster: f.poster ? enc(f.poster) : f.thumbnailLink ? f.thumbnailLink.replace(/=s\d+$/, '=s640') : vid || img || f.hasThumbnail ? `https://drive.google.com/thumbnail?id=${f.id}&sz=w640` : '',
    dur: vm.durationMillis ? vm.durationMillis / 1000 : f.dur != null ? f.dur : null, w, h: hh, ratio: w && hh ? (w > hh ? '16:9' : w < hh ? '9:16' : '1:1') : '',
    size: +f.size || 0, date: (f.modifiedTime || '').slice(0, 10), color: c.color || '#3A95F2', ink: c.ink || '#2C6FBF', coll: src.name + (c.label ? ' · ' + c.label : ''), folder: 'Google Drive' };
}

function homeNodes() {
  const out = CAT.collections.map(c => {
    const mine = ITEMS.filter(x => x.folder === c.id && pass(x)), pick = mine.filter(x => x.poster);
    return mine.length && { type: 'coll', id: c.id, label: c.label, color: c.color, ink: c.ink, blurb: c.blurb, note: c.note,
      count: mine.length, size: mine.reduce((s, x) => s + x.size, 0), dur: Math.round(mine.reduce((s, x) => s + (x.dur || 0), 0)),
      poster: pick.length ? pick[Math.floor(pick.length * .38)].poster : '', glyph: pick.length ? '' : 'page' };
  }).filter(Boolean);
  out.forEach((n, i) => { n.n = i + 1; n.total = out.length; });
  const st = ITEMS.concat(FRESH).filter(x => stars.has(x.id) && pass(x));
  if (st.length) out.push({ type: 'coll', id: 'stars', label: 'Starred', color: '#F7C62B', ink: '#8A6200', of: 'Shortlist', n: 1, total: 1, items: st, count: st.length,
    size: st.reduce((a, x) => a + x.size, 0), dur: Math.round(st.reduce((a, x) => a + (x.dur || 0), 0)), poster: (st.find(x => x.poster) || {}).poster || '', glyph: 'file',
    blurb: 'Clips you starred. The list is kept in this browser.' });
  sources.forEach(s => out.push({ type: 'drive', id: 'src:' + s.id, label: s.name, color: '#3A95F2', ink: '#2C6FBF', src: s, glyph: 'drive',
    poster: s.items && s.items.length ? (driveItem(s.items[0], s).poster) : '', count: s.items ? s.items.filter(f => pass(driveItem(f, s))).length : null,
    blurb: s.err || (s.baked ? `Your Drive folder, as listed on ${s.listed}. Sorted into the same collections as the local library.` : s.items ? 'A Google Drive folder, listed live.' : driveKey ? 'A Google Drive folder.' : 'A Google Drive folder. Opens in Google’s own grid until an API key is added.') }));
  if (FRESH.length) { const its = FRESH.filter(pass); if (its.length) out.push({ type: 'coll', id: 'fresh', label: 'New', color: '#FF5A2C', ink: '#C2410C', of: 'Google Drive', n: 1, total: 1, items: its, count: its.length,
    size: its.reduce((s, x) => s + x.size, 0), dur: Math.round(its.reduce((s, x) => s + (x.dur || 0), 0)), poster: its[0].poster, glyph: 'drive',
    blurb: 'Added to the Drive folder since this page was last built. Titles come from the file names; summaries from each file’s description in Drive.' }); }
  if (TEAM) return out;
  out.push({ type: 'add', id: 'add', label: 'Drive', color: '#3A95F2', ink: '#2C6FBF', glyph: 'add', blurb: 'Bring a Google Drive folder onto the dial.' });
  return out;
}

/* ---------- state ---------- */
const V = { level: 'home', nodes: [], parent: null, n: 0, step: 0, wrap: true, start: 0, A: 0, els: [] };
const S = { focus: 0, f: .5, fT: .5, hover: false, hot: false, lift: 0, enter: 1, t0: 0, muted: LS.get('weo.muted', true), edit: false, homeFocus: 0, raf: 0 };
const ring = $('#ring'), gW = $('#wedges'), glow = (() => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.id = 'hoverGlow'; $('#wedges').before(p); return p; })(), gWave = $('#wave'), dial = $('#dial'), core = $('#core');
const wedgeVid = $('#wedgeVid'), lens = $('#lens'), lensVid = $('#lensVid'), lensGlyph = $('#lensGlyph'), panel = $('#panel');
const WAVE_N = 72, waveEls = [];

/* ---------- static decoration ---------- */
(function deco() {
  for (let i = 0; i < WAVE_N; i++) waveEls.push(svg('line', {}, gWave));
  setWave(null);
  const g = $('#bgTris'), W = innerWidth + 48, H = innerHeight + 48; let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 16; i++) {
    const s = 18 + rnd() * 34, x = rnd() * W, y = rnd() * H, up = rnd() > .5 ? 1 : -1;
    svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (s * .63).toFixed(1), opacity: (.25 + rnd() * .45 + up * 0).toFixed(2) }, g);
  }
  const c = [...new Set(ITEMS.map(x => x.folder))], tot = ITEMS.reduce((a, x) => a + x.size, 0), dur = ITEMS.reduce((a, x) => a + (x.dur || 0), 0);
  $('#readout').innerHTML =
    `<b>// Library</b><br>${c.length} collections · ${ITEMS.length} items<br>${Math.round(dur / 60)} min · ${fmtSize(tot)}<br>Scanned ${(CAT.generated || '').slice(0, 10)}<hr>` +
    `<span class="k">←→</span>Turn<br><span class="k">↵</span>Open<br><span class="k">Esc</span>Back<br><span class="k">/</span>Search`;
})();

function setWave(wave, played) {
  const a0 = 118, a1 = 242;
  for (let i = 0; i < WAVE_N; i++) {
    const a = a1 - (a1 - a0) * (i + .5) / WAVE_N;           // reads left to right along the bottom
    const v = wave ? 3 + wave[i] / 99 * 20 : 1.5;
    const t = a * Math.PI / 180, s = Math.sin(t), c = -Math.cos(t), e = waveEls[i];
    e.setAttribute('x1', (R.wave * s).toFixed(1)); e.setAttribute('y1', (R.wave * c).toFixed(1));
    e.setAttribute('x2', ((R.wave + v) * s).toFixed(1)); e.setAttribute('y2', ((R.wave + v) * c).toFixed(1));
    e.classList.toggle('p', !!wave && played != null && i / WAVE_N < played);
  }
}
function setPlayed(p) { for (let i = 0; i < WAVE_N; i++) waveEls[i].classList.toggle('p', i / WAVE_N < p); }

/* ---------- views ---------- */
function setView(level, nodes, parent, focus = 0) {
  V.level = level; V.nodes = nodes; V.parent = parent; V.n = nodes.length;
  const N = Math.max(1, V.n);
  V.step = Math.min(40, 360 / N); V.wrap = N * V.step > 359.9; V.start = V.wrap ? -V.step / 2 : -N * V.step / 2;
  const total = N * V.step, target = clamp(Math.max(V.step * 1.22, 27), 0, 48), c = 2.88;
  V.A = N < 2 ? 0 : clamp((target * N / total - 1) / Math.max(.2, 1 - target * c / total), 0, 3.2);
  build(); loadImgs(focus);
  S.focus = -1; S.hover = false; S.hot = false; S.edit = false;
  S.f = S.fT = clamp(focus, 0, N - 1) + .5; S.enter = REDUCED ? 1 : 0; S.t0 = 0;
  document.body.classList.toggle('list', level === 'list');
  $('#back').hidden = level === 'home';
  focusOn(clamp(focus, 0, N - 1), true);
  const rp = $('#ripple'); rp.classList.remove('go'); void rp.getBBox(); rp.classList.add('go');
  kick();
}
function goHome() {
  $('#q').value = '';
  setView('home', homeNodes(), null, S.homeFocus);
}
function openList(nodes, parent) {
  V.all = nodes; const shown = sorted(nodes.filter(pass).map(withNotes));
  if (shown.length) return setView('list', shown, parent, 0);
  emptyList(parent, 'Nothing here with these filters', `Clear a filter to see the ${nodes.length} ${nodes.length === 1 ? 'clip' : 'clips'} in ${parent.label}.`);
}
function emptyList(parent, title, hint) {
  setView('list', [], parent); document.body.classList.remove('vid'); lens.style.backgroundImage = 'none'; lensGlyph.innerHTML = '';
  $('#eyebrow').textContent = parent.label; $('#name').textContent = 'Nothing found'; panel.textContent = '';
  panel.appendChild(h('div', 'eyebrow', parent.label)); panel.appendChild(h('h1', '', title)); panel.appendChild(h('p', '', hint));
}
function refilter() { if (V.level === 'home') goHome(); else if (V.level === 'groups') V.regroup(); else if (V.parent.search) search($('#q').value); else openList(V.all, V.parent); }
document.querySelectorAll('#filters .tog').forEach(b => {
  const k = b.dataset.f, v = b.dataset.v, on = () => k === 'ratio' ? F.ratio === v : F[k];
  const paint = () => b.setAttribute('aria-pressed', on());
  b.addEventListener('click', () => { if (k === 'ratio') F.ratio = on() ? '' : v; else F[k] = !F[k]; LS.set('weo.filters', F); document.querySelectorAll('#filters .tog').forEach(x => x.dispatchEvent(new Event('paint'))); S.homeFocus = 0; refilter(); });
  b.addEventListener('paint', paint); paint();
});

{ const b = $('#sortBtn'), paint = () => { b.textContent = SORTS.find(x => x[0] === SORT)[1]; b.setAttribute('aria-pressed', !!SORT); };
  b.addEventListener('click', () => { SORT = SORTS[(SORTS.findIndex(x => x[0] === SORT) + 1) % SORTS.length][0]; LS.set('weo.sort', SORT); paint(); if (V.level === 'list') refilter(); }); paint();
  const t = $('#themeBtn'), root = document.documentElement, tp = () => { const d = root.classList.contains('dark'); t.innerHTML = d ? ICON.sun : ICON.moon; t.title = d ? 'Light' : 'Dark'; t.setAttribute('aria-label', d ? 'Switch to light' : 'Switch to dark'); };
  t.addEventListener('click', () => { LS.set('weo.theme', root.classList.toggle('dark') ? 'dark' : ''); tp(); litSize(); }); tp();
  if (TEAM) $('#filters [data-f="ship"]').hidden = true; }

let imgT = 0;
function loadImgs(f) {
  clearTimeout(imgT);
  const order = V.els.map((o, i) => i).sort((a, b) => ringDist(a, f) - ringDist(b, f)), set = i => { const o = V.els[i]; if (o && o.img && !o.img.getAttribute('href')) o.img.setAttribute('href', V.nodes[i].poster); };
  order.slice(0, 9).forEach(set);
  imgT = setTimeout(() => order.slice(9).forEach(set), 160);
}
const ringDist = (a, b) => { const d = Math.abs(a - b); return V.wrap ? Math.min(d, V.n - d) : d; };
function build() {
  gW.textContent = ''; V.els = [];
  V.nodes.forEach((n, i) => {
    const g = svg('g', { class: 'w' }, gW), o = { g };
    const cp = svg('clipPath', { id: 'cp' + i }, g); o.cp = svg('path', {}, cp);
    if (n.poster) { o.img = svg('image', { 'clip-path': `url(#cp${i})`, preserveAspectRatio: 'xMidYMid slice' }, g); o.img.addEventListener('error', () => { o.img.remove(); o.img = null; o.blank.style.display = ''; o.gl.style.display = ''; }); }
    o.blank = svg('path', { class: 'blank' }, g); o.gl = svg('path', { class: 'glyph', d: GLYPH[n.glyph || (n.kind === 'page' ? 'page' : 'file')] }, g);
    if (n.poster) { o.blank.style.display = 'none'; o.gl.style.display = 'none'; }
    o.veil = svg('path', { class: 'veil' }, g);
    o.acc = svg('path', { class: 'accent' }, g); o.rim = svg('path', { class: 'rim' }, g);
    o.band = svg('path', { class: 'band' }, g);
    o.lp = svg('path', { id: 'lp' + i, fill: 'none' }, g);
    const t = svg('text', {}, g); o.txt = t;
    o.tp = svg('textPath', { href: '#lp' + i, startOffset: '50%', 'text-anchor': 'middle' }, t);
    o.label = V.level !== 'list' ? n.label : pad2(i + 1); o.tp.textContent = o.label;
    V.els.push(o);
  });
}

/* ---------- phones: the dial becomes an arc on the right edge ---------- */
// The circle's centre sits off-screen to the right; the focused wedge is always turned to nine o'clock,
// later clips run downwards, and a vertical drag turns the arc.
const mqArc = matchMedia('(max-width: 700px) and (orientation: portrait)'); let ARC = mqArc.matches;
document.body.classList.toggle('arc', ARC);
mqArc.addEventListener('change', () => { ARC = mqArc.matches; document.body.classList.toggle('arc', ARC); S.hover = false; S.fT = Math.max(0, S.focus) + .5; kick(); });

/* ---------- per-frame layout: a fisheye that follows the pointer ---------- */
function kick() { if (!S.raf) S.raf = requestAnimationFrame(frame); }
function frame(ts) {
  S.raf = 0; let busy = false; const N = V.n;
  const dt = S.t0 ? Math.min(64, ts - S.t0) : 16; S.t0 = ts;
  let d = S.fT - S.f;
  if (V.wrap) { d = ((d % N) + N) % N; if (d > N / 2) d -= N; }
  if (Math.abs(d) > .003) { S.f += d * (1 - Math.pow(S.hover ? .6 : .82, dt / 16)); busy = true; } else S.f = S.fT;
  if (V.wrap) S.f = ((S.f % N) + N) % N;
  const lt = S.hot && !ARC ? 1 : 0;      // pointer hover lifts the wedge out of the ring
  if (Math.abs(lt - S.lift) > .004) { S.lift += (lt - S.lift) * (1 - Math.pow(REDUCED ? 0 : .8, dt / 16)); busy = true; } else S.lift = lt;
  if (S.enter < 1) { S.enter = Math.min(1, S.enter + dt / 900); busy = true; }
  draw();
  if (busy) kick(); else S.t0 = 0;
}
// The hover preview is an HTML video laid exactly over the lifted wedge and clipped to its shape.
function placeWedgeVid(r1, a0, a1) {
  const k = dial.offsetWidth / 1040, b = bbox(R.img0, r1, a0, a1), r0 = R.acc1 + 7, L = a1 - a0 > 180 ? 1 : 0, st = wedgeVid.style;
  const P = (r, a) => { const t = a * Math.PI / 180; return ((r * Math.sin(t) - b[0]) * k).toFixed(1) + ' ' + ((-r * Math.cos(t) - b[1]) * k).toFixed(1); };
  st.left = ((b[0] + 520) * k).toFixed(1) + 'px'; st.top = ((b[1] + 520) * k).toFixed(1) + 'px'; st.width = (b[2] * k).toFixed(1) + 'px'; st.height = (b[3] * k).toFixed(1) + 'px';
  st.clipPath = `path('M${P(r1, a0)}A${(r1 * k).toFixed(1)} ${(r1 * k).toFixed(1)} 0 ${L} 1 ${P(r1, a1)}L${P(r0, a1)}A${(r0 * k).toFixed(1)} ${(r0 * k).toFixed(1)} 0 ${L} 0 ${P(r0, a0)}Z')`;
}
const easeOut = x => 1 - Math.pow(1 - x, 4);
function draw() {
  const N = V.n; if (!N) return;
  const sig = 1.15, w = new Array(N), up = new Array(N); let W = 0;
  for (let i = 0; i < N; i++) {
    let d = i + .5 - S.f; if (V.wrap) { d = ((d % N) + N) % N; if (d > N / 2) d -= N; }
    W += w[i] = 1 + V.A * Math.exp(-d * d / (2 * sig * sig)); up[i] = S.lift * Math.exp(-d * d * 2);
  }
  const total = N * V.step, fi = clamp(Math.floor(S.f), 0, N - 1);
  let P = 0; for (let j = 0; j < fi; j++) P += w[j] / W * total;
  P += (S.f - fi) * w[fi] / W * total;
  let a = V.start + S.f * V.step - P, rel = -P;
  for (let i = 0; i < N; i++) {
    const o = V.els[i], wd = w[i] / W * total, gap = Math.min(.45, wd * .08), s0 = ARC ? 270 - rel - wd : a, a0 = s0 + gap, a1 = s0 + wd - gap; a += wd; rel += wd;
    o.a0 = s0; o.wd = wd;
    const p = S.enter >= 1 ? 1 : easeOut(clamp(S.enter * 1.7 - i / N * .7, 0, 1));
    const k = up[i], r1 = R.img0 + (R.img1 - R.img0) * p + 44 * k;
    const d = sector(R.img0, r1, a0, a1);
    o.g.style.opacity = p < 1 ? p : '';
    o.cp.setAttribute('d', d); o.veil.setAttribute('d', d);
    if (o.img) { const b = bbox(R.img0, r1, a0, a1); o.img.setAttribute('x', b[0].toFixed(1)); o.img.setAttribute('y', b[1].toFixed(1)); o.img.setAttribute('width', Math.max(1, b[2]).toFixed(1)); o.img.setAttribute('height', Math.max(1, b[3]).toFixed(1)); }
    else {
      o.blank.setAttribute('d', d);
      const m = (a0 + a1) / 2 * Math.PI / 180, rm = (R.img0 + r1) / 2, gk = clamp(wd / 30, .35, 1);
      o.gl.setAttribute('transform', `translate(${(rm * Math.sin(m)).toFixed(1)} ${(-rm * Math.cos(m)).toFixed(1)}) scale(${gk.toFixed(2)})`);
    }
    o.acc.setAttribute('d', sector(R.img0, R.acc1 + 5 * k, a0, a1));
    o.rim.setAttribute('d', sector(r1 + 5, r1 + 12, a0, a1)); o.rim.style.opacity = k > .02 ? k.toFixed(2) : 0;
    if (i === S.focus) { glow.setAttribute('d', sector(R.img0 - 6, r1 + 16, a0 - 1, a1 + 1)); glow.style.opacity = (S.lift * .6).toFixed(2); if (wedgeVid.classList.contains('on')) placeWedgeVid(r1, a0, a1); }
    o.band.setAttribute('d', sector(R.band0, R.band1, a0, a1));
    const mid = (((a0 + a1) / 2) % 360 + 360) % 360, low = !ARC && mid > 90 && mid < 270;
    o.lp.setAttribute('d', arc(low ? 311 : 299, a0, a1, low));
    const room = (a1 - a0) * Math.PI / 180 * 305, need = o.label.length * 10.6 + 8;
    o.txt.style.opacity = room > need ? 1 : 0;
  }
}

/* ---------- focus ---------- */
function focusOn(i, force) {
  if (i === S.focus && !force) return;
  if (S.focus >= 0 && V.els[S.focus]) V.els[S.focus].g.classList.remove('on');
  S.focus = i; const n = V.nodes[i]; if (!n) { panel.textContent = ''; return; }
  V.els[i].g.classList.add('on');
  if (V.level === 'home') S.homeFocus = i;
  const st = document.documentElement.style;
  st.setProperty('--accent', n.color || '#3A95F2'); st.setProperty('--accent-ink', n.ink || '#2C6FBF');
  S.edit = false; renderCore(n); renderPanel(n);
}

let pvT = 0, idT = 0, idC = null;
const nowCap = h('button', 'nowCap'); nowCap.type = 'button'; nowCap.title = 'Open this clip'; core.appendChild(nowCap);
nowCap.addEventListener('click', e => { e.stopPropagation(); if (nowCap._n) openItem(nowCap._n); });
const playable = n => n.kind === 'video' || !!streamUrl(n);
// Drive clips stream over the network. They start by themselves only on a computer or on Wi-Fi; on a phone or tablet on mobile data,
// or with Data Saver on, they wait for a tap (which opens the clip). Phones that don't say what network they're on count as mobile data.
const NET = navigator.connection, COARSE = matchMedia('(pointer: coarse)');
const autoStream = () => { if (NET && NET.saveData) return false; const t = NET && NET.type; return t === 'wifi' || t === 'ethernet' ? true : t === 'cellular' ? false : !COARSE.matches; };
const autoplays = n => n.kind === 'video' || (!!streamUrl(n) && autoStream());
// With no clip selected (the collections dial), the centre plays clips picked at random from the whole library, muted, a few seconds each.
function idleNext(c) {
  clearTimeout(idT); idT = 0; idC = c || null;
  if (V.level === 'list' || theatreOpen() || REDUCED || ARC) return;
  idT = setTimeout(() => idleNext(), c ? 2147483647 : 20000);
  if (document.hidden) return;
  const pool = c ? [c].filter(autoplays) : ITEMS.filter(autoplays); if (!pool.length) { clearTimeout(idT); idT = 0; if (c) lens.style.backgroundImage = c.poster ? `url("${c.poster}")` : 'none'; return; }
  const n = pool[Math.random() * pool.length | 0], v = lensVid;
  v.classList.remove('on'); nowCap.classList.remove('on'); lens.style.backgroundImage = n.poster ? `url("${n.poster}")` : 'none'; lensGlyph.innerHTML = '';
  document.body.classList.add('idle');
  v.muted = true; v.src = n.kind === 'video' ? n.url : streamUrl(n); delete v.dataset.u;
  v.onloadedmetadata = () => { if (n.dur > 12) { try { v.currentTime = Math.min(n.dur * .18, 7); } catch {} } };
  v.play().then(() => { if (!idT) return; v.classList.add('on'); nowCap._n = n; nowCap.innerHTML = ICON.play + '<span></span>'; nowCap.lastChild.textContent = n.title; nowCap.classList.add('on'); }).catch(() => {});
}
const streamUrl = n => TEAM && TEAM.key && n.kind === 'drive-video' ? `https://www.googleapis.com/drive/v3/files/${n.driveId}?alt=media&key=${encodeURIComponent(TEAM.key)}` : '';
function stopPreview() { clearTimeout(pvT); clearTimeout(idT); idT = 0; idC = null; nowCap.classList.remove('on'); document.body.classList.remove('idle'); lensVid.classList.remove('on'); lensVid.pause(); delete lensVid.dataset.u; if (wedgeVid.classList.contains('on') || wedgeVid.getAttribute('src')) { wedgeVid.classList.remove('on'); wedgeVid.pause(); wedgeVid.removeAttribute('src'); wedgeVid.load(); } }
function renderCore(n) {
  const i = S.focus, list = V.level === 'list';
  $('#eyebrow').textContent = list ? `${V.parent.label} · ${pad2(i + 1)} / ${pad2(V.n)}` : 'WeO Directory';
  $('#name').textContent = list ? n.title : n.label;
  $('#sub').textContent = list ? '' : n.type === 'coll' ? `${n.count} ${n.count === 1 ? 'item' : 'items'}${n.dur ? ' · ' + fmtLong(n.dur) : ''}` : n.type === 'add' ? 'Add a folder' : n.count != null ? n.count + ' items' : 'Google Drive';
  const hot = S.hot && !ARC; let clip = n, url = !list || !autoplays(n) ? '' : n.kind === 'video' ? n.url : streamUrl(n);   // the selected clip always plays, hovered or not
  // Pointer moving on or off the same clip: the centre keeps playing; only the copy in the wedge starts or stops.
  const same = list && !ARC && url && lensVid.dataset.u === url && !lensVid.paused;
  if (same) { clearTimeout(pvT); if (wedgeVid.getAttribute('src')) { wedgeVid.classList.remove('on'); wedgeVid.pause(); wedgeVid.removeAttribute('src'); wedgeVid.load(); } }
  else if (list || !idT) stopPreview();
  document.body.classList.toggle('vid', list && (n.kind === 'video' || !!streamUrl(n)));
  if (!list) { setWave(null);
    const its = (hot || ARC) && n.type === 'coll' ? n.items || ITEMS.filter(x => x.folder === n.id) : [], c = its.find(x => x.poster && x.poster === n.poster && playable(x)) || its.find(playable) || null;
    if (!ARC) { if (c ? c !== idC : idC || !idT) idleNext(c); return; }
    if (!c || !autoplays(c)) return; clip = c; url = c.kind === 'video' ? c.url : streamUrl(c);      // phone: there is no centre, so the selected collection plays in its own wedge
  } else {
    lens.style.backgroundImage = n.poster ? `url("${n.poster}")` : 'none';
    lensGlyph.innerHTML = n.poster ? '' : (n.kind === 'page' ? ICON.page : n.src === 'drive' ? ICON.file : ICON.file);
    setWave(n.wave || null, 0);
  }
  if (!url || theatreOpen()) return;
  pvT = setTimeout(() => {
    const play = (v, quiet) => {
      v.muted = quiet || S.muted; v.src = url; v.dataset.u = url;
      v.onloadedmetadata = () => { if (clip.dur > 12) { try { v.currentTime = Math.min(clip.dur * .18, 7); } catch {} } };
      const go = () => v.play().then(() => { v.classList.add('on'); kick(); });
      go().catch(() => { v.muted = true; go().catch(() => {}); });
    };
    if (ARC) return play(wedgeVid, true);            // phone: silently in the selected wedge
    if (!same) play(lensVid);                        // the clip plays in the centre...
    if (S.hot && clip.kind === 'video') play(wedgeVid, true);   // ...and, under the pointer, silently in its own wedge too (local files only: a Drive clip streams once)
  }, same ? 0 : clip.kind === 'video' ? 240 : 450);
}
[lensVid, wedgeVid].forEach(v => v.addEventListener('timeupdate', () => { if (v.duration && !idT) setPlayed(v.currentTime / v.duration); }));
function paintMute() { $('#mute').innerHTML = S.muted ? ICON.off : ICON.on; }
function toggleMute() { S.muted = !S.muted; LS.set('weo.muted', S.muted); lensVid.muted = wedgeVid.muted = S.muted; paintMute(); }
$('#mute').addEventListener('click', e => { e.stopPropagation(); toggleMute(); }); paintMute();

function tagRow(tags, parent) {
  if (!tags || !tags.length) return;
  const row = h('div', 'tags'); tags.forEach(t => { const b = h('button', 'tag', t); b.type = 'button'; b.addEventListener('click', () => search(t)); row.appendChild(b); }); parent.appendChild(row);
}
function metaRow(n) {
  const m = h('div', 'meta');
  [n.dur != null ? fmtDur(n.dur) : '', n.ratio, n.w ? `${n.w}×${n.h}` : '', fmtSize(n.size), n.date, n.kind === 'video' && n.audio === false ? 'Silent' : ''].filter(Boolean).forEach(x => m.appendChild(h('span', '', x)));
  return m;
}
function iconBtn(icon, title, fn) { const b = h('button', 'ib'); b.type = 'button'; b.innerHTML = ICON[icon]; b.title = title; b.setAttribute('aria-label', title); b.addEventListener('click', fn); return b; }

function renderPanel(n) {
  panel.textContent = '';
  const eb = h('div', 'eyebrow'), add = e => panel.appendChild(e);
  if (V.level !== 'list') {
    eb.innerHTML = n.type === 'coll' ? `${n.of || 'Collection'} <b>${pad2(n.n)}</b> / ${pad2(n.total)}` : 'Google Drive'; add(eb);
    add(h('h1', '', n.type === 'add' ? 'Add a folder' : n.label));
    if (n.blurb) add(h('p', '', n.blurb));
    if (n.note) add(h('div', 'note', n.note));
    if (n.type === 'coll') { const m = h('div', 'meta'); [`${n.count} ${n.count === 1 ? 'item' : 'items'}`, n.dur ? fmtLong(n.dur) : '', fmtSize(n.size)].filter(Boolean).forEach(x => m.appendChild(h('span', '', x))); add(m); if (!n.items) add(h('div', 'file', n.id)); }
    const act = h('div', 'actions'), b = h('button', 'pill primary nx'); b.innerHTML = `<span>${n.type === 'add' ? 'Add' : 'Open'}</span>` + NEXT; b.type = 'button'; b.addEventListener('click', () => activate(S.focus)); act.appendChild(b);
    if (n.id === 'stars' && SHARE) act.appendChild(iconBtn('link', 'Copy a link to this shortlist', e => { const btn = e.currentTarget; if (navigator.clipboard) navigator.clipboard.writeText(shortlistLink(n.items)).then(() => flash(btn)).catch(() => {}); }));
    if (n.type === 'drive') { if (!n.src.baked) act.appendChild(iconBtn('sync', 'Refresh from Drive', () => loadDrive(n.src, true))); act.appendChild(iconBtn('out', 'Open in Google Drive', () => window.open(`https://drive.google.com/drive/folders/${n.src.id}`, '_blank', 'noopener'))); }
    add(act); return;
  }
  eb.innerHTML = `${n.coll || V.parent.label} · <b>${pad2(S.focus + 1)}</b> / ${pad2(V.n)}`; add(eb);
  if (S.edit) return renderEditor(n);
  add(h('h1', '', n.title));
  add(h('p', '', n.summary || (n.src === 'drive' ? 'No summary yet. Use the pen to add one.' : '')));
  tagRow(n.tags, panel);
  add(metaRow(n)); add(h('div', 'file', n.src === 'drive' ? n.file : n.path));
  const act = h('div', 'actions'), b = h('button', 'pill primary nx'); b.type = 'button'; b.innerHTML = ICON.play + '<span>Play full</span>' + NEXT; if (n.kind !== 'video' && n.kind !== 'drive-video') b.querySelector('span').textContent = 'Open full';
  b.addEventListener('click', () => openTheatre(S.focus)); act.appendChild(b);
  if (!TEAM) act.appendChild(iconBtn('pen', 'Edit title, summary and tags', () => { S.edit = true; renderPanel(V.nodes[S.focus]); }));
  if (n.src === 'local' || TEAM) { const sb = iconBtn('star', stars.has(n.id) ? 'Remove star' : 'Star this clip', () => { const on = toggleStar(n); sb.classList.toggle('starred', on); sb.title = on ? 'Remove star' : 'Star this clip'; sb.setAttribute('aria-pressed', on); }); sb.classList.toggle('starred', stars.has(n.id)); sb.setAttribute('aria-pressed', stars.has(n.id)); act.appendChild(sb); }
  if (clipLink(n)) act.appendChild(iconBtn('link', copyTitle, e => { const btn = e.currentTarget; if (navigator.clipboard) navigator.clipboard.writeText(clipLink(n)).then(() => flash(btn)).catch(() => {}); }));
  if (n.driveId) act.appendChild(iconBtn('out', 'Open in Google Drive', () => window.open(driveLink(n.driveId), '_blank', 'noopener')));
  if (n.src !== 'drive' && !TEAM) act.appendChild(iconBtn('copy', 'Copy file path', e => { const btn = e.currentTarget; if (navigator.clipboard) navigator.clipboard.writeText(n.path.replace(/\//g, '\\')).then(() => flash(btn)).catch(() => {}); }));
  add(act);
}
function flash(btn) { const old = btn.innerHTML; btn.innerHTML = ICON.check; setTimeout(() => { btn.innerHTML = old; }, 1100); }
function renderEditor(n) {
  const f = h('form', 'edit'), t = h('input', 'inp'), s = h('textarea', 'inp'), g = h('input', 'inp');
  t.value = n.title; t.setAttribute('aria-label', 'Title'); s.value = n.summary || ''; s.placeholder = 'What is this clip about?'; s.setAttribute('aria-label', 'Summary');
  g.value = (n.tags || []).join(', '); g.placeholder = 'Tags, comma separated'; g.setAttribute('aria-label', 'Tags');
  f.append(t, s, g); panel.appendChild(f);
  const act = h('div', 'actions'), save = h('button', 'pill primary', 'Save'), cancel = h('button', 'pill ghost', 'Cancel'); cancel.type = 'button';
  act.append(save, cancel);
  if (notes[n.id] && n.src === 'local') { const r = h('button', 'pill ghost', 'Reset'); r.type = 'button'; r.title = 'Back to the original notes'; r.addEventListener('click', () => { delete notes[n.id]; LS.set('weo.notes', notes); commit(ITEMS.find(x => x.id === n.id)); }); act.appendChild(r); }
  f.appendChild(act);
  const commit = base => { V.nodes[S.focus] = withNotes(base || n); S.edit = false; renderCore(V.nodes[S.focus]); renderPanel(V.nodes[S.focus]); };
  cancel.addEventListener('click', () => { S.edit = false; renderPanel(n); });
  f.addEventListener('submit', e => { e.preventDefault(); notes[n.id] = { t: t.value.trim() || n.title, s: s.value.trim(), g: g.value.split(',').map(x => x.trim()).filter(Boolean) }; LS.set('weo.notes', notes); const base = n.src === 'local' ? ITEMS.find(x => x.id === n.id) : n; commit(base); });
  t.focus();
}

/* ---------- activation ---------- */
function activate(i) {
  const n = V.nodes[i]; if (!n) return;
  if (n.type === 'coll') openList(n.items || ITEMS.filter(x => x.folder === n.id), n);
  else if (n.type === 'add') openSheet();
  else if (n.type === 'drive') openDrive(n);
  else openTheatre(i);
}
function search(q) {
  q = (q || '').trim(); $('#q').value = q;
  if (!q) { if (V.parent && V.parent.search) goHome(); return; }
  const terms = q.toLowerCase().split(/\s+/);
  const pool = ITEMS.concat(FRESH, sources.flatMap(s => (s.items || []).filter(f => !byPath[f.path]).map(f => driveNode(f, s)))).filter(pass).map(withNotes);
  const hit = pool.filter(n => { const hay = (n.title + ' ' + n.summary + ' ' + n.tags.join(' ') + ' ' + n.file + ' ' + n.coll).toLowerCase(); return terms.every(t => hay.includes(t)); });
  const parent = { label: 'Search', search: true, color: '#3A95F2', ink: '#2C6FBF' };
  if (!hit.length) return emptyList(parent, 'Nothing matches “' + q + '”', filtering() ? 'No clip matches with the current filters on.' : 'Try a subject, a style or a tag: bakery, anime, resell, 9:16.');
  V.all = hit; setView('list', sorted(hit).slice(0, 40), parent, 0);
}

/* ---------- pointer + keys ---------- */
function polar(e) {
  const b = ring.getBoundingClientRect(), k = 1040 / b.width, x = (e.clientX - b.left - b.width / 2) * k, y = (e.clientY - b.top - b.height / 2) * k;
  return { r: Math.hypot(x, y), a: Math.atan2(x, -y) * 180 / Math.PI };
}
function fAt(a) {
  if (ARC) { for (let i = 0; i < V.n; i++) { const o = V.els[i], d = (((a - o.a0) % 360) + 360) % 360; if (d < o.wd) return i + .5; } return -1; }
  const total = V.n * V.step; let rel = a - V.start;
  if (V.wrap) rel = ((rel % 360) + 360) % 360; else rel = ((a - (V.start + total / 2) + 900) % 360) - 180 + total / 2;
  const f = rel / V.step; return f >= 0 && f < V.n ? f : -1;
}
ring.addEventListener('pointermove', e => {
  if (ARC) return;
  const p = polar(e), inRing = p.r > R.band0 - 6 && p.r < R.img1 + 8, f = inRing ? fAt(p.a) : -1;
  const was = S.hot, at = S.focus; ring.classList.toggle('hot', f >= 0); S.hot = f >= 0 && e.pointerType === 'mouse';
  if (f >= 0) { S.hover = true; S.fT = f; focusOn(Math.floor(f)); kick(); }
  if (was !== S.hot && at === S.focus && V.nodes[at]) renderCore(V.nodes[at]);
  else if (S.hover) { S.hover = false; S.fT = S.focus + .5; kick(); }
});
ring.addEventListener('pointerleave', () => { ring.classList.remove('hot'); if (S.hot) { S.hot = false; if (V.nodes[S.focus]) renderCore(V.nodes[S.focus]); } kick(); if (S.hover) { S.hover = false; S.fT = S.focus + .5; kick(); } });
// Touch: dragging round the ring scrubs through it; a tap focuses a wedge, a second tap (or the centre) opens it.
const T = { on: false, x: 0, y: 0, drag: false, focus: -1 };
ring.addEventListener('pointerdown', e => { T.on = ARC || e.pointerType === 'touch'; T.down = true; if (T.on) { T.x = e.clientX; T.y = e.clientY; T.drag = false; T.focus = S.focus; T.f0 = S.focus + .5; try { ring.setPointerCapture(e.pointerId); } catch {} } });
ring.addEventListener('pointermove', e => {
  if (!T.on || !T.down) return;
  if (Math.hypot(e.clientX - T.x, e.clientY - T.y) > 10) T.drag = true;
  if (ARC && T.drag && V.n > 1) {          // turn the arc: one clip per wedge-height of finger travel
    const px = Math.max(34, V.step * Math.PI / 180 * ring.getBoundingClientRect().width * .4), N = V.n;
    let f = T.f0 - (e.clientY - T.y) / px; f = V.wrap ? ((f % N) + N) % N : clamp(f, .01, N - .01);
    S.hover = true; S.fT = f; focusOn(Math.floor(f)); kick();
  }
});
const touchEnd = e => { T.down = false; if (!ARC && e.pointerType !== 'touch') return; ring.classList.remove('hot'); S.hover = false; S.fT = S.focus + .5; kick(); };
ring.addEventListener('pointerup', touchEnd); ring.addEventListener('pointercancel', touchEnd);
ring.addEventListener('click', e => {
  if (T.on && T.drag) return;
  const p = polar(e); if (!(p.r > R.band0 - 6 && p.r < R.img1 + 8)) return;
  const i = Math.floor(fAt(p.a)); if (i < 0) return;
  focusOn(i); S.fT = i + .5; kick();
  if (!T.on || i === T.focus) activate(i);
});
core.addEventListener('click', () => { if (V.n) activate(S.focus); });
// Wheel and trackpad turn the dial: small trackpad movements add up to a step, a wheel notch is one step.
let wheelT = 0, wheelAcc = 0, wheelLast = 0;
addEventListener('wheel', e => { if (theatreOpen() || !$('#sheet').hidden || e.target.closest('#panel')) return; const now = performance.now(); if (now - wheelLast > 260) wheelAcc = 0; wheelLast = now;
  wheelAcc += (e.deltaY + e.deltaX) * (e.deltaMode === 1 ? 40 : 1); if (Math.abs(wheelAcc) < 40 || now - wheelT < 70) return; wheelT = now; step(wheelAcc > 0 ? 1 : -1); wheelAcc = 0; }, { passive: true });
function step(d) {
  if (!V.n) return; const N = V.n; let i = S.focus + d;
  i = V.wrap ? (i % N + N) % N : clamp(i, 0, N - 1);
  S.hover = false; S.fT = i + .5; focusOn(i); kick();
}
function back() { if (V.level === 'list' && V.parent && V.parent.up) V.parent.up(); else if (V.level !== 'home') goHome(); }
$('#back').addEventListener('click', back);
addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if (e.key === 'Escape') { if (!$('#sheet').hidden) return closeSheet(); if (theatreOpen()) return th.classList.contains('full') && !document.fullscreenElement ? setFull(false) : closeTheatre(); if (typing) { document.activeElement.blur(); if (S.edit) { S.edit = false; renderPanel(V.nodes[S.focus]); } return; } return back(); }
  if (typing || !$('#sheet').hidden) return;
  if (theatreOpen()) { if (e.key.toLowerCase() === 'f') setFull(!th.classList.contains('full')); else if (e.key === 'ArrowLeft') thGo(-1); else if (e.key === 'ArrowRight') thGo(1); return; }
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { step(1); e.preventDefault(); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { step(-1); e.preventDefault(); }
  else if (e.key === 'Enter' || e.key === ' ') { activate(S.focus); e.preventDefault(); }
  else if (e.key === 'Backspace') back();
  else if (e.key === '/') { $('#q').focus(); e.preventDefault(); }
  else if (e.key.toLowerCase() === 'm') toggleMute();
});
$('#search').addEventListener('click', () => $('#q').focus());
let qT = 0;
$('#q').addEventListener('input', e => { clearTimeout(qT); const v = e.target.value; qT = setTimeout(() => search(v), 220); });
$('#q').addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(qT); search(e.target.value); e.target.blur(); } });
['pointermove', 'pointerdown'].forEach(t => addEventListener(t, e => { if (!theatreOpen()) litAt(e.clientX, e.clientY); }, { passive: true }));   // mouse or finger
// The background is a close-packed field of dots, each with its own size. Dots near the mouse rise off the page and take the accent colour.
const lit = $('#bgLit'), dots = $('#bgDots'), litCtx = lit.getContext('2d'), LIT = new Map(), TW = 32, TH = 27.712, LR = 130, DPR = Math.min(2, devicePixelRatio || 1); let litRaf = 0, litT = 0;
// The dots sit on three sheets at different depths; nearer sheets slide further against the pointer.
const DZ = [dots, dots.cloneNode(), dots.cloneNode()], ZF = REDUCED ? [0, 0, 0] : [0, 10, 22], zOf = rad => rad < 6 ? 0 : rad < 11 ? 1 : 2;
DZ[1].removeAttribute('id'); DZ[2].removeAttribute('id'); DZ[1].className = DZ[2].className = 'bgZ'; dots.after(DZ[1], DZ[2]);
let PXt = 0, PYt = 0, PX = 0, PY = 0, pRaf = 0;
function pTick() { pRaf = 0; PX += (PXt - PX) * .08; PY += (PYt - PY) * .08;
  DZ.forEach((cv, k) => { if (k) cv.style.transform = `translate(${(-PX * ZF[k]).toFixed(2)}px,${(-PY * ZF[k]).toFixed(2)}px)`; });
  if (Math.abs(PXt - PX) + Math.abs(PYt - PY) > .002) pRaf = requestAnimationFrame(pTick); }
const dotR = (r, i) => { let h = Math.imul(r, 73856093) ^ Math.imul(i, 19349663); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; const t = (h >>> 0) % 1000 / 1000; return 2.7 + t * t * 15; };
function litSize() {
  const d = Math.min(2, devicePixelRatio || 1), w = lit.clientWidth, hh = lit.clientHeight;
  for (const cv of [lit, ...DZ]) { cv.width = w * d; cv.height = hh * d; cv.getContext('2d').setTransform(d, 0, 0, d, 0, 0); }
  // Three depths, drawn back to front: small dots lie far and faint, large ones float nearest and cast a soft shadow on those behind.
  const dark = document.documentElement.classList.contains('dark'), sh = dark ? '0,0,0' : '70,90,140';
  const Z = dark ? [[0, 6, .03, 0, 0, 0], [6, 11, .055, 6, 3, .5], [11, 99, .09, 16, 8, .7]] : [[0, 6, .26, 0, 0, 0], [6, 11, .5, 5, 2.5, .16], [11, 99, .82, 16, 8, .3]];
  Z.forEach(([lo, hi, a, blur, dy, sa], k) => { const c = DZ[k].getContext('2d'); c.clearRect(0, 0, w, hh);
    c.fillStyle = `rgba(255,255,255,${a})`; c.shadowColor = `rgba(${sh},${sa})`; c.shadowBlur = blur * d; c.shadowOffsetX = dy * .5 * d; c.shadowOffsetY = dy * d;
    for (let r = 0; r * TH < hh + TH; r++) for (let i = 0, off = r & 1 ? TW / 2 : 0; i * TW < w + TW; i++) {
      const rad = dotR(r, i); if (rad < lo || rad >= hi) continue;
      c.beginPath(); c.arc(i * TW + off, r * TH, rad, 0, 6.2832); c.fill();
    }
    c.shadowColor = 'transparent';
  });
}
litSize(); addEventListener('resize', litSize);
// Lighting spreads like a ripple: the dot under the pointer wakes first, its neighbours a moment later the further out they sit,
// each with a little timing of its own, and every dot eases up to its brightness rather than snapping on.
const RIPPLE = 260, JIT = 70;   // ms for the wave to reach the edge of the lit area; per-dot scatter
function litAt(cx, cy) {
  const now = performance.now();
  const x = cx + 24 + (cx / innerWidth - .5) * 12, y = cy + 24 + (cy / innerHeight - .5) * 12;   // into the background's own space (it drifts against the pointer)
  for (let r = Math.max(0, Math.floor((y - LR) / TH)); r <= Math.ceil((y + LR) / TH); r++) {
    const off = r & 1 ? TW / 2 : 0;
    for (let i = Math.max(0, Math.floor((x - LR) / TW) - 1); i <= Math.ceil((x + LR) / TW); i++) {
      const rad = dotR(r, i), z = zOf(rad), px = i * TW + off, py = r * TH, d = Math.hypot(px - PX * ZF[z] - x, py - PY * ZF[z] - y); if (d > LR) continue;
      const k = Math.pow(1 - d / LR, 1.6), key = r + ',' + i, o = LIT.get(key);
      const core = d < TW * .8, at = core ? now : now + (d / LR) * RIPPLE + (((r * 7919 + i * 104729) >>> 0) % 997) / 997 * JIT * (d / LR);   // the dot under the pointer lights at once
      if (!o) LIT.set(key, { e: core ? k * .7 : 0, k, at, x: px, y: py, rad, z }); else { if (k > o.k) o.k = k; if (at < o.at) o.at = at; if (core && o.e < k * .7) o.e = k * .7; }
    }
  }
  if (!litRaf) { litT = 0; litRaf = requestAnimationFrame(litDraw); }
}
// The rim glow is drawn once per size and colour into a small sprite and stamped, instead of asking the canvas to blur every lit dot on every frame.
const GLOW = { accent: '', at: 0, spr: [] }, GB = [4, 7, 10, 14, 19, 26], GP = 18;   // sprite radii (css px) and glow reach
function glowFor(r, accent) {
  if (GLOW.accent !== accent) { GLOW.accent = accent; GLOW.spr = []; }
  let k = 0; while (k < GB.length - 1 && GB[k] < r) k++;
  if (!GLOW.spr[k]) {
    const R = GB[k], S = Math.ceil((R + GP) * 2 * DPR), cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d'); g.scale(DPR, DPR); g.strokeStyle = accent; g.lineWidth = 1.6; g.shadowColor = accent; g.shadowBlur = 14 * DPR;
    g.beginPath(); g.arc(R + GP, R + GP, R, 0, 6.2832); g.stroke(); g.stroke();
    GLOW.spr[k] = { cv, R };
  }
  return GLOW.spr[k];
}
function litDraw(ts) {
  litRaf = 0; const dt = litT ? Math.min(64, ts - litT) : 16; litT = ts;
  const c = litCtx, dark = document.documentElement.classList.contains('dark'), fade = Math.pow(.935, dt / 16), rise = 1 - Math.pow(.8, dt / 16);
  c.clearRect(0, 0, lit.clientWidth, lit.clientHeight);
  if (ts - GLOW.at > 250) { GLOW.at = ts; GLOW.cur = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#3A95F2'; }   // read the colour a few times a second, not every frame
  const accent = GLOW.cur; c.strokeStyle = accent; c.lineWidth = 1.6;
  const disc = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 6.2832); };
  c.fillStyle = dark ? '#000' : '#5b6b8f';       // shadows first, where each dot was
  for (const o of LIT.values()) { o.X = o.x - PX * ZF[o.z]; o.Y = o.y - PY * ZF[o.z]; if (ts < o.at) continue; o.e += (o.k - o.e) * rise; o.k *= fade; disc(o.X + o.e * 3, o.Y + o.e * 5, o.rad + o.e); c.globalAlpha = o.e * (dark ? .55 : .3); c.fill(); }
  for (const [key, o] of LIT) {                   // then the dot itself, up and to the left, a little larger
    if (ts < o.at) continue;
    if (o.e < .015 && o.k < .015) { LIT.delete(key); continue; }
    const x = o.X - o.e * 2, y = o.Y - o.e * 4.5, rr = o.rad * (1 + o.e * .35) + o.e * 1.2; disc(x, y, rr);
    c.globalAlpha = Math.min(1, o.e * 1.8); c.fillStyle = dark ? '#1a2133' : '#f6f8fb'; c.fill();
    c.globalAlpha = o.e * (dark ? .45 : .35); c.fillStyle = accent; c.fill();
    c.globalAlpha = Math.min(1, o.e * 2.2); c.stroke();   // the rim, in the hovered wedge's own colour...
    const sp = glowFor(rr, accent), q = rr / sp.R, half = (sp.R + GP) * q; c.globalAlpha = Math.min(1, o.e * 1.6); c.drawImage(sp.cv, x - half, y - half, half * 2, half * 2);   // ...and its glow
  }
  c.globalAlpha = 1;
  if (LIT.size) litRaf = requestAnimationFrame(litDraw); else c.clearRect(0, 0, lit.clientWidth, lit.clientHeight);
}
// The main buttons' bubble, after Adrien Grsmto's "Button bubble effect": its GSAP timeline replayed exactly — same tweens, eases
// (SlowMo 0.1/0.7, Power1 out, Elastic out 1.2/0.4), overwrite rule and 2.6x speed — sampled once into Web Animations keyframes.
const BUBBLE = (() => {
  const slow = r => { const p1 = .45, p3 = .55, r2 = r + (.5 - r) * .7; if (r < p1) { const q = 1 - r / p1; return r2 - q * q * q * q * r2; } if (r > p3) { const q = (r - p3) / p1; return r2 + (r - r2) * q * q * q * q; } return r2; };
  const out = r => 1 - (1 - r) * (1 - r), P = .4, el = r => 1.2 * Math.pow(2, -10 * r) * Math.sin((r - P / 6.2832 * Math.asin(1 / 1.2)) * 6.2832 / P) + 1;
  // [start, duration, ease, {prop: value | '+=n'}]; scale sets both axes
  const tl = (o, a, b, c) => [[o, 1.2, slow, { x: -25, y: -25, sy: 2 }], [o + 1.2, .1, out, a[0]], [o + 1.3, 1, out, a[1]]];
  const T = [
    { init: { r: -45 }, tw: tl(0, [{ s: .2, x: '+=6', y: '-=2' }, { s: 0, x: '-=5', y: '-=15', o: 0 }]) },
    { init: { r: -45 }, tw: tl(0, [{ sx: 1, sy: .8, x: '-=10', y: '-=7' }, { s: .4, x: '-=10', y: '-=10', o: 0 }]) },
    { init: { r: -45 }, tw: tl(0, [{ s: .2, x: '-=15', y: '+=6' }, { s: 0, x: '-=15', y: '+=5', o: 0 }]) },
    { init: { r: 45 }, tw: [[.2, 1.1, slow, { x: 30, y: 30 }], [1.3, .1, out, { s: .2, x: '-=6', y: '+=3' }], [1.4, 1, out, { s: 0, x: '+=5', y: '+=15', o: 0 }]] },
    { init: { r: 45 }, tw: [[.2, 1.1, slow, { x: 30, y: 30 }], [1.3, .1, out, { s: .8, x: '+=7', y: '+=3' }], [1.4, 1, out, { s: .4, x: '+=7', y: '+=7', o: 0 }]] },
    { init: { r: 45 }, tw: [[.2, 1.1, slow, { x: 30, y: 30 }], [1.2, .1, out, { s: .2, x: '+=15', y: '-=6' }], [1.4, 1, out, { s: 0, x: '+=15', y: '-=5', o: 0 }]] },
    { init: {}, tw: [[.1, .8, out, { sy: 1.1 }], [1.2, 1.8, el, { s: 1 }]] }   // the button's own fill
  ];
  const base = { x: 0, y: 0, r: 0, sx: 1, sy: 1, o: 1 };
  const val = (t, k, tw, init, before = Infinity) => {   // the tween that started last owns the property (GSAP's auto overwrite)
    let w = null; for (const q of tw) { const props = q[3]; if ((k in props || (props.s != null && (k === 'sx' || k === 'sy'))) && q[0] <= t && q[0] < before && (!w || q[0] >= w[0])) w = q; }
    const v0 = k in init ? init[k] : base[k]; if (!w) return v0;
    const from = val(w[0], k, tw, init, w[0]), raw = k in w[3] ? w[3][k] : w[3].s;
    const to = typeof raw === 'string' ? from + (raw[0] === '-' ? -1 : 1) * parseFloat(raw.slice(2)) : raw;
    const p = Math.min(1, (t - w[0]) / w[1]); return from + (to - from) * w[2](p);
  };
  const END = 3, N = 90;
  const frames = T.map(({ init, tw }) => Array.from({ length: N + 1 }, (_, n) => { const t = n / N * END, g = k => val(t, k, tw, init);
    return { transform: `translate(${g('x').toFixed(2)}px,${g('y').toFixed(2)}px) rotate(${g('r')}deg) scale(${g('sx').toFixed(3)},${g('sy').toFixed(3)})`, opacity: g('o').toFixed(3) }; }));
  return { frames, ms: END / 2.6 * 1000 };
})();
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="goo"><feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur"/><feColorMatrix in="blur" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9" result="goo"/><feComposite in="SourceGraphic" in2="goo"/></filter></svg>');
addEventListener('pointerover', e => {
  const b = e.target.closest && e.target.closest('.pill.primary');
  if (!b || e.pointerType !== 'mouse' || REDUCED || (e.relatedTarget && b.contains(e.relatedTarget))) return;
  let fx = b.querySelector(':scope>.bub');
  if (!fx) { b.insertAdjacentHTML('afterbegin', '<span class="bub" aria-hidden="true"><i class="tl"></i><i class="tl"></i><i class="tl"></i><b></b><i class="br"></i><i class="br"></i><i class="br"></i></span>'); fx = b.firstElementChild; }
  [...fx.querySelectorAll('i.tl'), ...fx.querySelectorAll('i.br'), fx.querySelector('b')].forEach((n, k) => { n.getAnimations().forEach(a => a.cancel()); n.animate(BUBBLE.frames[k], { duration: BUBBLE.ms }); });
});
addEventListener('pointermove', e => { const st = document.documentElement.style; st.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3)); st.setProperty('--py', (e.clientY / innerHeight - .5).toFixed(3)); PXt = e.clientX / innerWidth - .5; PYt = e.clientY / innerHeight - .5; if (!pRaf) pRaf = requestAnimationFrame(pTick); }, { passive: true });

/* ---------- theatre: the portal jump out of the core ---------- */
const th = $('#theatre'), thStage = $('#thStage'), thInfo = $('#thInfo'); let thIdx = -1, thFolder = null, thT = 0;
const theatreOpen = () => !th.hidden;
let AUTONEXT = LS.get('weo.autonext', true);     // when a clip ends, the next one in the list starts
function thOrigin() { const b = dial.getBoundingClientRect(); th.style.setProperty('--cx', (b.left + b.width / 2) + 'px'); th.style.setProperty('--cy', (b.top + b.height / 2) + 'px'); }
function thShow() { clearTimeout(thT); stopPreview(); thOrigin(); th.hidden = false; void th.offsetWidth; th.classList.add('open'); }
function openTheatre(i) { thFolder = null; thShow(); thFill(i); }
function thFill(i) {
  thIdx = i; const n = V.nodes[i]; thStage.textContent = ''; thInfo.textContent = ''; th.classList.remove('wide');
  // Team site with an API key: stream the file itself into our own player. If Drive refuses, fall back to Google's embedded player.
  const stream = streamUrl(n); thStage.classList.remove('load');
  const slug = slugOf(n); try { history.replaceState(null, '', slug ? '#' + encodeURIComponent(slug) : location.pathname + location.search); } catch {}
  const frame = () => { const f = h('iframe', n.ratio === '9:16' ? 'r916' : 'r169'); f.src = n.url; f.allow = 'autoplay; fullscreen'; f.allowFullscreen = true; f.title = n.title; return f; };
  let m;
  if (n.kind === 'video' || stream) {
    m = h('video', n.ratio === '9:16' ? 'r916' : 'r169'); m.src = stream || n.url; m.controls = true; m.autoplay = true; m.playsInline = true; m.loop = false; if (n.poster) m.poster = n.posterHi || n.poster;
    const busy = on => () => { if (m.isConnected || on) thStage.classList.toggle('load', on); }; thStage.classList.add('load');
    m.addEventListener('playing', busy(false)); m.addEventListener('canplay', busy(false)); m.addEventListener('error', busy(false)); m.addEventListener('waiting', busy(true));
    if (stream) m.addEventListener('error', () => { if (m.isConnected) m.replaceWith(frame()); }, { once: true });
  }
  else if (n.kind === 'drive-image') { m = h('img'); m.src = `https://drive.google.com/thumbnail?id=${n.driveId}&sz=w2400`; m.alt = n.title; }
  else m = frame();
  thStage.appendChild(m); thInfo.classList.remove('more');
  if (m.tagName === 'VIDEO') {
    // Start by itself; if the browser refuses sound without a click (a shared link, say), start muted instead of sitting still.
    const p = m.play(); if (p) p.catch(() => { if (!m.isConnected) return; m.muted = true; m.play().catch(() => {}); });
    m.addEventListener('ended', () => { if (AUTONEXT && m.isConnected && !thFolder && thIdx < V.n - 1) thGo(1); });
  }
  const eb = h('div', 'eyebrow', `${n.coll} · ${pad2(i + 1)} / ${pad2(V.n)}`); thInfo.appendChild(eb);
  thInfo.appendChild(h('h2', '', n.title)); if (n.summary) thInfo.appendChild(h('p', '', n.summary));
  if (n.tags && n.tags.length) { const row = h('div', 'tags'); n.tags.forEach(t => row.appendChild(h('span', 'tag', t))); thInfo.appendChild(row); }
  thInfo.appendChild(metaRow(n)); thInfo.appendChild(h('div', 'file', n.src === 'drive' ? n.file : n.path));
  const row = h('div', 'thActs'); thInfo.appendChild(row);
  if (n.src === 'local' || TEAM) { const sb = h('button', 'pill share ico'); sb.type = 'button'; const paint = () => { const on = stars.has(n.id); sb.innerHTML = ICON.star; sb.title = on ? 'Remove star' : 'Star this clip'; sb.setAttribute('aria-label', sb.title); sb.classList.toggle('starred', on); sb.setAttribute('aria-pressed', on); };
    sb.addEventListener('click', e => { e.stopPropagation(); toggleStar(n); paint(); if (V.nodes[S.focus] === n) renderPanel(n); }); paint(); row.appendChild(sb); }
  if (n.kind === 'video' || n.kind === 'drive-video') { const ab = h('button', 'pill share auto'); ab.type = 'button'; ab.title = 'Play the next clip when this one ends';
    const paint = () => { ab.innerHTML = ICON.play + `<span>Autoplay ${AUTONEXT ? 'on' : 'off'}</span>`; ab.setAttribute('aria-pressed', AUTONEXT); };
    ab.addEventListener('click', e => { e.stopPropagation(); AUTONEXT = !AUTONEXT; LS.set('weo.autonext', AUTONEXT); paint(); }); paint(); row.appendChild(ab); }
  const dl = n.kind === 'video' ? n.url : n.driveId && /^drive-/.test(n.kind) ? `https://drive.google.com/uc?export=download&id=${n.driveId}` : '';
  if (dl) { const a = h('a', 'pill share'); a.href = dl; a.title = 'Download the file'; a.innerHTML = ICON.dl + '<span>Download</span>';
    if (n.kind === 'video') a.download = n.file; else { a.target = '_blank'; a.rel = 'noopener'; }
    a.addEventListener('click', e => e.stopPropagation()); row.appendChild(a); }
  if (clipLink(n)) { const b = h('button', 'pill share'); b.type = 'button'; b.title = copyTitle; b.innerHTML = ICON.link + '<span>Copy link</span>';
    b.addEventListener('click', e => { e.stopPropagation(); if (navigator.clipboard) navigator.clipboard.writeText(clipLink(n)).then(() => { b.lastChild.textContent = 'Copied'; setTimeout(() => { b.lastChild.textContent = 'Copy link'; }, 1200); }).catch(() => {}); });
    row.appendChild(b); }
  $('#thPrev').hidden = $('#thNext').hidden = V.n < 2;
}
function thGo(d) { if (thFolder || V.n < 2) return; const i = ((thIdx + d) % V.n + V.n) % V.n; thFill(i); S.hover = false; S.fT = i + .5; focusOn(i); kick(); }
function closeTheatre() {
  if (th.classList.contains('full')) setFull(false);
  th.classList.remove('open'); const v = thStage.querySelector('video'); if (v) v.pause();
  if (location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch {} }
  thT = setTimeout(() => { th.hidden = true; thStage.textContent = ''; if (V.level === 'list' && V.nodes[S.focus]) renderCore(V.nodes[S.focus]); }, 480);
}
thInfo.addEventListener('click', () => thInfo.classList.toggle('more'));   // phones: tap the caption for the full summary and tags
// Phones: swipe sideways for the next or previous clip, swipe down to close.
{ let sx = 0, sy = 0, on = false;
  th.addEventListener('pointerdown', e => { on = e.pointerType === 'touch'; sx = e.clientX; sy = e.clientY; });
  th.addEventListener('pointerup', e => { if (!on) return; on = false; const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) thGo(dx < 0 ? 1 : -1);
    else if (dy > 110 && dy > Math.abs(dx) * 1.6 && !thInfo.classList.contains('more')) closeTheatre(); }); }
// Fullscreen: the clip takes the whole screen and a landscape clip turns sideways on an upright phone.
// Uses the browser's real fullscreen where it exists (not on iPhone), and the same layout without it.
function setFull(on) {
  th.classList.toggle('full', on); $('#thFull').setAttribute('aria-pressed', on);
  if (on) { const p = th.requestFullscreen && th.requestFullscreen(); if (p) p.then(() => { if (thStage.querySelector('.r169') && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {}); }
  else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
$('#thFull').addEventListener('click', () => setFull(!th.classList.contains('full')));
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && th.classList.contains('full')) setFull(false); });
$('#thClose').addEventListener('click', closeTheatre); $('#thPrev').addEventListener('click', () => thGo(-1)); $('#thNext').addEventListener('click', () => thGo(1));

/* ---------- Google Drive ---------- */
const driveId = s => { s = (s || '').trim(); const m = s.match(/\/folders\/([\w-]{10,})/) || s.match(/[?&]id=([\w-]{10,})/) || s.match(/^([\w-]{15,})$/); return m ? m[1] : ''; };
async function loadDrive(src, force) {
  if (!driveKey) return false;
  if (src.items && !force) return true;
  const q = encodeURIComponent(`'${src.id}' in parents and trashed = false`);
  const fields = encodeURIComponent('nextPageToken,files(id,name,mimeType,size,modifiedTime,description,hasThumbnail,videoMediaMetadata,imageMediaMetadata)');
  let files = [], token = '';
  try {
    do {
      const r = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&pageSize=200&orderBy=name&supportsAllDrives=true&includeItemsFromAllDrives=true&key=${encodeURIComponent(driveKey)}${token ? '&pageToken=' + token : ''}`);
      const j = await r.json();
      if (!r.ok) throw new Error((j.error && j.error.message) || 'Drive answered ' + r.status);
      files = files.concat(j.files || []); token = j.nextPageToken || '';
    } while (token && files.length < 1000);
    src.items = files.filter(f => f.mimeType !== 'application/vnd.google-apps.folder'); delete src.err;
  } catch (e) { src.err = 'Drive would not list this folder: ' + e.message; delete src.items; }
  saveSources();
  if (V.level === 'home') goHome();
  return !!src.items;
}
async function openDrive(n) {
  const src = n.src;
  if (src.baked) return openGroups(src);
  if (driveKey && await loadDrive(src) && src.items.length) return openList(src.items.map(f => driveNode(f, src)), { label: src.name, color: n.color, ink: n.ink });
  // No key (or listing refused): Google's own embedded grid of the folder.
  thFolder = src; thShow(); thStage.textContent = ''; thInfo.textContent = ''; th.classList.add('wide');
  const f = h('iframe'); f.src = `https://drive.google.com/embeddedfolderview?id=${src.id}#grid`; f.title = src.name; thStage.appendChild(f);
  $('#thPrev').hidden = $('#thNext').hidden = true;
}
// A folder listed at build time opens as its own dial of collections, mirroring the local library.
function openGroups(src, focus = 0) {
  const by = new Map();
  src.items.forEach(f => { const k = collById[f.folder] ? f.folder : '', n = driveItem(f, src); if (!pass(n)) return; if (!by.has(k)) by.set(k, []); by.get(k).push(n); });
  const keys = [...by.keys()].sort((a, b) => (a || '~').localeCompare(b || '~'));
  const nodes = keys.map((k, i) => { const c = collById[k] || { label: 'Unsorted', color: '#97A1B6', ink: '#5A6478', blurb: 'On Drive, with no matching clip in the local library.' }, its = by.get(k);
    return { type: 'coll', id: 'grp:' + src.id + ':' + k, label: c.label, color: c.color, ink: c.ink, blurb: c.blurb, note: c.note, of: src.name, n: i + 1, total: keys.length,
      count: its.length, dur: Math.round(its.reduce((a, x) => a + (x.dur || 0), 0)), size: its.reduce((a, x) => a + x.size, 0),
      items: its, poster: its[Math.floor(its.length * .38)].poster, up: () => openGroups(src, i) }; });
  V.regroup = () => openGroups(src);
  setView('groups', nodes, { label: src.name }, focus);
}
const sheet = $('#sheet');
function paintSources() {
  const ul = $('#dList'); ul.textContent = '';
  sources.forEach((s, i) => { const li = h('li'); li.appendChild(h('span', '', s.name)); li.appendChild(h('small', '', s.items ? s.items.length + ' files' : s.err ? 'not listed' : 'linked')); if (s.baked) { ul.appendChild(li); return; }
    const b = iconBtn('x', 'Remove ' + s.name, () => { sources.splice(i, 1); saveSources(); paintSources(); if (V.level === 'home') goHome(); }); b.classList.add('sm'); li.appendChild(b); ul.appendChild(li); });
}
function openSheet() { $('#dKey').value = driveKey; $('#dErr').textContent = ''; paintSources(); sheet.hidden = false; $('#dLink').focus(); }
function closeSheet() { sheet.hidden = true; }
$('#srcBtn').addEventListener('click', openSheet); $('#dClose').addEventListener('click', closeSheet);
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
$('#sheetCard').addEventListener('submit', async e => {
  e.preventDefault(); const id = driveId($('#dLink').value), err = $('#dErr');
  if (!id) { err.textContent = 'That does not look like a Drive folder link.'; return; }
  driveKey = $('#dKey').value.trim(); LS.set('weo.driveKey', driveKey);
  let src = sources.find(s => s.id === id);
  if (src && src.baked) { err.textContent = 'That folder is already on the dial.'; return; }
  if (!src) { src = { id, name: $('#dName').value.trim() || 'Drive ' + (sources.length + 1) }; sources.push(src); }
  saveSources(); err.textContent = '';
  if (driveKey) { await loadDrive(src, true); if (src.err) err.textContent = src.err; }
  $('#dLink').value = ''; $('#dName').value = ''; paintSources();
  S.homeFocus = Math.max(0, homeNodes().findIndex(n => n.src === src));
  if (!src.err) closeSheet();
  goHome();
});

/* ---------- team site: live listing ---------- */
// Walks the shared folder (and its subfolders) with the API key and puts anything the catalog does not know on a "New" wedge.
async function teamSync() {
  const known = new Set(CAT.items.map(x => x.driveId)), fields = encodeURIComponent('nextPageToken,files(id,name,mimeType,size,modifiedTime,description,hasThumbnail,thumbnailLink,videoMediaMetadata,imageMediaMetadata)');
  const found = [], todo = [TEAM.folder];
  try {
    while (todo.length && found.length < 2000) {
      const q = encodeURIComponent(`'${todo.shift()}' in parents and trashed = false`); let token = '';
      do {
        const r = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&pageSize=200&orderBy=modifiedTime desc&key=${encodeURIComponent(TEAM.key)}${token ? '&pageToken=' + token : ''}`);
        const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || 'Drive answered ' + r.status);
        for (const f of j.files || []) { if (f.name.startsWith('.')) continue; if (f.mimeType === 'application/vnd.google-apps.folder') todo.push(f.id); else found.push(f); }
        token = j.nextPageToken || '';
      } while (token);
    }
  } catch (e) { console.warn('WeO Directory: live Drive listing failed —', e.message); return; }
  const names = new Set(CAT.items.map(x => x.file)), sizes = new Set(CAT.items.map(x => String(x.size)));   // a file that is already in a collection, under another id, is not new
  FRESH = found.filter(f => !known.has(f.id) && !names.has(f.name) && !(f.size && sizes.has(String(f.size))) && /^(video|image)\//.test(f.mimeType || '')).map(f => driveNode(f, { name: 'New' }));
  if (FRESH.length && V.level === 'home') goHome();
}
if (TEAM) { $('#srcBtn').hidden = true; if (TEAM.key) teamSync(); }

/* ---------- go ---------- */
// A link ending in #clip-name opens the site on that clip, in its collection, with the player up.
function openHash() {
  let k = ''; try { k = decodeURIComponent(location.hash.slice(1)); } catch {} if (!k) return;
  if (k.startsWith('list=')) {
    const its = k.slice(5).split(',').map(x => SLUG[x] || ITEMS.find(y => y.id === x)).filter(Boolean); if (!its.length) return;
    if (theatreOpen()) closeTheatre();
    V.all = its; setView('list', its.map(withNotes), { type: 'coll', id: 'shared', label: 'Shared shortlist', color: '#F7C62B', ink: '#8A6200', items: its, count: its.length }, 0); return;
  }
  const it = SLUG[k] || ITEMS.find(x => x.id === k); if (it) openItem(it);
}
function openItem(it) {
  if (theatreOpen() && V.nodes[thIdx] && V.nodes[thIdx].id === it.id) return;
  const list = ITEMS.filter(x => x.folder === it.folder), home = homeNodes(), hi = home.findIndex(n => n.id === it.folder);
  if (hi >= 0) S.homeFocus = hi;
  const i = list.indexOf(it); V.all = list;
  setView('list', list.map(withNotes), home[hi] || { label: it.coll, color: it.color, ink: it.ink }, i);   // filters and order are ignored so the link always lands
  openTheatre(i);
}
addEventListener('hashchange', openHash);
const shortlistLink = its => location.origin + location.pathname + '#list=' + its.map(slugOf).filter(Boolean).map(encodeURIComponent).join(',');
addEventListener('resize', kick);
goHome(); openHash();
window.WEO = { V, S, search, goHome, activate, step };   // handy in the console
})();
