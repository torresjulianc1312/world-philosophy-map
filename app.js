/* An Attempt at a World Philosophy Map: display code.
   Content lives in data/*.json, made by build.py from the text files in batches/. */
{
const $ = s => document.querySelector(s), root = document.documentElement;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’ʼ]/g, "'").toLowerCase();
const still = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- names and colors ---------- */
// one pigment per band, on light and on dark paper; every one reads as text on its paper.
// Color shows the family of traditions, steps inside a family show the band. Neighbors were measured to stay apart for color-blind readers too.
// To go back to one unrelated color per band, restore this block from checkpoint 25.
const INK = {
  TI: ['#7a1257', '#ef7ed2'], YA: ['#d60772', '#e8bac0'], LT: ['#742a4c', '#dc84ad'], // Turtle Island, Abya Yala, Latin America
  BD: ['#2a7d1c', '#9eec76'], AF: ['#0b4d2e', '#8db97c'], AO: ['#336f60', '#b8f9cb'], // Africa and the Black diaspora
  IR: ['#6a62db', '#e0ccff'], RE: ['#3a1a8c', '#988bff'], CS: ['#5a4fa8', '#c6a6e8'], // Europe before 1800 and its idealists
  GR: ['#8a3a12', '#f5a385'], JW: ['#ad5c0a', '#d17a14'], IS: ['#5c2f36', '#e7d2b9'], WA: ['#97585b', '#bf877c'], // the Mediterranean and West Asia
  IN: ['#624704', '#e2c914'], SA: ['#927000', '#fced93'], SE: ['#6b3f00', '#d6a02a'], // South and Southeast Asia
  BU: ['#a1304e', '#f36a8a'], // Buddhist, across regions
  RU: ['#0278ba', '#00b1cd'], DA: ['#00566e', '#87f1ff'], EA: ['#2a7f86', '#7cc7fc'], // East Asia
  LP: ['#416207', '#97ca43'], AP: ['#5f7183', '#a9bccd'], PH: ['#0f4479', '#5aa5ea'], MA: ['#c80e42', '#e8725f'], ST: ['#0a7a6c', '#6fdcc0'], PS: ['#5a2d50', '#bf99a9'], FQ: ['#9a48b0', '#cf86ef'], // seven modern schools, one color each
};
const ERA = { A: 'Ancient', B: 'Late antique and medieval', C: '1400 to 1800', D: '1800s', E: '1900 to 1980', F: 'Contemporary' };
const BRANCH = { rea: 'Reality (metaphysics)', kno: 'Knowledge (epistemology)', eth: 'Ethics', pol: 'Politics and society', min: 'Mind and self', aes: 'Art and beauty (aesthetics)', lan: 'Language', log: 'Logic', rel: 'Religion', sci: 'Science', his: 'History', cul: 'Culture', gen: 'Gender and sexuality', rac: 'Race and colonialism', edu: 'Education' };
const REGION = { AM: 'Ancient Mediterranean', IW: 'Islamic world', BI: 'Britain and Ireland', FR: 'France', GA: 'German-speaking Europe', IT: 'Italy', IB: 'Spain and Portugal', NL: 'Low Countries and Scandinavia', EE: 'Eastern Europe and Russia', AF: 'Africa', CA: 'Caribbean', NA: 'United States and Canada', TI: 'Turtle Island and the Arctic', MX: 'Mexico', BR: 'Brazil', SC: 'Argentina, Chile, Paraguay and Uruguay', AN: 'The Andes', CC: 'Central America and Spanish Caribbean', WS: 'West Asia', CAS: 'Central Asia', SO: 'South Asia', HI: 'Tibet and the Himalaya', SEA: 'Southeast Asia', CN: 'China', KR: 'Korea', JP: 'Japan' };
// the specific groups that replaced one catch-all mark, in five families; a group shows only once a card has a sourced membership
const GROUPS = [
  ['Race, ethnicity, and nation', { BLK: 'Black', AFL: 'Afro-Latin American', IND: 'Indigenous', LUS: 'Latina, Latino, or Chicana in the United States', AAW: 'Asian, Arab, or Muslim in Europe or North America', JEW: 'Jewish in Christian or Muslim-ruled societies', CST: 'Caste-oppressed' }],
  ['Class and status', { ENS: 'Enslaved or born into slavery', CLS: 'Peasant, artisan, or working-class origins' }],
  ['Colonial and political position', { COL: 'Colonized subject', EXL: 'Exiled or refugee', PUN: 'Imprisoned, censored, or killed for their ideas' }],
  ['Gender and sexuality', { W: 'Women', Q: 'Queer (including trans)' }],
  ['Faith and body', { REL: 'Religious minority or dissenter', DIS: 'Disabled or chronically ill' }],
];
const FACETS = {
  group: ['See one group', Object.fromEntries(GROUPS.flatMap(([, g]) => Object.entries(g))), p => p.tags.map(t => t.replace('?', ''))],
  region: ['Region', { LA: 'Latin America (all)', ...REGION }, p => [p.region, ...(p.tags.includes('LA') ? ['LA'] : []), ...(p.tags.some(t => t.startsWith('MX')) ? ['MX'] : [])]],
  trad: ['School of thought', {}, p => [p.trad]],
  era: ['Era', ERA, p => [p.era]],
  branch: ['Branch', BRANCH, p => p.branches] };
const KIND = { t: ['taught', 'Taught', 'Learned from'], i: ['influenced', 'Influenced', 'Influenced by'], a: ['argued against', 'Argued against', 'Criticized by'], c: ['is compared with', 'Compared with, no contact', 'Compared with, no contact'] };

/* ---------- data ---------- */
const people = [], P = new Map(), M = new Map(), I = new Map(), L = new Map(), S = new Map(), into = new Map(), out = new Map();
let links = [], layout, pal = {}, dark = false;
// every group a card can name under "Position in their world"
const RING = /^(W|Q|BLK|IND|LUS|AAW|JEW|CST|ENS|CLS|COL|EXL|PUN|REL|DIS)\??$/;
// the ring on the map: gender, sexuality, race, ethnicity, nation, slavery, and caste. The other groups show on the card and in the filter only
const ONMAP = /^(W|Q|BLK|IND|LUS|AAW|JEW|CST|ENS)\??$/;
// people who lived before the invasion lived in their own societies: their nation is named, but no ring and no later regional mark is drawn (the filters still find them)
// labels kept while we look for a published source
const NEEDS = { mouffe: ['W'], 'maria-pia-lara': ['W'], rubin: ['W', 'Q'] };
const before = p => p.pos?.IND?.[2] === 'before', isLA = p => p.tags.includes('LA'), ringed = p => p.tags.some(t => ONMAP.test(t) && !(t === 'IND' && before(p)));
const color = p => pal[p.trad];
const shortName = p => p.short || p.name;

/* ---------- theme ---------- */
const probe = document.createElement('i'); probe.hidden = true; document.body.append(probe);
function theme() {
  dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.classList.toggle('dark', dark);
  for (const k in INK) { pal[k] = INK[k][+dark]; root.style.setProperty('--' + k, pal[k]); }
  for (const k of ['panel', 'paper', 'ink', 'muted', 'rule', 'link']) { probe.style.color = `var(--${k})`; pal[k] = getComputedStyle(probe).color; }
  draw();
}
const themeWatch = new MutationObserver(theme); themeWatch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);

/* ---------- the map: size, position, camera ---------- */
const cv = $('#map'), cx = cv.getContext('2d'), box = $('#mapbox'), side = $('#side'), AXIS = 28;
let scale = 1, only = null; // the kind of link chosen in the key: t, i, a, or d for disputed
let W = 0, H = 0, small = false, cam = { k: 1, x: 0, y: 0 }, fly = null, need = false, base = { l: 0, t: 0, w: 1, h: 1 };
const narrow = matchMedia('(max-width:900px)'), sheetOn = () => narrow.matches;
let sheetH = 0; const lift = () => sheetOn() ? sheetH : 0;
function measure() {
  const r = box.getBoundingClientRect(), dpr = scale = Math.min(2, devicePixelRatio || 1);
  if (!r.width) return;
  clear = null; W = r.width; H = r.height; small = W < 620;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const px = small ? 14 : 34; base = { l: px, t: AXIS, w: W - px * 2, h: H - AXIS - (sheetOn() ? heights().intro + 60 : 0) };
  clamp(); draw();
}
const boxWatch = new ResizeObserver(measure); boxWatch.observe(box);
const sx = t => (base.l + t * base.w) * cam.k + cam.x, sy = s => (base.t + s * base.h) * cam.k + cam.y;
function clamp() {
  cam.k = Math.max(1, Math.min(14, cam.k));
  cam.x = Math.max(W - W * cam.k, Math.min(0, cam.x));
  cam.y = Math.max(Math.min(0, H - lift() - (sheetOn() ? 58 : 28) - (base.t + base.h) * cam.k), Math.min(base.t - base.t * cam.k, cam.y));
}
function zoomAt(f, x, y) {
  const k = Math.max(1, Math.min(14, cam.k * f)); f = k / cam.k;
  cam.x = x - (x - cam.x) * f; cam.y = y - (y - cam.y) * f; cam.k = k; clamp(); motion(); draw();
}
function flyTo(to) {
  if (still.matches) { cam = to; clamp(); return draw(); }
  const from = { ...cam }, t0 = performance.now();
  fly = now => {
    const u = Math.min(1, (now - t0) / 480), e = 1 - (1 - u) ** 3;
    cam.k = from.k * (to.k / from.k) ** e;
    const w = to.k === from.k ? e : (cam.k - from.k) / (to.k - from.k);
    cam.x = from.x + (to.x - from.x) * w; cam.y = from.y + (to.y - from.y) * w;
    clamp(); if (u === 1) fly = null;
  };
  draw();
}
const home = () => flyTo({ k: 1, x: 0, y: 0 });
// bring a set of points into the part of the map that the card does not cover
function frame(ids, maxK = 2.6, always) {
  const pts = ids.map(i => layout.points[i]).filter(Boolean); if (!pts.length) return;
  const vh = H - lift() - AXIS - (sheetOn() ? 54 : 0), xs = pts.map(([t]) => base.l + t * base.w), ys = pts.map(([, s]) => base.t + s * base.h);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), mx = small ? 60 : 110, my = small ? 30 : 46;
  const k = Math.max(1, Math.min(maxK, (W - mx * 2) / Math.max(1, x1 - x0), (vh - my * 2) / Math.max(1, y1 - y0)));
  const inView = pts.every(([t, s]) => { const x = sx(t), y = sy(s); return x > 30 && x < W - 30 && y > AXIS + 12 && y < AXIS + vh - 16; });
  if (!always && inView && cam.k <= k * 1.6 && cam.k >= k * .5) return;
  const to = { k, x: W / 2 - (x0 + x1) / 2 * k, y: AXIS + vh / 2 - (y0 + y1) / 2 * k }, m = focus?.main && layout.points[focus.main];
  if (m) {  // if not everyone fits, the person whose card is open stays in view
    const px = (base.l + m[0] * base.w) * k + to.x, py = (base.t + m[1] * base.h) * k + to.y, top = AXIS + (small ? 44 : 48), foot = AXIS + vh - (small ? 22 : 40);
    to.x += Math.max(0, 40 - px) - Math.max(0, px - W + 40); to.y += Math.max(0, top - py) - Math.max(0, py - foot);
  }
  flyTo(to);
}

/* ---------- what is highlighted ---------- */
// focus.on: ids at full strength. focus.lines: links drawn in full. focus.hub: movement at the center.
let focus = null, filter = { group: new Set, region: new Set, trad: new Set, era: new Set, branch: new Set }, matches = null, hover = null, grow = 1, growFrom = 0;
function setFocus(f) { focus = f; layout?.bands.forEach(b => { b.at = undefined; }); if (f && !still.matches) { grow = 0; growFrom = performance.now(); } else grow = 1; draw(); }
const filtering = () => Object.values(filter).some(s => s.size);
function applyFilter() {
  matches = filtering() ? new Set(people.filter(p => Object.entries(filter).every(([k, s]) => !s.size || FACETS[k][2](p).some(v => s.has(v)))).map(p => p.id)) : null;
  const n = Object.values(filter).reduce((a, s) => a + s.size, 0), fc = $('#fcount');
  clear = null; fc.hidden = !n; fc.textContent = n; $('#status').hidden = !matches;
  if (matches) $('#status span').textContent = `${matches.size} of ${people.length} shown`;
  if (W) matches?.size ? frame([...matches], 2.2, true) : home();
  draw();
}
const strength = id => focus?.on ? (focus.on.has(id) ? 1 : .16) : matches ? (matches.has(id) ? 1 : .12) : 1;
let named = 40;  // how many names the whole map shows
const quota = () => named * cam.k ** 1.8;
const live = l => l.a.on && l.b.on && (!matches || !!focus || (matches.has(l.f) && matches.has(l.t)));
const shown = p => focus?.on?.has(p.id) || (matches ? matches.has(p.id) : p.rank < quota());

