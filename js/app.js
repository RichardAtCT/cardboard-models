import { MODELS, SIZES, THICK, byId, build, usesThickness, pdfName } from './models.js';
import { bbox } from './geom.js';
import { draw, toSVG } from './pages.js';
import { solid, render } from './view.js';
import info from './info.js';

const $ = id => document.getElementById(id), dpr = Math.min(2, window.devicePixelRatio || 1), title = document.title;
const store = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } } };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, cm = v => +(v / 10).toFixed(1) + ' cm';
const counts = (m, s, t) => info[m.id][usesThickness(m) ? t : 4][s];
const angle = m => ({ yaw: m.kind === 'flat' ? .35 : .55, pitch: m.kind === 'up' ? .5 : .25 });
const isDark = c => c === '#f4b400';
let thick = +store.get('thickness', 4); if (!THICK.includes(thick)) thick = 4;
let size = 1, model = null, shape = null, cam = {}, frame = 0;

// ---- gallery ----
for (const m of MODELS) {
  const a = document.createElement('a'), c = document.createElement('canvas'), b = document.createElement('b'), s = document.createElement('small');
  a.href = '#' + m.id; a.className = 'tile' + (isDark(m.color) ? ' dark' : ''); a.style.setProperty('--c', m.color); a.dataset.kind = m.kind === 'slot' || m.kind === 'flat' ? m.kind : 'stack';
  c.width = c.height = 400; c.setAttribute('aria-hidden', 'true'); b.textContent = m.name; const [n0] = counts(m, 0, thick); s.textContent = plural(n0, 'piece') + (m.kind === 'up' ? ' or more' : '');
  a.append(c, b, s); $('grid').append(a);
}
const tiles = [...$('grid').children];
(function next(i) { if (i < MODELS.length) { const m = MODELS[i]; render(tiles[i].firstChild, solid(build(m.id, 1, 4), 4), angle(m)); i % 4 === 3 ? setTimeout(next, 0, i + 1) : next(i + 1); } })(0);
$('filter').addEventListener('change', e => { for (const t of tiles) t.hidden = e.target.value !== 'all' && t.dataset.kind !== e.target.value; });