/* ---------- drawing ---------- */
function draw() { if (!need) { need = true; requestAnimationFrame(paint); } }
const radius = p => (3.2 + 1.3 * Math.sqrt(p.deg)) * (small ? .84 : 1) * Math.min(1.5, .92 + .16 * Math.log2(cam.k + .4));
const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 6.2832); };
// a person: a dot, with a light center for Latin America and a ring for women, queer thinkers, and people set apart by race, ethnicity, nation, slavery, or caste
function town(c, p, x, y, r) {
  c.fillStyle = pal.paper; disc(c, x, y, r + 1.8); c.fill(); c.fillStyle = color(p); disc(c, x, y, r); c.fill();
  if (p.la) { c.fillStyle = pal.paper; disc(c, x, y, r * .4); c.fill(); }
  if (p.ring) { c.strokeStyle = pal.ink; c.lineWidth = 1.2; disc(c, x, y, r + 3); c.stroke(); }
}
// The person whose card is open is drawn as a life: a line from birth to death. Whoever came before arrives near its start;
// whoever came after leaves from it, beside the year of their own birth, so that no two lines share a path.
let docks = null;
function lifeLine() {
  const p = focus?.main && !focus.gen && P.get(focus.main); if (!p) return null;
  return { p, y: p.y, x0: p.x, x1: Math.max(p.x + 30, sx(when(p.died))), r: p.r * 1.25 };
}
function dock() {
  const q = lifeLine(); docks = null; if (!q || !focus.lines?.length) return;
  docks = new Map(); const len = q.x1 - q.x0, sides = [[], []];
  for (const l of focus.lines) { const o = l.f === q.p.id ? l.b : l.a, up = o.y < q.y; sides[+!up].push({ l, o, cot: (o.x - (q.x0 + len * .4)) / Math.max(14, Math.abs(o.y - q.y)) }); }
  for (const s of sides) {
    s.sort((a, b) => a.cot - b.cot); const n = s.length, lo = q.x0 + q.r + 9, hi = q.x1, gap = Math.min(10, (hi - lo) / Math.max(1, n));
    const want = s.map((d, i) => Math.max(lo + i * gap, Math.min(hi - (n - 1 - i) * gap, d.o.x < q.x0 ? lo + i * gap : d.o.x - 12)));
    for (let i = 1; i < n; i++) want[i] = Math.max(want[i], want[i - 1] + gap); for (let i = n - 2; i >= 0; i--) want[i] = Math.min(want[i], want[i + 1] - gap);
    s.forEach((d, i) => docks.set(d.l.id, want[i]));
  }
}
// A link runs with the current of its own school first, then crosses to the other one, so that links between the same schools
// keep together. People born close together are joined by a side curve.
const bandAt = (b, t) => { const n = b.top.length - 1, u = Math.max(0, Math.min(1, t)) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i; return [b.top[i] + (b.top[i + 1] - b.top[i]) * f, b.bottom[i] + (b.bottom[i + 1] - b.bottom[i]) * f]; };
const current = (p, x) => { const [u, v] = bandAt(p.band, ((x - cam.x) / cam.k - base.l) / base.w); return p.y + (sy(u + (v - u) * p.lane) - p.y) * FLOW; };
const FLOW = .85; // how closely a link follows the bend of its school
function bow(a, b, twin) {
  const dx = b.x - a.x, dy = b.y - a.y, w = Math.abs(dx), h = Math.abs(dy), off = twin * 34;
  if (w > h * .5) { const x1 = a.x + dx * .46, x2 = b.x - dx * .46; return [x1, current(a, x1) + off, x2, current(b, x2) + off]; }
  const k = (10 + h * .3) * (twin ? -1 : 1); return [a.x + k, a.y + dy * .12, b.x + k, b.y - dy * .12];
}
const cut = (n, x, y, by) => { const g = Math.hypot(x - n.x, y - n.y) || 1; return [n.x + (x - n.x) / g * by, n.y + (y - n.y) / g * by]; };
function arc(l) {
  const { a, b } = l, at = docks?.get(l.id);
  if (at !== undefined) {  // one end on the life line of the open card's person
    const out = l.f === focus.main, m = out ? a : b, o = out ? b : a, dy = o.y - m.y, dx = o.x - at, s = Math.sign(dy) || 1, far = Math.abs(dx) > Math.abs(dy) * .9;
    const c1 = far ? [at + dx * .3, m.y + dy * .04 + s * 6] : [at + dx * .05, m.y + dy * .42], c2 = far ? [o.x - dx * .42, o.y] : [o.x - dx * .1 - Math.sign(dx || 1) * 4, o.y - dy * .38];
    const [ex, ey] = cut(o, c2[0], c2[1], o.r + (o.ring ? 5 : 3) + (out ? 2.5 : 0)), end = [at, m.y + s * (out ? 1 : 4)];
    const q = out ? [...end, ...c1, ...c2, ex, ey] : [ex, ey, ...c2, ...c1, ...end];
    return { x0: q[0], y0: q[1], x1: q[2], y1: q[3], x2: q[4], y2: q[5], x3: q[6], y3: q[7], d: Math.hypot(dx, dy) * 1.1 };
  }
  const [p, q, r, s] = bow(a, b, l.twin), [x0, y0] = cut(a, p, q, a.r + (a.ring ? 5 : 2)), [x3, y3] = cut(b, r, s, b.r + (b.ring ? 7 : 5));
  return { x0, y0, x1: p, y1: q, x2: r, y2: s, x3, y3, d: Math.hypot(b.x - a.x, b.y - a.y) * 1.08 };
}
const at = (q, u) => { const v = 1 - u, i = v * v * v, j = 3 * v * v * u, k = 3 * v * u * u, m = u * u * u; return [i * q.x0 + j * q.x1 + k * q.x2 + m * q.x3, i * q.y0 + j * q.y1 + k * q.y2 + m * q.y3]; };
// Links read by form, never by color alone. Taught: a double line. Influenced: one plain line. Argued against: a line with bars
// across it, like a fence. An arrow or a last bar says where it goes. A broken line with a question mark: scholars are unsure.
function thread(c, q, kind, col, back, upTo = 1, wide = 1, unsure = false, air = true) {
  const n = Math.max(14, Math.round(q.d / 6)), end = Math.max(1, Math.round(n * upTo)), pts = [];
  for (let i = 0; i <= end; i++) pts.push(at(q, i / n));
  const [ex, ey] = pts[end], [px, py] = pts[Math.max(0, end - 2)], g = Math.hypot(ex - px, ey - py) || 1, ux = (ex - px) / g, uy = (ey - py) / g;
  const line = (w, s, dash) => { c.setLineDash(dash || []); c.lineCap = dash && dash[0] > 1 ? 'butt' : 'round'; c.lineWidth = w; c.strokeStyle = s; c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); c.setLineDash([]); };
  const gaps = unsure ? [9 * wide, 6 * wide] : null; c.lineJoin = 'round'; c.fillStyle = col;
  if (air) line((kind === 't' ? 8 : 5) * wide, back);  // a little air around the line where it crosses others
  if (kind === 't') {
    line(4.6 * wide, col, gaps); line(1.9 * wide, back);
    c.beginPath(); c.moveTo(ex + ux * 3, ey + uy * 3); c.lineTo(ex - ux * 9 - uy * 5.4, ey - uy * 9 + ux * 5.4); c.lineTo(ex - ux * 9 + uy * 5.4, ey - uy * 9 - ux * 5.4); c.closePath(); c.fill();
  } else if (kind === 'i') {
    line(1.6 * wide, col, gaps); c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = 1.7 * wide; c.beginPath(); c.moveTo(ex - ux * 7 - uy * 4.4, ey - uy * 7 + ux * 4.4); c.lineTo(ex + ux * 1.5, ey + uy * 1.5); c.lineTo(ex - ux * 7 + uy * 4.4, ey - uy * 7 - ux * 4.4); c.stroke();
  } else if (kind === 'c') {  // a comparison: no contact is documented, so a dotted line with no arrow
    line(2.8 * wide, col, [.1, 6 * wide]); c.lineCap = 'butt';
  } else {
    line(1.4 * wide, col, gaps); line(7 * wide, col, [1.5 * wide, 8.5 * wide]);
    c.strokeStyle = col; c.lineCap = 'butt'; c.lineWidth = 2.8 * wide; c.beginPath(); c.moveTo(ex - uy * 7, ey + ux * 7); c.lineTo(ex + uy * 7, ey - ux * 7); c.stroke();
  }
  if (unsure && upTo === 1) { const [x, y] = at(q, .5); c.fillStyle = back; disc(c, x, y, 7.5); c.fill(); c.fillStyle = col; c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x, y + .5); c.textAlign = 'left'; }
}
const width = new Map();
function textWidth(font, s) { const k = font + s; let w = width.get(k); if (w === undefined) { cx.font = font; width.set(k, w = cx.measureText(s).width); } return w; }
const FONT = "'Encode Sans Semi Condensed','Segoe UI',sans-serif", DISPLAY = "'Piazzolla','Iowan Old Style',Georgia,serif";
let lastPaint = 0, tapBoxes = [], hubBoxes = [], bandBoxes = [], noteBoxes = [], moving = false, rest = 0;
function motion() { moving = true; clearTimeout(rest); rest = setTimeout(() => { moving = false; draw(); }, 130); }
// position of any year on the time axis
function when(y) { const s = layout.span, i = Math.max(0, Math.min(s.length - 2, Math.floor((y - s[0][0]) / 10))), u = (y - s[i][0]) / 10; return Math.min(1.02, s[i][1] + (s[i + 1][1] - s[i][1]) * u); }
// years on the axis: centuries first, then as many decades as there is room for
function years() {
  const got = [], first = layout.span[0][0], last = layout.span[layout.span.length - 1][0], all = []; for (let y = Math.ceil(first / 10) * 10; y <= Math.min(2000, last); y += 10) if (y) all.push(y);
  const grade = y => y % 200 === 0 ? 0 : y % 100 === 0 ? 1 : y % 50 === 0 ? 2 : y % 20 === 0 ? 3 : 4;
  for (const y of all.sort((a, b) => grade(a) - grade(b) || b - a)) { const x = Math.round(sx(when(y))) + .5; if (x < 44 || x > W - 24) continue; if (got.every(g => Math.abs(g[1] - x) > (y < 0 || g[0] < 0 ? 74 : 52))) got.push([y, x]); }
  return got.sort((a, b) => a[1] - b[1]);
}
function paint(now) {
  need = false; const began = performance.now();
  if (!layout || !W) return;
  if (fly) { fly(now); motion(); draw(); }
  if (grow < 1) { grow = Math.min(1, (performance.now() - growFrom) / 420); draw(); }
  const c = cx, calm = focus?.on || matches; c.clearRect(0, 0, W, H);
  // schools of thought: white paper with color only along the borders, the way engraved maps were colored by hand
  const n = layout.bands[0].top.length - 1, i0 = Math.max(0, Math.floor((((0 - cam.x) / cam.k - base.l) / base.w) * n) - 1), i1 = Math.min(n, Math.ceil((((W - cam.x) / cam.k - base.l) / base.w) * n) + 1);
  const T = (small ? 17 : 25) * (1 + .12 * Math.log2(cam.k)), soft = focus?.on ? .8 : 1;
  layout.bands.forEach((b, j) => {
    const p = new Path2D(), top = i => j ? sy(b.top[i]) : -80, bot = i => j < layout.bands.length - 1 ? sy(b.bottom[i]) : H + 80;
    let y = top(i0); p.moveTo(-80, y); for (let i = i0; i <= i1; i++) p.lineTo(sx(i / n), y = top(i)); p.lineTo(W + 80, y);
    p.lineTo(W + 80, y = bot(i1)); for (let i = i1; i >= i0; i--) p.lineTo(sx(i / n), y = bot(i)); p.lineTo(-80, y); p.closePath();
    c.save(); c.clip(p); c.strokeStyle = c.fillStyle = pal[b.id]; c.lineJoin = 'round'; c.globalAlpha = (dark ? .05 : .016) * soft; c.fill(p);
    for (const [w, a] of [[.86, .085], [.4, .17]]) { c.globalAlpha = a * soft * (dark ? 1.25 : 1); c.lineWidth = T * w; c.stroke(p); }
    c.globalAlpha = .9; c.lineWidth = 1.5; c.stroke(p); c.restore();
  });
  // years
  const ticks = years(); c.strokeStyle = pal.ink; c.globalAlpha = .085; c.lineWidth = 1; c.beginPath(); for (const [, x] of ticks) { c.moveTo(x, AXIS); c.lineTo(x, H); } c.stroke(); c.globalAlpha = 1;
  for (const p of people) { const [t, s] = layout.points[p.id]; p.x = sx(t); p.y = sy(s); p.r = radius(p); p.on = shown(p); }
  dock();
  // every link between named people, drawn fine, in the same three forms as when it is chosen
  let room = moving ? 320 : 1e9, crowd = 0; const fine = new Map(); // fewer fine lines while the map is in motion
  for (const l of links) {
    const { a, b } = l; if (!live(l) || (a.x < 0 && b.x < 0) || (a.x > W && b.x > W) || (a.y < 0 && b.y < 0) || (a.y > H && b.y > H)) continue; if (!room--) break; crowd++;
    const seen = p => p.x > 0 && p.x < W && p.y > AXIS && p.y < H, key = l.k + (l.d ? '?' : '-') + (seen(a) || seen(b) ? 'n' : 'p'); let p = fine.get(key); if (!p) fine.set(key, p = new Path2D()); const q = bow(a, b, l.twin);
    if (l.k === 't') { const g = Math.hypot(b.x - a.x, b.y - a.y) || 1, ox = -(b.y - a.y) / g * 1.25, oy = (b.x - a.x) / g * 1.25; for (const m of [1, -1]) { p.moveTo(a.x + ox * m, a.y + oy * m); p.bezierCurveTo(q[0] + ox * m, q[1] + oy * m, q[2] + ox * m, q[3] + oy * m, b.x + ox * m, b.y + oy * m); } }
    else { p.moveTo(a.x, a.y); p.bezierCurveTo(q[0], q[1], q[2], q[3], b.x, b.y); }
  }
  // the more lines there are in view, the lighter each one is drawn
  const forms = only || crowd < 260, deep = matches && !focus?.on ? .5 : calm ? .1 : .17 * Math.min(1, Math.max(.4, Math.sqrt(6e-4 * W * H / crowd))), ink = (p, w, a, dash) => { c.globalAlpha = a; c.lineWidth = w; c.setLineDash(dash || []); c.stroke(p); };
  const chosen = k => only === 'd' ? k[1] === '?' : k[0] === only;
  for (const [k, p] of [...fine].sort((x, y) => chosen(x[0]) - chosen(y[0]))) {
    const mine = only && chosen(k), gaps = k[0] === 'c' ? [1.5, 4] : k[1] === '?' ? [6, 4] : null, a = (only ? mine ? Math.min(.62, deep * 3.4) : deep * .4 : deep) * (k[2] === 'p' ? .5 : 1);
    c.strokeStyle = pal.ink; ink(p, mine ? 1.15 : .8, a, gaps);
    if (k[0] === 'a' && !moving && forms && (mine || !only)) ink(p, 4.4, a, [.9, 13]);
  }
  c.setLineDash([]); c.globalAlpha = 1;
  // movement spokes
  if (focus?.hub) { const [t, s] = layout.points[focus.hub], x = sx(t), y = sy(s); c.strokeStyle = pal.ink; c.globalAlpha = .5; c.lineWidth = 1.2; c.beginPath(); for (const i of focus.on) { const p = P.get(i); c.moveTo(x, y); c.lineTo(x + (p.x - x) * grow, y + (p.y - y) * grow); } c.stroke(); c.globalAlpha = 1; }
  // the chosen links
  const lines = focus?.lines || [], life = lifeLine();
  for (const l of lines) thread(c, arc(l), l.k, color(l.a), pal.paper, grow, lines.length > 45 ? .8 : 1, l.d);
  if (hover?.link) thread(c, arc(hover.link), hover.link.k, color(hover.link.a), pal.paper, 1, lines.includes(hover.link) ? 1.5 : 1, hover.link.d);
  // points
  const placed = keepClear();
  if (life) { const x = life.x0 + (life.x1 - life.x0) * grow; c.strokeStyle = color(life.p); c.lineWidth = 4; c.lineCap = 'butt'; c.beginPath(); c.moveTo(life.x0, life.y); c.lineTo(x, life.y); c.moveTo(x, life.y - 6); c.lineTo(x, life.y + 6); c.stroke(); placed.push([life.x0, life.y - 4, life.x1 + 3, life.y + 4, 'life']); }
  for (const p of people) {
    if (p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) continue;
    const a = strength(p.id), big = p.id === focus?.main ? 1.25 : hover?.person === p ? 1.15 : 1;
    if (!p.on) { c.globalAlpha = .6 * a; c.fillStyle = color(p); disc(c, p.x, p.y, 2.1); c.fill(); continue; }
    c.globalAlpha = a < 1 ? Math.max(a * 1.4, .24) : 1; town(c, p, p.x, p.y, p.r * big);
    if (a === 1) placed.push([p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r, p.id]);
  }
  c.globalAlpha = 1; labels(c, placed, life);
  // the chosen links run on across a school's name, as roads run across the name of a region on a map
  if (life && lines.length && bandBoxes.length && !moving) { c.save(); const under = new Path2D(); for (const b of bandBoxes) under.rect(b[0] - 3, b[1] - 3, b[2] - b[0] + 6, b[3] - b[1] + 6); c.clip(under); for (const l of lines) thread(c, arc(l), l.k, color(l.a), pal.paper, grow, lines.length > 45 ? .8 : 1, l.d, false); c.restore(); c.textBaseline = 'alphabetic'; }
  // the time axis, with the life span of the person whose card is open
  c.fillStyle = pal.panel; c.fillRect(0, 0, W, AXIS); c.fillStyle = pal.rule; c.fillRect(0, AXIS - 1, W, 1);
  const main = focus?.main && P.get(focus.main);
  if (main) { c.fillStyle = color(main); const x = sx(when(main.born)); c.fillRect(x, AXIS - 5, Math.max(4, sx(when(main.died)) - x), 5); }
  c.font = `500 13px ${FONT}`; c.textBaseline = 'alphabetic'; c.fillStyle = pal.muted; c.textAlign = 'left'; c.fillText('Born', 6, 18); c.textAlign = 'center'; const edge = 6 + textWidth(c.font, 'Born') + 9, marks = ticks.map(([y, x]) => { const t = y < 0 ? -y + ' BCE' : String(y), half = textWidth(c.font, t) / 2; return { t, half, x: Math.max(x, edge + half), moved: x < edge + half, off: x + half <= edge }; }).filter(m => !m.off); marks.forEach((m, i) => { const next = marks[i + 1]; if (!(m.moved && next && next.x - next.half < m.x + m.half + 8)) c.fillText(m.t, m.x, 18); });
  lastPaint = performance.now() - began;
}
let clear = null;
function keepClear() {
  if (clear) return clear.slice();
  const r = box.getBoundingClientRect(), a = [...box.querySelectorAll('.zoom,.status:not([hidden])')].map(e => { const b = e.getBoundingClientRect(); return [b.left - r.left - 6, b.top - r.top - 4, b.right - r.left + 6, b.bottom - r.top + 4, '']; });
  a.push([0, 0, W, AXIS, '']); if (sheetOn()) a.push([0, H - lift(), W, H, '']); return (clear = a).slice();
}
const AROUND = [[0, 0], [0, -20], [0, 20], [0, -38], [0, 38], [-50, 0], [50, 0], [-50, 26], [50, -26], [50, 26], [-50, -26], [-76, 0], [76, 0], [-76, 20], [76, -20], [76, 20], [-76, -20], [0, 54], [0, -54]]; // where the name of a movement may go
// break a reason into lines of a given width
function wrap(font, s, w) { const out = []; let l = ''; for (const x of s.split(' ')) { const t = l ? l + ' ' + x : x; if (l && textWidth(font, t) > w) { out.push(l); l = x; } else l = t; } out.push(l); return out; }
const over = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
function labels(c, fixed, life) {
  tapBoxes = []; hubBoxes = []; bandBoxes = []; noteBoxes = [];
  // Labels are placed first and drawn at the end. Each has a list of places to try. When the map is at rest, a label that finds
  // no room may ask a neighbor or two to step aside.
  const floor = H - lift() - 4, set = [], inside = b => b[0] > 3 && b[2] < W - 3 && b[1] > 2 && b[3] < H - 2;
  const clash = (b, own, but) => { const out = []; for (const q of set) if (q !== but && q.boxes.some(x => over(b, x))) out.push(q); return out; };
  const open = (b, own) => inside(b) && !fixed.some(o => o[4] !== own && over(b, o));
  const free = (b, own, but) => open(b, own) && !clash(b, own, but).length;
  const seat = (it, spot) => { it.boxes = [spot.box]; it.spot = spot; if (!set.includes(it)) set.push(it); };
  const place = (it, but) => { for (const s of it.spots()) if (free(s.box, it.own, but)) { seat(it, s); return true; } return false; };
  const squeeze = it => {
    for (const s of it.spots()) {
      if (!open(s.box, it.own)) continue; const asked = clash(s.box, it.own); if (asked.length > 2 || asked.some(a => !a.spots || a.firm)) continue;
      const was = asked.map(a => a.spot), guest = { boxes: [s.box] }; set.push(guest);
      const moved = asked.every(a => { const x = a.spots().find(x => x !== a.spot && !over(x.box, s.box) && free(x.box, a.own, a)); if (x) seat(a, x); return x; });
      set.splice(set.indexOf(guest), 1); if (moved) { seat(it, s); return true; } asked.forEach((a, i) => seat(a, was[i]));
    }
    return false;
  };
  const put = (txt, x, y, font, fill, halo = 3.6) => { c.font = font; c.lineJoin = 'round'; c.lineWidth = halo; c.strokeStyle = pal.paper; c.strokeText(txt, x, y); c.fillStyle = fill; c.fillText(txt, x, y); };
  const n = layout.bands[0].top.length - 1, step = base.w * cam.k / n;
  // the open card's person before anything else: the name in full, on the line of the life
  if (life) {
    const { p } = life, fs = small ? 19 : 23, font = `650 ${fs}px ${DISPLAY}`, df = `500 ${small ? 13 : 14}px ${FONT}`, d = p.dates.replace(/^b\. /, 'born ').replace(/;.*/, ''), w = textWidth(font, shortName(p)), dw = textWidth(df, d), h = fs + 5, up = life.y - (p.ring ? 13 : 9) - h > AXIS + 2;
    const wide = w + 9 + dw, x = Math.max(8, Math.min(W - 10 - wide, life.x0 + 4)), y = up ? life.y - (p.ring ? 12 : 8) - h : life.y + (p.ring ? 12 : 8), b = [x - 3, y, x + wide + 3, y + h];
    set.push({ boxes: [b], firm: true, draw: () => { put(shortName(p), x, y + h / 2, font, color(p), 5); put(d, x + w + 9, y + h / 2 + 2, df, pal.ink, 4); } }); tapBoxes.push([...b, p]);
  }
  const names = people.filter(p => p.on && p.id !== life?.p.id && strength(p.id) === 1 && p.x > -20 && p.x < W + 20 && p.y > 0 && p.y < H).sort((a, b) => (b.id === focus?.main) - (a.id === focus?.main) || a.rank - b.rank);
  const person = p => {
    const main = p.id === focus?.main, top = p.rank < 14, fs = (small ? 13 : 13.4) + (main ? 2.4 : top ? 1.2 : 0), font = `${main || top ? 700 : 500} ${fs}px ${FONT}`, gen = focus?.gen?.get(p.id);
    let list; const it = { p, own: p.id, draw() { const [x, y, x1, y1] = it.boxes[0]; put(it.spot.txt, x + 2, (y + y1) / 2 + .5, font, pal.ink); }, spots() {
      if (list) return list; list = [];
      const stay = moving && p.spot !== undefined && p.said;  // while the map moves, a name is tried only where it stood
      // the full name if there is room, else the family name; on a phone the family name first, except for the best connected
      for (const call of main || !p.fam ? [shortName(p)] : small && !focus && p.rank > 11 ? [p.fam, shortName(p)] : [shortName(p), p.fam]) {
        if (stay && call !== p.said) continue; const txt = call + (gen ? ` (${gen})` : ''), w = textWidth(font, txt), h = main ? 21 : 16, r = p.r * (main ? 1.25 : 1) + (p.ring ? 6 : 4), { x, y } = p, q = r * .7;
        for (const [i, [a, b]] of [[x + r, y - h / 2], [x - r - w, y - h / 2], [x - w / 2, y + r - 1], [x - w / 2, y - r - h + 1], [x + q, y + q], [x + q, y - q - h], [x - q - w, y + q], [x - q - w, y - q - h], [x - w * .25, y + r - 1], [x - w * .75, y + r - 1], [x - w * .25, y - r - h + 1], [x - w * .75, y - r - h + 1]].entries()) list.push({ txt, i, box: [a - 2, b, a + w + 2, b + h] });
      }
      // a name should not stand nearer to someone else's dot than to its own: such places come last
      const gap = (b, q) => Math.hypot(Math.max(b[0] - q.x, 0, q.x - b[2]), Math.max(b[1] - q.y, 0, q.y - b[3])) - q.r, near = moving ? [] : names.filter(q => q !== p && Math.abs(q.x - p.x) < 190 && Math.abs(q.y - p.y) < 64);
      if (!moving) { for (const s of list) s.amb = near.some(q => gap(s.box, q) < gap(s.box, p) + 3) ? 1 : 0; list.sort((a, b) => a.amb - b.amb); }  // while the map moves, names keep their places
      const k = list.findIndex(s => s.i === p.spot && !s.amb && s.txt.startsWith(p.said || '\n')); if (k > 0) list.unshift(...list.splice(k, 1)); // stay where it stood
      return list;
    } }; return it;
  };
  // names of schools run along their bands, like the names of rivers; close up, where a band fills the view, they stand level
  const bf = small ? 14.5 : 17, bfont = `600 ${bf}px ${DISPLAY}`, air = small ? .2 : .5, said = new Set, LANES = [.5, .3, .7, .14, .86];
  const named = new Set, nameSchools = again => {
    const track = []; if (life && !moving) for (const l of focus.lines || []) { const q = arc(l), m = Math.max(4, Math.round(q.d / 12)); for (let i = 0; i <= m; i++) track.push(at(q, i / m)); }
    const crossed = boxes => { if (!track.length) return 0; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of boxes) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[2]); y1 = Math.max(y1, q[3]); } let n = 0; for (const [x, y] of track) if (x > x0 - 4 && x < x1 + 4 && y > y0 - 4 && y < y1 + 4 && boxes.some(q => x > q[0] - 4 && x < q[2] + 4 && y > q[1] - 4 && y < q[3] + 4)) n++; return n; };
    const a = Math.max(0, Math.ceil((8 - cam.x - base.l * cam.k) / step)), z = Math.min(n, Math.floor((W - 8 - cam.x - base.l * cam.k) / step)), hop = Math.max(1, Math.round((z - a) / 40));
    for (const b of layout.bands) {
      if (named.has(b.id)) continue; const s = S.get(b.id), own = 'school-' + b.id; let best = null; const mid = (i, f) => { const t = sy(b.top[i]), u = sy(b.bottom[i]); return [sx(i / n), t + (u - t) * f]; };
      if (!b.top.slice(a, z + 1).some((t, i) => sy(b.bottom[a + i]) - sy(t) > bf && sy(b.bottom[a + i]) > AXIS && sy(t) < floor)) { b.at = undefined; continue; }
      for (const txt of new Set([s.short, s.short.split(',')[0]])) {
        const w = [...txt].reduce((t, ch) => t + textWidth(bfont, ch) + air, 0);
        const test = (i, f) => {
          const pts = [mid(i, f)], boxes = []; let run = 0, tight = 1e9, steep = 0;
          for (let j = i; run < w + 4; j++) {
            if (j + 1 > z) return null; const p = pts[pts.length - 1], q = mid(j + 1, f), g = Math.hypot(q[0] - p[0], q[1] - p[1]); run += g; pts.push(q);
            tight = Math.min(tight, (sy(b.bottom[j + 1]) - sy(b.top[j + 1])) * 2 * Math.min(f, 1 - f)); steep = Math.max(steep, Math.abs((q[1] - p[1]) / (q[0] - p[0])));
            if (tight < bf * 1.12 || steep > 1.5 || q[1] < AXIS + bf * .7 || q[1] > floor - bf * .6) return null;
            for (let m = 0, k = Math.ceil(g / 18); m < k; m++) { const x = p[0] + (q[0] - p[0]) * (m + .5) / k, y = p[1] + (q[1] - p[1]) * (m + .5) / k; boxes.push([x - 10, y - bf * .53, x + 10, y + bf * .53]); }
          }
          if (boxes.some(q => !free(q, own))) return null;
          let crowd = 0; for (const p of names) if (p.x > pts[0][0] - 60 && p.x < pts[pts.length - 1][0] + 60 && boxes.some(q => p.x > q[0] - 46 && p.x < q[2] + 46 && p.y > q[1] - 9 && p.y < q[3] + 9)) crowd++;  // leave the names of people their room
          return { i, f, pts, boxes, txt, score: Math.min(tight, 90) - steep * 34 - crowd * 16 - crossed(boxes) * 45 - Math.abs((pts[0][0] + pts[pts.length - 1][0]) / 2 - W * .5) * .03 };
        };
        if (b.at !== undefined && b.said === txt && b.at >= a) { best = test(b.at, b.lane); if (best && crossed(best.boxes)) best = null; }  // stay in place while the map moves
        if (!best && b.lv?.txt === txt) { const x = sx(b.lv.i / n) + 4, y = sy(b.top[b.lv.i]) + b.lv.dy, q = [x, y, x + w, y + bf + 3]; if (y > AXIS + 2 && q[3] < floor && free(q, own) && !crossed([q])) best = { i: undefined, lv: b.lv, pts: [[x, y + bf / 2 + 1], [x + w + 9, y + bf / 2 + 1]], boxes: [q], txt }; }
        if (!best && moving) continue;  // the search for a new place waits until the map rests
        for (const f of LANES) { if (best) break; for (let i = a; i < z; i += hop) { const t = test(i, f); if (t && (!best || t.score > best.score)) best = t; } }
        if (!best) {  // level, in any free corner of the band
          const span = Math.ceil(w / step), last = Math.min(n - span, Math.floor((W - 8 - w - cam.x - base.l * cam.k) / step)), stride = Math.max(1, Math.ceil((last - a) / (again ? 120 : 40)));
          for (let i = a; i <= last && !best; i += stride) {
            let t = AXIS + 2, u = floor; for (let j = i; j <= i + span; j++) { t = Math.max(t, sy(b.top[j])); u = Math.min(u, sy(b.bottom[j])); } if (u - t < bf + 3) continue;
            for (let y = t + 2; y < u - bf - 3 && !best; y += again ? 5 : 11) { const x = sx(i / n) + 4, q = [x, y, x + w, y + bf + 3]; if (free(q, own) && !crossed([q])) best = { i: undefined, lv: { i, dy: y - sy(b.top[i]), txt }, pts: [[x, y + bf / 2 + 1], [x + w + 9, y + bf / 2 + 1]], boxes: [q], txt }; }
          }
        }
        if (best) break;
      }
      if (!best) { if (!moving) b.at = b.lv = undefined; continue; }
      named.add(b.id); b.lv = best.lv; b.at = best.i; b.lane = best.f; b.said = best.txt; said.add(best.txt); for (const q of best.boxes) bandBoxes.push([...q, s]);
      set.push({ boxes: best.boxes, firm: true, draw() {
        // the name is drawn once and kept as a small picture for as long as the zoom stays the same
        const { pts } = best, lit = hover?.school === s, key = [best.txt, cam.k, best.i, best.f, pts.length, dark, lit, bf, scale].join('|'), snap = v => Math.round(v * scale) / scale;
        if (b.pic?.key !== key) {
          const glyphs = []; let d = 2, seg = 0, gone = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
          const spot = d => { let g; while (seg < pts.length - 2 && gone + (g = Math.hypot(pts[seg + 1][0] - pts[seg][0], pts[seg + 1][1] - pts[seg][1])) < d) { gone += g; seg++; } const [p, q] = [pts[seg], pts[seg + 1]], h = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = (d - gone) / h; return [p[0] + (q[0] - p[0]) * u - pts[0][0], p[1] + (q[1] - p[1]) * u - pts[0][1], Math.atan2(q[1] - p[1], q[0] - p[0])]; };
          for (const ch of best.txt) { const w = textWidth(bfont, ch), g = [ch, ...spot(d + w / 2)]; glyphs.push(g); d += w + air; x0 = Math.min(x0, g[1]); y0 = Math.min(y0, g[2]); x1 = Math.max(x1, g[1]); y1 = Math.max(y1, g[2]); }
          const m = bf + 8, pic = document.createElement('canvas'); pic.width = Math.ceil((x1 - x0 + 2 * m) * scale); pic.height = Math.ceil((y1 - y0 + 2 * m) * scale);
          const g = pic.getContext('2d'); g.scale(scale, scale); g.translate(m - x0, m - y0); g.font = bfont; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
          for (const pass of [0, 1]) for (const [ch, x, y, r] of glyphs) { g.save(); g.translate(x, y); g.rotate(r); if (pass) { g.fillStyle = pal[b.id]; g.fillText(ch, 0, 1); if (lit) g.fillRect(-6, bf * .5, 12, 1.5); } else { g.strokeStyle = pal.paper; g.lineWidth = 4.5; g.strokeText(ch, 0, 1); } g.restore(); }
          b.pic = { key, pic, dx: x0 - m, dy: y0 - m, w: pic.width / scale, h: pic.height / scale };
        }
        c.drawImage(b.pic.pic, snap(pts[0][0] + b.pic.dx), snap(pts[0][1] + b.pic.dy), b.pic.w, b.pic.h);
      } });
    }
  };
  const late = cam.k >= 6; if (!life && !late) nameSchools();
  // the best connected and the Latin Americans among the first forty, before the movements take the room
  const all = focus?.on || matches, early = (p, i) => all || i < (small ? 12 : 14) || (p.rank < named && (p.la || p.lead)), wait = [], add = it => { if (!place(it)) wait.push(it); return it; };
  const said1 = names.filter(early).map(p => add(person(p)));
  const within = (id, px, py) => { const b = layout.bands.find(b => b.id === id), i = Math.max(0, Math.min(n, Math.round((px - cam.x - base.l * cam.k) / step))); return !b || (py > sy(b.top[i]) && py < sy(b.bottom[i])); };
  const hubs = !focus ? (matches ? [] : [...M.values()]) : focus.hub ? [M.get(focus.hub)] : [], mf = small ? 13.5 : 15, font = `italic 500 ${mf}px ${DISPLAY}`;
  const movement = m => {
    const [t, s] = layout.points[m.id], x = sx(t), y = sy(s), rows = m.rows, w = Math.max(...rows.map(r => textWidth(font, r))), h = rows.length * (mf + 1); let list;
    const it = { m, own: m.id, draw() { const [x0, y0, x1] = it.boxes[0], lit = hover?.hub === m || focus?.hub === m.id; rows.forEach((r, i) => { const w = textWidth(font, r), rx = (x0 + x1 - w) / 2, ry = y0 + (i + .5) * (mf + 1); put(r, rx, ry, font, lit ? pal.link : pal.muted); if (lit) { c.fillStyle = pal.link; c.fillRect(rx, ry + mf * .52, w, 1.5); } }); },
      spots() { return list ||= [...AROUND.slice(0, small ? 11 : 19), ...AROUND.slice(0, 9).map(o => [...o, 1])].filter(([ox, oy, stray]) => stray || within(m.school, x + ox, y + oy)).map(([ox, oy]) => ({ box: [x - w / 2 + ox - 3, y - h / 2 + oy, x + w / 2 + ox + 3, y + h / 2 + oy] })); } }; return it;  // first inside its own band, then near it
  };
  const moves = hubs.filter(m => focus || !(m.same || said.has(m.rows.join(' ')))).map(m => add(movement(m))), said2 = names.filter((p, i) => !early(p, i)).map(p => add(person(p)));
  if (!moving) wait.filter(it => !place(it)).forEach(squeeze);
  for (const it of [...said1, ...said2]) if (it.boxes) { it.p.spot = it.spot.i; it.p.said = it.spot.txt.replace(/ \(\d+\)$/, ''); tapBoxes.push([...it.boxes[0], it.p]); }
  for (const it of moves) if (it.boxes) hubBoxes.push([...it.boxes[0], it.m]);
  // why each line is there: the reason stands beside the name it leads to, wherever the map has room
  if (life && !small && !moving && grow === 1) {
    const nf = `500 13px ${DISPLAY}`, lh = 15.5, track = []; for (const l of focus.lines) { const q = arc(l), m = Math.max(4, Math.round(q.d / 9)); for (let i = 0; i <= m; i++) track.push(at(q, i / m)); }
    for (const l of [...focus.lines].sort((a, b) => a.r.length - b.r.length)) {
      const o = l.f === life.p.id ? l.b : l.a, nb = tapBoxes.find(b => b[4] === o); if (!nb) continue; const right = nb[0] > o.x - 4, seats = [];
      for (const w of [178, 220, 148]) { const rows = wrap(nf, l.r, w), rw = Math.max(...rows.map(r => textWidth(nf, r))), h = rows.length * lh + 2, x = right ? nb[0] + 2 : nb[2] - 2 - rw; for (const [a, b] of [[x, nb[3] - 1], [x, nb[1] - h + 1], [right ? nb[2] + 8 : nb[0] - 8 - rw, nb[1] + 1], [right ? nb[2] + 8 : nb[0] - 8 - rw, nb[3] - h - 1]]) seats.push([rows, [a - 3, b, a + rw + 3, b + h]]); }
      let s = null, least = 1e9; for (const q of seats) { const b = q[1]; if (b[3] >= floor || !free(b, 'why')) continue; const cost = track.reduce((n, [x, y]) => n + (x > b[0] && x < b[2] && y > b[1] && y < b[3]), 0); if (cost < least) { least = cost; s = q; } if (!cost) break; } if (!s || least > 14) continue; const [rows, b] = s;
      noteBoxes.push([...b, l]); set.push({ boxes: [b], firm: true, draw() { rows.forEach((r, i) => put(r, b[0] + 3, b[1] + lh * (i + .5) + 1, nf, hover?.link === l ? pal.link : pal.muted, 4)); } });
    }
  }
  if (life || late) nameSchools(); if (!moving) nameSchools(true);
  c.textBaseline = 'middle'; c.textAlign = 'left'; for (const it of set) it.draw();
}

/* ---------- touching the map ---------- */
const inBox = (b, x, y, m) => x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m;
function hit(x, y, touch) {
  if (y < AXIS) return null;
  let best = null, bd = touch ? 24 : 11;
  for (const p of people) { const live = p.on && strength(p.id) === 1, d = Math.hypot(p.x - x, p.y - y) - (live ? p.r : 0) + (live ? 0 : touch ? 12 : 5); if (d < bd) { bd = d; best = p; } }
  const onName = [tapBoxes, hubBoxes, bandBoxes].some(s => s.some(b => inBox(b, x, y, 0)));  // a name under the finger beats a dot beside it
  if (best && bd < (onName ? 1 : touch ? 9 : 4)) return { person: best };
  for (const pad of [0, touch ? 6 : 1]) {  // the name the finger is on comes before a name it only comes close to
    for (const [kind, set] of [['person', tapBoxes], ['hub', hubBoxes], ['school', bandBoxes], ['link', noteBoxes]]) { const b = set.find(b => inBox(b, x, y, pad)); if (b) return { [kind]: b[4] }; }
  }
  let link = null, ld = touch ? 12 : 7; const pool = focus?.lines?.length ? focus.lines : focus ? [] : links;
  for (const l of pool) { if (!live(l) || Math.max(l.a.x, l.b.x) + 60 < x || Math.min(l.a.x, l.b.x) - 60 > x) continue; const c = arc(l); for (let i = 0, p0 = at(c, 0); i < 14; i++) { const p1 = at(c, (i + 1) / 14), dx = p1[0] - p0[0], dy = p1[1] - p0[1], u = Math.max(0, Math.min(1, ((x - p0[0]) * dx + (y - p0[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(p0[0] + u * dx - x, p0[1] + u * dy - y); if (d < ld) { ld = d; link = l; } p0 = p1; } }
  return link ? { link } : best ? { person: best } : null;
}
const fingers = new Map(); let moved = 0, pinch = null, vel = null, glide = 0;
const spot = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => { const p = spot(e); try { cv.setPointerCapture(e.pointerId); } catch {} fingers.set(e.pointerId, p); fly = null; cancelAnimationFrame(glide); if (fingers.size === 1) { moved = 0; vel = [0, 0, e.timeStamp]; } else moved = 99; pinch = null; tip(); });
cv.addEventListener('pointermove', e => {
  const p = spot(e), was = fingers.get(e.pointerId);
  if (!was) { if (e.pointerType !== 'touch') { const h = hit(...p, false); if (h?.person !== hover?.person || h?.hub !== hover?.hub || h?.school !== hover?.school || h?.link !== hover?.link) { hover = h; draw(); } cv.classList.toggle('over', !!h); tip(h, p); } return; }
  fingers.set(e.pointerId, p);
  if (fingers.size === 1) {
    const dx = p[0] - was[0], dy = p[1] - was[1]; moved += Math.hypot(dx, dy); if (moved < (e.pointerType === 'touch' ? 8 : 4)) return;
    cam.x += dx; cam.y += dy; clamp(); motion(); draw(); cv.classList.add('drag');
    const dt = Math.max(1, e.timeStamp - vel[2]); vel = [vel[0] * .6 + dx / dt * .4, vel[1] * .6 + dy / dt * .4, e.timeStamp];
  } else {
    const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (pinch) { cam.x += m[0] - pinch.m[0]; cam.y += m[1] - pinch.m[1]; zoomAt(d / pinch.d, ...m); } pinch = { d, m };
  }
});
function up(e) {
  const p = fingers.get(e.pointerId); if (!p) return; fingers.delete(e.pointerId); pinch = null; cv.classList.remove('drag');
  if (fingers.size) return;
  const touch = e.pointerType === 'touch';
  if (e.type === 'pointerup' && moved < (touch ? 8 : 4)) { const h = hit(...p, touch); if (h?.person) go(h.person.id); else if (h?.hub) go('movement-' + h.hub.id); else if (h?.school) go('school-' + h.school.id); else if (h?.link) go('link-' + h.link.id); else if (focus) go('start'); }
  else if (touch && moved < 90000 && !still.matches && e.timeStamp - vel[2] < 60 && Math.hypot(vel[0], vel[1]) > .25) {
    let [vx, vy] = vel, last = performance.now(); const slide = now => { const dt = Math.min(40, now - last); last = now; cam.x += vx * dt; cam.y += vy * dt; const f = .994 ** dt; vx *= f; vy *= f; clamp(); motion(); draw(); if (Math.hypot(vx, vy) > .02) glide = requestAnimationFrame(slide); }; glide = requestAnimationFrame(slide);
  }
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('pointerleave', () => { if (!fingers.size && hover) { hover = null; tip(); draw(); } });
cv.addEventListener('wheel', e => { e.preventDefault(); fly = null; zoomAt(Math.exp(-Math.max(-60, Math.min(60, e.deltaMode ? e.deltaY * 20 : e.deltaY)) * (e.ctrlKey ? .012 : .0032)), ...spot(e)); }, { passive: false });
cv.addEventListener('keydown', e => {
  const s = 70, k = { ArrowLeft: [s, 0], ArrowRight: [-s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
  if (k) { cam.x += k[0]; cam.y += k[1]; clamp(); motion(); draw(); } else if (e.key === '+' || e.key === '=') zoomAt(1.4, W / 2, (H - lift()) / 2); else if (e.key === '-') zoomAt(1 / 1.4, W / 2, (H - lift()) / 2); else if (e.key === '0') home(); else return; e.preventDefault();
});
document.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => { const f = +b.dataset.zoom; if (!f) return home(); const x = W / 2, y = AXIS + (H - lift() - AXIS) / 2, k = Math.max(1, Math.min(14, cam.k * f)), r = k / cam.k; flyTo({ k, x: x - (x - cam.x) * r, y: y - (y - cam.y) * r }); }));
function tip(h, p) {
  const el = $('#tip'); if (!h || !p) { el.hidden = true; return; }
  el.innerHTML = h.person ? `<b>${esc(h.person.name)}</b>${esc(life(h.person))}. ${h.person.deg} links` : h.hub || h.school ? `<b>${esc((h.hub || h.school).name)}</b>${esc((h.hub || h.school).when)}` : `<b>${esc(sentence(h.link))}</b>${esc(h.link.r)}`;
  el.hidden = false; const w = el.offsetWidth, t = el.offsetHeight;
  el.style.left = Math.max(6, Math.min(W - w - 6, p[0] + 16)) + 'px'; el.style.top = (p[1] + 18 + t > H ? p[1] - t - 12 : p[1] + 18) + 'px';
}

/* ---------- cards ---------- */
const life = p => p.dates.replace(/^b\. /, 'born ');
const sentence = l => `${P.get(l.f).name} ${KIND[l.k][0]} ${P.get(l.t).name}`;
const rich = s => esc(s).replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, i, t) => `<a href="#${M.has(i) ? 'movement-' + i : I.has(i) ? 'idea-' + i : i}">${t || i}</a>`);
const head = (k, h) => `<header class="head">${h}</header>`, tint = k => k ? ` style="--c:var(--${k})"` : '';
const dot = p => `<i class="dot${p.la ? ' la' : ''}${p.ring ? ' ring' : ''}" style="--c:var(--${p.trad})"></i>`;
const personRow = p => `<li><a href="#${p.id}">${dot(p)}<b>${esc(p.name)}</b><small>${esc(life(p).replace(/;.*/, ''))}</small></a></li>`;
const sample = k => `<svg viewBox="0 0 52 16" data-key="${k}" aria-hidden="true"></svg>`;
const flow = a => `<ul class="flow">${a.map(x => `<li>${x}</li>`).join('')}</ul>`;
const moveLink = x => { const id = x.replace(/[!^]$/, ''), as = x.endsWith('!') ? 'critic of ' : x.endsWith('^') ? 'forerunner of ' : ''; return `${as}<a href="#movement-${id}">${esc(M.get(id).name)}</a>`; };
const ideaLink = i => `<a href="#idea-${i}">${esc(I.get(i).name)}</a>`;
const TAGS = { W: 'woman', Q: 'queer', 'Q?': 'queer (debated)', BLK: 'Black', IND: 'Indigenous', LUS: 'Latina, Latino, or Chicana in the United States', AAW: 'Asian, Arab, or Muslim in Europe or North America', JEW: 'Jewish in a Christian or Muslim-ruled society', CST: 'caste-oppressed', ENS: 'enslaved or born into slavery', CLS: 'peasant, artisan, or working-class origins', COL: 'colonized subject', EXL: 'exiled or refugee', PUN: 'imprisoned, censored, or killed for their ideas', REL: 'religious minority or dissenter', DIS: 'disabled or chronically ill', AFL: 'Afro-Latin American', PSY: 'psychoanalyst' };
const HOWKNOWN = { own: 'Own writings', recorded: 'Recorded by others', disputed: 'Disputed' };
const cap = s => s && s[0].toUpperCase() + s.slice(1);
// where a text can be read, and what it takes to open it
const ACCESS = {
  open: ['Free', 'M10 5C8 3.7 5.4 3.3 2.2 3.5v11c3.2-.2 5.8.2 7.8 1.5 2-1.3 4.6-1.7 7.8-1.5v-11C14.6 3.3 12 3.7 10 5zM10 5v11'],
  account: ['Free with an account', 'M10 3.2a3.3 3.3 0 1 1 0 6.6 3.3 3.3 0 0 1 0-6.6zM3.6 17c.5-3.4 3-5 6.4-5s5.9 1.6 6.4 5'],
  library: ['Library access needed', 'M2.5 7.2 10 3l7.5 4.2zM4.6 7.5v7M8.2 7.5v7M11.8 7.5v7M15.4 7.5v7M2.8 16.8h14.4'],
  page: ['Publisher’s page', 'M4 2.8h8.2L16 6.6v10.6H4zM12 3v4h4M7 10.4h6M7 13.4h6'] };
const source = ([a, lang, host, url, label, en]) => `<li><b class="acc ${a}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="${ACCESS[a][1]}"/></svg></b><div><a href="${esc(url)}" target="_blank" rel="noopener">${esc(label || host)}</a>${en ? ` <i class="en">[${esc(en)}]</i>` : ''}<span>${[label ? host : '', lang, ACCESS[a][0]].filter(Boolean).map((x, i) => i ? x[0] === 'F' || x[0] === 'L' && x !== lang ? x[0].toLowerCase() + x.slice(1) : x : x).map(esc).join(', ')}</span></div></li>`;
const sources = a => a?.length ? `<ul class="src">${[...a].sort((x, y) => Object.keys(ACCESS).indexOf(x[0]) - Object.keys(ACCESS).indexOf(y[0])).map(source).join('')}</ul>` : '';
// the published sources an explanation was compared with, and in English what the ones in other languages say
const checked = x => x.checked?.length ? `<h3 id="checked">${x.partly ? 'Sources so far' : 'Checked against'}</h3>${x.partly ? '<p class="partly"><b>This card is new and its check is not finished.</b> It was written with the sources below, but some details of life, titles, and dates have not yet been confirmed in them.</p>' : ''}${sources(x.checked)}${x.says ? `<p class="says">${esc(x.says)}</p>` : ''}` : '';
function links3(p) {
  const group = (rows, k, title, who) => rows.length ? `<h4>${sample(k)}<span>${title} <small>${rows.length}</small></span></h4><ul>${rows.sort((a, b) => P.get(a[who]).born - P.get(b[who]).born).map(l => { const o = P.get(l[who]); return `<li><a class="who" href="#${o.id}" style="--c:var(--${o.trad})"><b>${esc(o.name)}</b> <small>${esc(life(o).replace(/;.*/, ''))}</small></a>${l.d ? `<a class="mark" href="#link-${l.id}">${sample('u')}disputed</a>` : ''}<span>${esc(l.r)}</span></li>`; }).join('')}</ul>` : '';
  const a = into.get(p.id), b = out.get(p.id), of = (r, k) => r.filter(l => l.k === k);
  return group(of(a, 't'), 't', KIND.t[2], 'f') + group(of(a, 'i'), 'i', KIND.i[2], 'f') + group(of(b, 'a'), 'a', KIND.a[1], 't') + group(of(b, 't'), 't', KIND.t[1], 't') + group(of(b, 'i'), 'i', KIND.i[1], 't') + group(of(a, 'a'), 'a', KIND.a[2], 'f') + group([...of(a, 'c').map(l => ({ ...l, o: l.f })), ...of(b, 'c').map(l => ({ ...l, o: l.t }))], 'c', KIND.c[1], 'o');
}
function sep(p) {
  const [how, slug, title] = p.sep, row = ['open', 'English', '', `https://plato.stanford.edu/entries/${slug}/`];
  if (how === 'own') return [[...row, `Stanford Encyclopedia of Philosophy: ${p.name}`]];
  if (how === 'disc') return [[...row, `Discussed in the Stanford Encyclopedia of Philosophy: ${title}`]];
  return !p.ref || p.read?.some(r => r[3] === p.ref[1]) ? [] : [['open', '', '', p.ref[1], p.ref[0], p.ref[2]]];
}
function personCard(p) {
  const has = d => (d < 0 ? into : out).get(p.id).some(l => l.k === 't' || l.k === 'i'), tags = p.tags.filter(t => !RING.test(t) && t !== 'AFL' && !before(p)).map(t => TAGS[t]).filter(Boolean).join(', '), mine = p.tags.filter(t => RING.test(t) || t === 'AFL'), named = t => t === 'IND' && before(p) ? 'of an Indigenous nation, before the invasion' : TAGS[t] || `${TAGS[t.slice(0, -1)]} (debated)`, pos = mine.map(named).join(', ');
  const basis = mine.filter(t => p.pos?.[t]).map(t => `<br>${esc(cap(named(t)))}: ${esc(p.pos[t][0])}.${p.pos[t][1] ? ` <a href="${esc(p.pos[t][1])}" target="_blank" rel="noopener">Open the source</a>` : ''}`).join('') + (NEEDS[p.id] || []).map(t => `<br><b>Source needed:</b> we have not yet found a published source for the label “${esc(named(t))}”.`).join('');
  const texts = p.works.reduce((n, w) => n + w.links.length, 0) + (p.others?.length || 0), read = [...sep(p), ...(p.read || [])];
  const ours = [...p.works.flatMap(w => w.links), ...(p.others || []), ...read, ...(p.checked || [])].some(r => r[5]);
  const works = p.works.map(w => `<li><cite>${esc(w.t)}</cite>${w.en ? ` (${esc(w.en)})` : ''}, ${esc(w.y)}${w.about || w.n ? `<p>${esc(w.about || cap(w.n))}</p>` : ''}${sources(w.links)}</li>`).join('');
  const jump = [['idea', 'Idea'], ['depth', 'In depth'], ['times', 'Life'], ['debate', 'Debates'], ['checked', p.partly ? 'Sources so far' : 'Checked against', p.checked?.length], ['rel', 'Connections', p.deg], ['texts', 'Texts', texts || p.works.length], ['read', 'Further reading', read.length], ['moves', 'Movements and ideas']];
  return `<article${tint(p.trad)}>${head(p.trad, `<h2 tabindex="-1">${esc(p.name)}</h2><p class="life">${esc(cap(life(p)))}<br>${esc(p.place.replace(/ → /g, ', then '))}</p><p class="school">${dot(p)}<a href="#school-${p.trad}">${esc(S.get(p.trad).name)}</a></p>${pos ? `<p class="pos">Position in their world: ${esc(pos)}</p>` : ''}`)}
  <div class="pad"><p class="idea" id="idea">${rich(p.idea)}</p>${p.how ? `<p class="how"><b>How we know.</b> <span class="flag">${HOWKNOWN[p.how[0]]}.</span> ${esc(p.how[1])}</p>` : ''}
  <div class="jump" role="group" aria-label="Parts of this card">${jump.map(([k, t, n]) => `<button type="button" data-jump="${k}"${k === 'idea' ? ' aria-current="true"' : ''}>${t}${n ? ` <small>${n}</small>` : ''}</button>`).join('')}</div>
  ${p.more ? `<h3 id="depth">In more depth</h3>${p.more.map(t => `<p>${rich(t)}</p>`).join('')}<h3 id="times">Life and times</h3><p>${rich(p.life)}</p><h3 id="debate">Objections and debates</h3><p>${rich(p.debate)}</p>` : ''}
  ${checked(p)}
  <h3 id="rel">Connections</h3>
  <div class="trace">${has(-1) ? `<a class="btn" href="#before-${p.id}">Trace influence back</a>` : ''}${has(1) ? `<a class="btn" href="#after-${p.id}">Trace it forward</a>` : ''}</div>
  <div class="rel">${links3(p)}</div>
  <h3 id="texts">Read the originals</h3>${p.start ? `<p><b>Where to begin.</b> ${rich(p.start)}</p>` : ''}<ul class="works">${works}</ul>${p.others ? `<h4>More of their writing</h4>${sources(p.others)}` : ''}
  <h3 id="read">Further reading</h3>${sources(read)}${ours ? '<p class="note">Titles in brackets are our English translations.</p>' : ''}
  <h3 id="moves">Movements and ideas</h3>${flow([...p.moves.map(moveLink), ...p.ideas.map(ideaLink)])}
  ${p.ask ? `<h3>A question to keep</h3><p class="ask">${rich(p.ask)}</p>` : ''}
  <dl class="facts"><dt>Era</dt><dd>${ERA[p.era]}</dd><dt>Branches</dt><dd>${p.branches.map(b => BRANCH[b]).join(', ')}</dd><dt>Region</dt><dd>${esc(REGION[p.region])}</dd>${p.mexico ? `<dt>In Mexico</dt><dd>${esc(p.mexico)}</dd>` : ''}${pos ? `<dt>Position in their world</dt><dd>${esc(cap(pos))}.${mine.some(t => t !== 'AFL' && !p.pos?.[t] && !NEEDS[p.id]?.includes(t)) ? ` ${basis ? 'Where no source is named below, this' : 'This'} comes from the Life section above and <button type="button" class="lnk" data-jump="checked">the sources it was checked against</button>.` : ''}${basis}</dd>` : ''}${tags ? `<dt>Listed as</dt><dd>${cap(tags)}</dd>` : ''}</dl>
  ${p.note ? `<p class="note">${esc(p.note)}</p>` : ''}</div></article>`;
}
const byBirth = a => [...a].sort((x, y) => x.born - y.born);
const linked = (key, id, sign) => byBirth(people.filter(p => p[key].includes(id + sign)));
const roll = (t, a) => a.length ? `<h3>${t}</h3><ul class="people">${a.map(personRow).join('')}</ul>` : '';
function termCard(m, isMove) {
  const key = isMove ? 'moves' : 'ideas';
  return `<article${tint(isMove ? m.school : '')}>${head(isMove ? m.school : '', `<h2 tabindex="-1">${esc(m.name)}</h2><p class="life">${isMove ? 'Movement, ' + esc(m.when) : !/^(Ethics and politics|Experience and existence|History and society|Mexico and Latin America|Mind, language and power|Reality and knowledge)$/.test(m.area) ? 'Idea, ' + esc(m.area.replace(/; /g, ', ')) : 'Idea in ' + esc(m.area[0].toLowerCase() + m.area.slice(1)).replace('mexico and latin', 'Mexico and Latin').replace('mexico', 'Mexico')}</p>`)}<div class="pad"><p class="idea">${rich(m.text)}</p>
  ${checked(m)}
  ${roll('People', linked(key, m.id, ''))}${isMove ? roll('Forerunners', linked(key, m.id, '^')) + roll('Critics', linked(key, m.id, '!')) : ''}
  <h3>${isMove ? 'Ideas' : 'Related ideas'}</h3>${flow((isMove ? m.ideas : m.see).map(ideaLink))}${m.read?.length ? `<h3>Further reading</h3>${sources(m.read)}` : ''}</div></article>`;
}
function schoolCard(s) {
  const own = byBirth(people.filter(p => p.trad === s.id)), n = m => own.filter(p => p.moves.includes(m.id)).length;
  const moves = [...M.values()].filter(n).sort((a, b) => n(b) - n(a)).slice(0, 9);
  return `<article${tint(s.id)}>${head(s.id, `<h2 tabindex="-1">${esc(s.name)}</h2><p class="life">School of thought, ${esc(s.when)}</p>`)}<div class="pad"><p class="idea">${rich(s.text)}</p>
  ${checked(s)}
  <h3>Movements inside it</h3>${flow(moves.map(m => moveLink(m.id)))}${s.read?.length ? `<h3>Further reading</h3>${sources(s.read)}` : ''}${roll(`${own.length} people`, own)}</div></article>`;
}
function linkCard(l) {
  const a = P.get(l.f), b = P.get(l.t);
  return `<article${tint(a.trad)}>${head(a.trad, `<h2 tabindex="-1">${esc(sentence(l))}</h2>`)}<div class="pad"><ul class="key"><li>${sample(l.k)}<span>${l.k === 'c' ? 'A comparison. No contact between the two is documented, so the line has no arrow' : `${{ t: 'Teaching', i: 'Influence', a: 'Argument' }[l.k]}, from the ${{ t: 'teacher', i: 'earlier thinker', a: 'critic' }[l.k]} to the ${{ t: 'student', i: 'person influenced', a: 'person criticized' }[l.k]}`}</span></li></ul>
  <p class="idea">${esc(l.r)}</p>${l.d ? '<p class="note"><b>Disputed.</b> Scholars disagree about this link, or it has not been documented.</p>' : ''}${roll('Open a card', [a, b])}</div></article>`;
}
/* ---------- tracing influence ---------- */
let gens = 3;
function trace(id, dir) {
  const level = new Map([[id, 0]]), via = new Map(), used = [], rows = []; let front = [id];
  for (let g = 1; front.length; g++) {
    const next = [];
    for (const x of front) for (const l of (dir < 0 ? into : out).get(x)) { if (l.k === 'a' || l.k === 'c') continue; const y = dir < 0 ? l.f : l.t; if (!level.has(y)) { level.set(y, g); next.push(y); via.set(y, []); } if (level.get(y) === g) { via.get(y).push(x); used.push([l, g]); } }
    if (next.length) rows.push(next); front = next;
  }
  return { level, via, used, rows };
}
const ORD = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth'];
function traceView(p, dir) {
  const t = trace(p.id, dir), max = Math.min(12, t.rows.length), n = Math.min(gens, max), ids = [p.id, ...t.rows.slice(0, n).flat()], word = dir < 0 ? 'back' : 'forward';
  $('#view').innerHTML = `<article${tint(p.trad)}>${head(p.trad, `<h2 tabindex="-1">${dir < 0 ? 'What led to' : 'What followed from'} ${esc(p.name)}</h2><p class="life">${ids.length - 1} people, following teaching and influence but not arguments. Numbers on the map count the generations.</p>`)}<div class="pad">
  <div class="steps"><button type="button" data-gen="-1" aria-label="One generation fewer"${n <= 1 ? ' disabled' : ''}>−</button><b>${n} of ${max} generation${max > 1 ? 's' : ''}</b><button type="button" data-gen="1" aria-label="One generation more"${n >= max ? ' disabled' : ''}>+</button></div>
  <div class="trace"><a class="btn" href="#${p.id}">Open card</a>${(dir < 0 ? out : into).get(p.id).some(l => l.k === 't' || l.k === 'i') ? `<a class="btn" href="#${dir < 0 ? 'after' : 'before'}-${p.id}">Trace ${dir < 0 ? 'forward' : 'back'} instead</a>` : ''}</div>
  ${t.rows.slice(0, n).map((r, i) => `<h3>${ORD[i]} generation ${word}</h3><ul class="gen">${byBirth(r.map(x => P.get(x))).map(q => `<li><a href="#${q.id}">${esc(q.name)}</a>${i ? `<small>through ${esc(t.via.get(q.id).map(x => shortName(P.get(x))).join(', '))}</small>` : ''}</li>`).join('')}</ul>`).join('')}</div></article>`;
  setFocus({ on: new Set(ids), main: p.id, lines: t.used.filter(([, g]) => g <= n).map(([l]) => l), gen: t.level });
  return ids;
}

/* ---------- filters and the list ---------- */
function filterView() {
  const open = new Set([...document.querySelectorAll('#view details[open]')].map(d => d.dataset.f));
  const list = byBirth(people.filter(p => !matches || matches.has(p.id))), count = (k, v) => people.filter(p => FACETS[k][2](p).includes(v)).length;
  const chip = (k, v, label) => { const n = count(k, v), on = filter[k].has(v); return `<button type="button" class="chip" data-f="${k}" data-v="${v}" aria-pressed="${on}"${n ? '' : ' disabled'}>${k === 'trad' ? `<i class="dot" style="--c:var(--${v})"></i>` : ''}${esc(label)} <small>${n}</small></button>`; };
  $('#view').innerHTML = `<div class="pad plain"><h2 tabindex="-1">Filters</h2><p class="life">${matches ? `${matches.size} of ${people.length} people match.` : `All ${people.length} people are shown.`} ${filtering() ? '<button type="button" class="btn" data-clear style="margin-top:8px">Clear filters</button>' : ''}</p>
  ${Object.entries(FACETS).map(([k, [title, opts]]) => `<h3>${title}</h3>${k === 'group' ? `<p class="note">A person is listed in a group only where a published source documents it.</p>${GROUPS.map(([fam, g]) => [fam, Object.keys(g).filter(v => count(k, v))]).filter(([, vs]) => vs.length).map(([fam, vs]) => `<h4 class="fam">${fam}</h4><div class="chips">${vs.map(v => chip(k, v, opts[v])).join('')}</div>`).join('')}` : `<div class="chips">${Object.entries(opts).filter(([v]) => count(k, v)).map(([v, label]) => chip(k, v, label)).join('')}</div>`}`).join('')}
  <h3>${matches ? 'Matches' : 'Everyone'}, oldest first</h3><ul class="people">${list.map(personRow).join('') || '<li>Nobody fits all of these at once. Remove a filter to see more people.</li>'}</ul></div>`;
}
$('#view').addEventListener('click', e => {
  const f = e.target.closest('[data-f]'), g = e.target.closest('[data-gen]'), scroll = $('#scroll').scrollTop;
  if (f) { const s = filter[f.dataset.f], v = f.dataset.v; s.has(v) ? s.delete(v) : s.add(v); applyFilter(); filterView(); $('#scroll').scrollTop = scroll; $(`#view [data-f="${f.dataset.f}"][data-v="${v}"]`)?.focus({ preventScroll: true }); }
  const j = e.target.closest('[data-jump]'); if (j) { if (sheetOn() && sheet !== 'full') setSheet('full'); const to = document.getElementById(j.dataset.jump); setTimeout(() => $('#scroll').scrollTo({ top: j.dataset.jump === 'idea' ? 0 : to.offsetTop - (sheetOn() ? 98 : 106), behavior: still.matches ? 'auto' : 'smooth' }), sheetOn() ? 260 : 0); }
  if (e.target.closest('[data-clear]')) clearFilters();
  if (g) { const max = traceNow ? Math.min(12, trace(traceNow[0], traceNow[1]).rows.length) : 1; gens = Math.max(1, Math.min(max, Math.min(gens, max) + +g.dataset.gen)); const ids = traceView(P.get(traceNow[0]), traceNow[1]); keys($('#view')); frame(ids); $(`#view [data-gen="${g.dataset.gen}"]:not(:disabled)`)?.focus({ preventScroll: true }); }
});
function clearFilters() { Object.values(filter).forEach(s => s.clear()); applyFilter(); if (here === 'filters') filterView(); }
$('#status button').addEventListener('click', clearFilters);
$('#scroll').addEventListener('scroll', () => {
  const strip = $('#view .jump'); if (!strip) return; const y = $('#scroll').scrollTop + 124, foot = $('#scroll').scrollTop + $('#scroll').clientHeight >= $('#scroll').scrollHeight - 4; let now = null;
  for (const b of strip.children) { const h = document.getElementById(b.dataset.jump); if (h && (h.offsetTop <= y || b.dataset.jump === 'idea')) now = b; } if (foot) now = strip.lastElementChild;
  for (const b of strip.children) if ((b === now) !== (b.getAttribute('aria-current') === 'true')) { b === now ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); if (b === now) strip.scrollTo({ left: b.offsetLeft - strip.clientWidth / 2 + b.offsetWidth / 2, behavior: still.matches ? 'auto' : 'smooth' }); }
}, { passive: true });
document.querySelectorAll('[data-show]').forEach(b => b.addEventListener('click', () => { const [k, v] = b.dataset.show.split(':'); Object.values(filter).forEach(s => s.clear()); filter[k].add(v); applyFilter(); go('filters'); }));
$('#filterbtn').addEventListener('click', () => here === 'filters' ? back() : go('filters'));
$('#keybtn').addEventListener('click', e => { const on = document.body.classList.toggle('keyed'); e.currentTarget.setAttribute('aria-pressed', on); });

/* ---------- moving between cards: the hash names the open card, trail remembers the path ---------- */
let here = 'start', trail = [], going = null, fresh = false, traceNow = null, arrived = false;
const go = h => { if (h === here) { show(h, true); return; } fresh = true; location.hash = h; };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) fresh = a.getAttribute('href').slice(1) !== here; }, true);
function title(h) {
  if (h === 'start') return 'Start'; if (h === 'filters') return 'Filters';
  if (P.has(h)) return shortName(P.get(h));
  const [, k, id] = h.match(/^(movement|idea|school|link|before|after)-(.+)$/) || [];
  return k === 'movement' ? M.get(id).short : k === 'school' ? S.get(id).short : k === 'idea' ? I.get(id).name : k === 'link' ? 'the link' : k ? `trace of ${shortName(P.get(id))}` : 'Start';
}
const known = h => { if (h === 'start' || h === 'filters' || P.has(h)) return h; const [, k, id] = h.match(/^(movement|idea|school|link|before|after)-(.+)$/) || []; return k && (k === 'movement' ? M : k === 'idea' ? I : k === 'school' ? S : k === 'link' ? L : P).has(id) ? h : 'start'; };
function back() { if (!trail.length) return; const h = trail.pop(); going = h; location.hash = h; }
addEventListener('hashchange', () => {
  const h = known(location.hash.slice(1) || 'start'); if (!layout || h === here) return;
  // a link in the page adds a step; the browser's own back button takes one away
  if (h !== going) { if (!fresh && trail[trail.length - 1] === h) trail.pop(); else trail.push(here); }
  going = null; fresh = false; show(h);
});
function show(h, again) {
  here = h; const view = $('#view'), start = h === 'start', [, k, id] = h.match(/^(movement|idea|school|link|before|after)-(.+)$/) || []; traceNow = null; tip(); hover = null;
  $('#start').hidden = !start; view.hidden = start; $('#filterbtn').setAttribute('aria-pressed', h === 'filters'); closeFind();
  if (sheetOn() && !again) setSheet(h === 'filters' ? 'full' : start ? (arrived ? 'low' : 'intro') : 'half');
  const opening = !arrived; arrived = true;
  let fit = [];
  if (start) { view.innerHTML = ''; setFocus(null); }
  else if (h === 'filters') { setFocus(null); filterView(); }
  else if (P.has(h)) { const p = P.get(h), lines = [...into.get(h), ...out.get(h)]; view.innerHTML = personCard(p); fit = [h, ...lines.map(l => l.f === h ? l.t : l.f)]; setFocus({ on: new Set(fit), main: h, lines }); }
  else if (k === 'school') { const s = S.get(id); view.innerHTML = schoolCard(s); fit = people.filter(p => p.trad === id).map(p => p.id); setFocus({ on: new Set(fit), school: id }); }
  else if (k === 'link') { const l = L.get(id); view.innerHTML = linkCard(l); fit = [l.f, l.t]; setFocus({ on: new Set(fit), lines: [l] }); }
  else if (k === 'before' || k === 'after') { traceNow = [id, k === 'before' ? -1 : 1]; fit = traceView(P.get(id), traceNow[1]); }
  else { const m = (k === 'movement' ? M : I).get(id); view.innerHTML = termCard(m, k === 'movement'); fit = people.filter(p => p[k === 'movement' ? 'moves' : 'ideas'].some(x => x.replace(/[!^]$/, '') === id)).map(p => p.id); setFocus({ on: new Set(fit), hub: k === 'movement' ? id : null }); if (k === 'movement') fit = [...fit, id]; }
  keys(view); $('#scroll').scrollTop = 0;
  const b = $('#back'); $('#nav').hidden = start && !trail.length; b.hidden = !trail.length; if (trail.length) b.textContent = 'Back to ' + title(trail[trail.length - 1]); $('#close').hidden = start;
  if (fit.length) frame(fit);
  if (!opening) (start ? $('#start h2') : view.querySelector('h2'))?.focus({ preventScroll: true });
}
$('#back').addEventListener('click', back); $('#close').addEventListener('click', () => go('start'));
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#hits').hidden) return closeFind(); if (e.key === 'Escape' && here !== 'start') go('start'); if (e.key === '/' && !/INPUT/.test(document.activeElement.tagName)) { e.preventDefault(); openFind(); } });
// line samples in the key and on cards use the same drawing code as the map
function keys(el) {
  el.querySelectorAll('svg[data-key]').forEach(s => {
    const k = s.dataset.key, posts = Array.from({ length: 5 }, (_, i) => `M${8 + i * 9} 4.5V11.5`).join('');
    s.innerHTML = { t: '<path d="M1 8H42" stroke="currentColor" stroke-width="4.8"/><path d="M1 8H42" stroke="var(--panel)" stroke-width="2"/><path d="M40 2.6L51 8L40 13.4Z" fill="currentColor"/>', i: '<path d="M1 8H50" stroke="currentColor" stroke-width="1.6"/><path d="M44 3.6L50 8L44 12.4" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
      a: `<path d="M1 8H50${posts}" stroke="currentColor" stroke-width="1.4"/><path d="M50 1V15" stroke="currentColor" stroke-width="2.8"/>`, c: '<path d="M2 8H50" stroke="currentColor" stroke-width="2.4" stroke-dasharray=".1 5.6" stroke-linecap="round"/>', u: '<path d="M1 8H51" stroke="currentColor" stroke-width="1.6" stroke-dasharray="7 5"/><circle cx="26" cy="8" r="7.5" fill="var(--panel)"/><text x="26" y="12.6" text-anchor="middle" font-size="13.5" font-weight="700" fill="currentColor">?</text>',
      l: '<circle cx="26" cy="8" r="7" fill="var(--LT)"/><circle cx="26" cy="8" r="2.8" fill="var(--panel)"/>', r: '<circle cx="26" cy="8" r="5.4" fill="var(--PH)"/><circle cx="26" cy="8" r="8.4" fill="none" stroke="currentColor" stroke-width="1.5"/>' }[k];
  });
}