// ---- one model ----
const options = (box, name, list, on) => { box.replaceChildren(...list.map(([value, lines, checked]) => { const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span'); i.type = 'radio'; i.name = name; i.value = value; i.checked = checked; lines.forEach((t, k) => { const e = document.createElement(k || lines.length === 1 ? 'i' : 'b'); e.style.fontStyle = 'normal'; e.textContent = t; s.append(e); }); l.append(i, s); return l; })); box.onchange = e => on(+e.target.value); };
function measure(m, s, t) {
  const ps = build(m.id, s, t); if (m.id === 'discs') return cm(m.mm[s]) + ' each';
  if (m.kind === 'flat' && !m.layered && ps.length > 1) { const b = bbox([ps[0].poly]); return cm(Math.max(b[2] - b[0], b[3] - b[1])) + (m.id === 'bunting' ? ' each' : ' biggest'); }
  let w = [1e9, -1e9], h = [1e9, -1e9]; for (const p of ps) for (const [x, y] of p.poly) for (const z of [0, t]) { const X = p.o[0] + p.u[0] * x + p.v[0] * y + p.n[0] * z, Y = p.o[1] + p.u[1] * x + p.v[1] * y + p.n[1] * z; w = [Math.min(w[0], X), Math.max(w[1], X)]; h = [Math.min(h[0], Y), Math.max(h[1], Y)]; }
  const W = w[1] - w[0], H = h[1] - h[0]; return W > H * 1.02 ? cm(W) + ' wide' : cm(H) + ' tall';
}
function steps(m) {
  const cut = 'Stick the pages onto cardboard with a glue stick, then cut along the solid blue lines.', out = ['Print the pages, then check that the line at the top measures 10 cm.'];
  const halves = 'Glue the backs of A1 and B1 together, with their edges level.';
  if (m.kind === 'side') out.push(cut + ' Leave the orange dashes alone.', 'Start with A1. Glue A2 inside its orange dashes, then keep going up the numbers. Do the same with the B pieces.', halves);
  else if (m.kind === 'up' && m.halves) out.push(cut + ' Leave the orange dashes alone.', 'Start with A1 and glue the A pieces into a pile, each one inside the orange dashes. Make a second pile with the B pieces.', halves);
  else if (m.kind === 'up') out.push(cut + ' Leave the orange dashes alone.', 'Start with piece 1 and glue the next number inside the orange dashes, all the way to the top.');
  else if (m.legs) out.push(cut + ' Cut the thin slots right to the end.', 'Push the slots of each pair of legs up into the slots under the body.', 'If the legs wobble, add a little tape. If they won\'t go in, trim the slots wider.');
  else if (m.kind === 'slot') out.push(cut + ' Cut the thin slots right to the end.', 'Hold piece 2 above piece 1, turn it sideways and slide it down until the bottoms are level.', 'If it wobbles, add a little tape. If it won\'t slide, trim the slots wider.');
  else out.push(m.needsThickness ? cut + ' Cut the thin slots right to the end.' : cut + (m.layered ? ' Leave the orange dashes alone.' : ''), m.tip);
  return out;
}
function paint() { if (frame) return; frame = requestAnimationFrame(() => { frame = 0; if (model) render($('view'), shape, cam); }); }
function fitCanvas() { const c = $('view'), r = c.getBoundingClientRect(); if (r.width) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); paint(); } }
function update() {
  const m = model, [n, pages] = counts(m, size, thick), pieces = build(m.id, size, thick);
  shape = solid(pieces, thick); paint();
  options($('sizes'), 'size', SIZES.map((s, i) => { const [a, b] = counts(m, i, thick); return [i, [s[0].toUpperCase() + s.slice(1), measure(m, i, thick), plural(a, 'piece'), plural(b, 'page')], i === size]; }), v => { size = v; update(); document.querySelector(`#sizes input[value="${v}"]`).focus({ preventScroll: true }); });
  $('thickBox').hidden = !usesThickness(m);
  options($('thick'), 'thick', THICK.map(t => [t, [t + ' mm'], t === thick]), v => { thick = v; store.set('thickness', v); update(); document.querySelector(`#thick input[value="${v}"]`).focus({ preventScroll: true }); });
  $('print').href = pdfName(m, size, thick); $('print').textContent = `Print ${plural(pages, 'page')}`;
  $('sheetsTitle').textContent = pages === 1 ? 'What you\'ll print' : `The ${pages} pages you'll print`;
  $('sheets').innerHTML = draw(pieces, `${m.name}, ${SIZES[size]}${usesThickness(m) ? `, ${thick} mm cardboard` : ''}`, m.kind === 'slot' || m.needsThickness ? 'Cut out the thin slots too' : '').map((p, i) => toSVG(p, `Page ${i + 1} of the ${m.name} template`)).join('');
}
let back = 0;
function route() {
  const m = byId[location.hash.slice(1)] || null, was = model; model = m; $('gallery').hidden = !!m; $('model').hidden = !m;
  if (!m) { document.title = title; scrollTo(0, back); if (was) tiles[MODELS.indexOf(was)].focus({ preventScroll: true }); return; }
  if (!was) back = scrollY; size = 1; cam = { ...angle(m), apart: 0 }; $('gap').value = 0;
  document.title = `${m.name} - ${title}`; $('name').textContent = m.name; $('stage').style.setProperty('--c', m.color); $('stage').classList.toggle('dark', isDark(m.color));
  $('view').setAttribute('aria-label', `${m.name} in 3D. Drag, or use the arrow keys, to turn it.`); $('apart').hidden = m.kind === 'flat' && !m.layered;
  $('steps').replaceChildren(...steps(m).map(s => { const l = document.createElement('li'), p = document.createElement('p'); p.textContent = s; l.append(p); return l; }));
  update(); scrollTo(0, 0); fitCanvas(); $('name').focus({ preventScroll: true });
}
$('gap').addEventListener('input', e => { cam.apart = +e.target.value; paint(); });
const v = $('view'); let grab = null;
const turn = (dx, dy) => { cam.yaw += dx; cam.pitch = Math.max(-1.3, Math.min(1.4, cam.pitch + dy)); paint(); };
v.addEventListener('pointerdown', e => { grab = [e.clientX, e.clientY]; v.setPointerCapture(e.pointerId); });
v.addEventListener('pointermove', e => { if (!grab) return; turn((e.clientX - grab[0]) * -.01, (e.clientY - grab[1]) * .01); grab = [e.clientX, e.clientY]; });
for (const n of ['pointerup', 'pointercancel']) v.addEventListener(n, () => { grab = null; });
v.addEventListener('keydown', e => { const d = { ArrowLeft: [.15, 0], ArrowRight: [-.15, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (d) { e.preventDefault(); turn(...d); } });
addEventListener('resize', () => model && fitCanvas()); addEventListener('hashchange', route); route();