/* ---------- search ---------- */
const q = $('#q'), hits = $('#hits'); let index = [], pick = 0, found = [];
function openFind() { document.body.classList.add('finding'); q.focus(); q.select(); }
function closeFind() { document.body.classList.remove('finding'); hits.hidden = true; q.setAttribute('aria-expanded', 'false'); }
function search() {
  const s = fold(q.value.trim()); if (!s) { hits.hidden = true; return; }
  found = index.map(x => { const w = x.key.split(/[\s'(-]+/); return [x.key.startsWith(s) ? 0 : w.some(v => v.startsWith(s)) ? 1 : x.key.includes(s) ? 2 : x.more.includes(s) ? 4 : 9, x]; }).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].order - b[1].order).slice(0, 9).map(x => x[1]);
  pick = 0; hits.innerHTML = found.map((x, i) => `<li role="option" id="hit${i}" data-i="${i}" aria-selected="${!i}">${esc(x.name)}<small>${esc(x.sub)}</small></li>`).join('') || `<li class="none">Nothing here matches ${esc(q.value.trim())} yet. Try a last name, a movement, or an idea.</li>`;
  hits.hidden = false; q.setAttribute('aria-expanded', 'true'); q.setAttribute('aria-activedescendant', found.length ? 'hit0' : '');
}
q.addEventListener('input', search); q.addEventListener('focus', () => q.value && search());
q.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!found.length) return; pick = (pick + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length; [...hits.children].forEach((li, i) => li.setAttribute('aria-selected', i === pick)); hits.children[pick].scrollIntoView({ block: 'nearest' }); q.setAttribute('aria-activedescendant', 'hit' + pick); }
  if (e.key === 'Enter' && found[pick] && !hits.hidden) { e.preventDefault(); choose(pick); }
});
const choose = i => { const h = found[i].hash; q.value = ''; closeFind(); q.blur(); go(h); };
hits.addEventListener('pointerdown', e => e.preventDefault()); hits.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) choose(+li.dataset.i); });
q.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== q) closeFind(); }, 120));
$('#openfind').addEventListener('click', openFind); $('#shut').addEventListener('click', () => { q.value = ''; closeFind(); });

/* ---------- the sheet on small screens ---------- */
let sheet = 'intro';
const heights = () => { const h = box.offsetHeight; return { low: 76, intro: Math.round(Math.min(h * .28, 224)), half: Math.round(Math.min(h * .44, 372)), full: h - 34 }; };
function setSheet(s) { sheet = s; const h = sheetH = heights()[s]; clear = null; draw(); root.style.setProperty('--sheet', h + 'px'); root.style.setProperty('--lift', sheetOn() ? Math.min(h, heights().half) + 'px' : '0px'); }
{
  const grip = $('#grip'); let from = null;
  grip.addEventListener('pointerdown', e => { from = { y: e.clientY, h: side.offsetHeight, moved: 0 }; grip.setPointerCapture(e.pointerId); side.classList.add('pull'); });
  grip.addEventListener('pointermove', e => { if (!from) return; from.moved = Math.max(from.moved, Math.abs(e.clientY - from.y)); const z = heights(); root.style.setProperty('--sheet', Math.max(z.low, Math.min(z.full, from.h + from.y - e.clientY)) + 'px'); });
  const end = () => { if (!from) return; side.classList.remove('pull'); const z = heights(), h = side.offsetHeight; if (from.moved < 6) setSheet(sheet === 'half' ? 'full' : 'half'); else setSheet(Object.keys(z).sort((a, b) => Math.abs(z[a] - h) - Math.abs(z[b] - h))[0]); from = null; };
  grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
  $('#gripbtn').addEventListener('click', e => { if (!e.detail) setSheet(sheet === 'half' ? 'full' : 'half'); });
}
addEventListener('resize', () => setSheet(sheet));

/* ---------- start up ---------- */
const FILES = ['layout', 'links', 'movements', 'ideas', 'schools', 'people-1-ancient', 'people-2-medieval', 'people-3-1400-1800', 'people-4-1800s', 'people-5-1900-1980', 'people-6-contemporary'];
// last year of life, or this year for the living
const lastYear = p => { if (/^(b\.|living)/.test(p.dates)) return new Date().getFullYear(); const y = [...p.dates.matchAll(/(\d{3,4})(\s*BCE)?/g)].pop(); return y ? (y[2] || (p.born < 0 && !/CE/.test(p.dates.replace(/BCE/g, '')) && +y[1] < -p.born) ? -y[1] : +y[1]) : p.born + 60; }, lived = p => Math.max(p.born, lastYear(p));
async function load(saved) {
  let done = 0, folk = 0;
  const get = async f => { const r = await fetch(`data/${f}.json`); if (!r.ok) throw new Error(`${f}: ${r.status}`); const d = await r.json(); done++; if (f.startsWith('people')) folk += d.length; $('#load').style.setProperty('--got', done / FILES.length * 100 + '%'); if (folk) $('#loadtext').textContent = `Loading philosophers: ${folk} so far`; return d; };
  let lay, li, mo, id, sc, folks;
  try { [lay, li, mo, id, sc, ...folks] = await Promise.all(FILES.map(get)); }
  catch (err) { $('#loadtext').textContent = 'Part of the map did not load. Check your connection, then reload the page.'; console.error(err); return; }
  people.push(...folks.flat()); mo.forEach(m => { M.set(m.id, m); const w = m.short.split(' '); m.rows = [m.short]; if (m.short.length > 15 && w.length > 1) { let best = 1, d = 99; for (let i = 1; i < w.length; i++) { const x = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (x < d) { d = x; best = i; } } m.rows = [w.slice(0, best).join(' '), w.slice(best).join(' ')]; } }); id.forEach(i => I.set(i.id, i)); sc.forEach(s => S.set(s.id, s));
  named = lay.first || named;
  people.forEach(p => { P.set(p.id, p); p.la = isLA(p) && !before(p); p.lead = lay.lead?.includes(p.id); p.ring = ringed(p); into.set(p.id, []); out.set(p.id, []); p.rank = lay.rank[p.id]; p.died = lived(p); });
  mo.forEach(m => { const tally = {}; people.forEach(p => { if (p.moves.some(x => x.replace(/[!^]$/, '') === m.id)) tally[p.trad] = (tally[p.trad] || 0) + (p.moves.includes(m.id) ? 1 : .2); }); m.school = m.home || Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0]; m.same = m.short === S.get(m.school).short; });
  FACETS.trad[1] = Object.fromEntries(lay.bands.map(b => [b.id, S.get(b.id).name]));
  links = li; const pair = new Map(); links.forEach(l => { l.id = `${l.f}-${l.t}-${l.k}`; L.set(l.id, l); out.get(l.f).push(l); into.get(l.t).push(l); const k = l.f + '>' + l.t; l.twin = pair.get(k) || 0; l.a = P.get(l.f); l.b = P.get(l.t); pair.set(k, l.twin + 1); });
  people.forEach(p => p.deg = into.get(p.id).length + out.get(p.id).length); links = [...links].sort((x, y) => x.a.rank + x.b.rank - y.a.rank - y.b.rank);
  index = [...people.map(p => ({ name: p.name, sub: `Person, ${life(p).replace(/;.*/, '')}`, hash: p.id, key: fold(p.name + ' ' + (p.aka || '')), more: fold(p.idea.replace(/[[\]|]/g, ' ') + p.works.map(w => w.t + ' ' + w.en).join(' ')), order: p.rank })), ...sc.map((m, i) => ({ name: m.name, sub: `School of thought, ${m.when}`, hash: 'school-' + m.id, key: fold(m.name), more: fold(m.text), order: 480 + i })), ...mo.map((m, i) => ({ name: m.name, sub: `Movement, ${m.when}`, hash: 'movement-' + m.id, key: fold(m.name), more: fold(m.text), order: 500 + i })), ...id.map((m, i) => ({ name: m.name, sub: 'Idea', hash: 'idea-' + m.id, key: fold(m.name), more: fold(m.text), order: 600 + i }))];
  layout = lay; people.forEach(p => { const [t, u] = lay.points[p.id]; p.band = lay.bands.find(b => b.id === p.trad); const [v, w] = bandAt(p.band, t); p.lane = Math.max(0, Math.min(1, (u - v) / Math.max(.001, w - v))); }); $('#load').remove(); $('#everysum').textContent = `Everyone on the map (${people.length})`; $('#everyone').innerHTML = [...people].sort((a, b) => fold(a.name) < fold(b.name) ? -1 : 1).map(personRow).join('');
  keys($('.legend')); $('.legend').addEventListener('click', e => { const b = e.target.closest('button[data-only]'); if (!b) return; only = only === b.dataset.only ? null : b.dataset.only; for (const x of $('.legend').querySelectorAll('button')) x.setAttribute('aria-pressed', x.dataset.only === only); draw(); }); $('#sofar').textContent = `${people.length} philosophers, ${M.size} movements, and ${I.size} ideas, joined by ${L.size.toLocaleString('en')} connections.`;
  if (saved) { trail = (saved.trail || []).filter(h => known(h) === h); for (const k in filter) filter[k] = new Set(saved.filter?.[k] || []); if (saved.cam) cam = saved.cam; applyFilter(); }
  measure(); show(known(location.hash.slice(1) || saved?.here || 'start'));
}
addEventListener('claude:export', e => e.detail.setRows('#everyone', people.map(p => ({ Name: p.name, Dates: p.dates, Place: p.place, Era: ERA[p.era], 'School of thought': S.get(p.trad).name, 'Main idea': p.idea.replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1'), 'Key works': p.works.map(w => `${w.t}${w.en ? ` (${w.en})` : ''}, ${w.y}${w.links.map(s => ' ' + s[3]).join('')}`).join('; '), Links: [...into.get(p.id), ...out.get(p.id)].map(sentence).join('; ') }))));
theme(); setSheet('intro'); keys($('#start')); measure();
document.fonts?.load(`500 15px 'Encode Sans Semi Condensed'`).then(() => document.fonts.load(`700 15px 'Encode Sans Semi Condensed'`)).then(() => document.fonts.load(`600 18px 'Piazzolla'`)).then(() => document.fonts.load(`italic 500 18px 'Piazzolla'`)).then(() => { width.clear(); draw(); }).catch(() => {});
window.claude?.hot?.snapshot?.(() => ({ here, trail, cam, filter: Object.fromEntries(Object.entries(filter).map(([k, s]) => [k, [...s]])) }));
window.claude?.hot?.ready ? window.claude.hot.ready(load) : load(window.claude?.hot?.data);
// a small hook for tests/test.mjs
window.philmap = { look: (k, t, u) => { fly = null; cam.k = k; cam.x = W / 2 - (base.l + t * base.w) * k; cam.y = AXIS + (H - lift() - AXIS) / 2 - (base.t + u * base.h) * k; clamp(); motion(); draw(); }, state: () => ({ here, only, trail: [...trail], cam: { ...cam }, focus: focus && [...(focus.on || [])], lines: focus?.lines?.length, shown: people.filter(p => p.on).length, matches: matches?.size, paint: lastPaint }), at: id => { const p = P.get(id); return p && [p.x, p.y]; }, hub: id => hubBoxes.find(b => b[4].id === id)?.slice(0, 4), band: id => bandBoxes.find(b => b[4].id === id)?.slice(0, 4), named: id => tapBoxes.some(b => b[4].id === id), labels: () => [tapBoxes.length, hubBoxes.length, bandBoxes.length], link: id => { const l = L.get(id); return live(l) && [.5, .35, .65, .25, .75].map(u => at(arc(l), u)).find(([x, y]) => hit(x, y, sheetOn())?.link === l); }, P, M, I, L, S };
}
