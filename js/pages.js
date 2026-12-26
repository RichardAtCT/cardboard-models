// Lays pieces out on A4 and describes each page as a list of lines and words (millimetres, y down).
import { bbox, map, edgeDist, sdPoly, roomiest, inside } from './geom.js';
export const A4 = [210, 297];
const M = 10, TOP = 34, C = 3, NX = Math.floor((A4[0] - 2 * M) / C), NY = Math.floor((A4[1] - TOP - M) / C);
export const CUT = '#0b4fd1', NEXT = '#e2570a', INK = '#1b1b1b';

function masks(poly) {   // poly has its bbox corner at 0,0
  const [, , w, h] = bbox([poly]), nx = Math.max(1, Math.ceil(w / C - 1e-6)), ny = Math.max(1, Math.ceil(h / C - 1e-6)), solid = [], halo = [];
  for (let j = -2; j < ny + 2; j++) for (let i = -2; i < nx + 2; i++) { const d = sdPoly(poly, (i + .5) * C, (j + .5) * C); if (d < 2.13 && i >= 0 && j >= 0 && i < nx && j < ny) solid.push([i, j, d]); if (d < 6.2) halo.push([i, j]); }
  solid.sort((a, b) => Math.abs(b[2]) - Math.abs(a[2])); return { nx, ny, solid, halo };
}
export function layout(pieces) {
  const cache = new Map(), pages = [];
  const items = pieces.map((p, i) => { const b = bbox([p.poly]); return { p, i, size: (b[2] - b[0]) * (b[3] - b[1]) }; }).sort((a, b) => b.size - a.size || a.i - b.i);
  for (const { p, i } of items) {
    if (!cache.has(p.poly)) cache.set(p.poly, [0, 1, 2, 3].map(r => { const rot = (x, y) => [[x, -y], [y, x], [-x, y], [-y, -x]][r], q = map(p.poly, rot), b = bbox([q]); return { f: (x, y) => { const [u, v] = rot(x, y); return [u - b[0], v - b[1]]; }, ...masks(map(q, (x, y) => [x - b[0], y - b[1]])) }; }));
    let done = false;
    for (let n = 0; !done; n++) {
      const page = pages[n] ||= { used: new Uint8Array(NX * NY), items: [] }; let best = null;
      for (const o of cache.get(p.poly)) { if (o.nx > NX || o.ny > NY) continue;
        search: for (let y = 0; y <= NY - o.ny; y++) { if (best && y + o.ny >= best.end) break; for (let x = 0; x <= NX - o.nx; x++) { let ok = true; for (const [a, b] of o.solid) if (page.used[(y + b) * NX + x + a]) { ok = false; break; } if (ok) { best = { o, x, y, end: y + o.ny }; break search; } } } }
      if (best) { for (const [a, b] of best.o.halo) { const x = best.x + a, y = best.y + b; if (x >= 0 && y >= 0 && x < NX && y < NY) page.used[y * NX + x] = 1; } const { o, x, y } = best; page.items.push({ piece: p, i, f: (a, b) => { const [u, v] = o.f(a, b); return [u + M + x * C, v + TOP + y * C]; } }); done = true; }
      else if (!page.items.length) throw Error('piece does not fit on A4: ' + p.label);
    }
  }
  return pages.map(p => p.items.sort((a, b) => a.i - b.i));
}

// Where words of a given width (per mm of height) can be largest without touching any of the lines.
function place(outer, lines, ratio, max, tall = 1, own = null, holes = []) {
  const within = (x, y) => inside(outer, x, y) && (!own || inside(own, x, y)) && !holes.some(h => inside(h, x, y));
  const [a, b, c, d] = bbox([outer]); let best = { x: 0, y: 0, h: 0 }; const N = 18, near = (x, y) => { let m = edgeDist(outer, x, y); for (const l of lines) for (const [u, v] of l) m = Math.min(m, Math.hypot(u - x, v - y)); for (const h of holes) m = Math.min(m, edgeDist(h, x, y)); return m; };
  const mid = [(a + c) / 2, (b + d) / 2], pts = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) pts.push([a + (c - a) * i / N, b + (d - b) * j / N]); pts.push(roomiest(outer));
  const spots = pts.filter(p => within(p[0], p[1])).map(p => [p[0], p[1], near(p[0], p[1])]).sort((p, q) => q[2] - p[2]);
  const fits = (x, y, h) => { const w = ratio * h / 2 + .8, t = tall * h / 2 + .6, k = Math.max(2, Math.ceil(w / t)); for (let i = 0; i <= k; i++) { const u = x - w + 2 * w * i / k; for (const v of [y - t, y, y + t]) if (!within(u, v) || near(u, v) < .5) return false; } return true; };
  for (const [x, y, r] of spots) { const top = Math.min(max, 2 * r / tall); if (top <= best.h * 1.03) continue; let lo = best.h * 1.03, hi = top; if (!fits(x, y, lo || .5)) continue; for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; fits(x, y, m) ? lo = m : hi = m; } best = { x, y, h: lo }; if (best.h > max * .97) break; }
  return best;
}
const wide = (s, bold) => [...s].reduce((n, c) => n + (' ,.1ilt'.includes(c) ? .3 : /[A-Z]/.test(c) ? .72 : .57), 0) * (bold ? 1.04 : 1);
export function draw(pieces, title, note) {
  const sheets = layout(pieces);
  return sheets.map((items, n) => {
    const out = [], line = (pts, stroke, w, o = {}) => out.push({ pts, stroke, w, ...o }), text = (str, x, y, h, o = {}) => out.push({ str, x, y, h, color: INK, ...o });
    text(title, M, 16, 6.2, { bold: true }); text(`Page ${n + 1} of ${sheets.length}`, 200, 16, 4, { end: true });
    line([[M, 24], [M + 100, 24]], INK, .5); for (let i = 0; i <= 10; i++) line([[M + i * 10, i % 5 ? 22.8 : 21.4], [M + i * 10, 24]], INK, .35);
    text('This line must measure 10 cm. If not, print again at 100%.', M, 28.6, 3.3);
    line([[126, 20.5], [140, 20.5]], CUT, .7); text('Cut on the solid blue line', 143, 21.6, 3.3);
    if (pieces.some(p => p.guides.length)) { line([[126, 26], [140, 26]], NEXT, .5, { dash: [2.4, 1.6] }); text('Glue the next piece here', 143, 27.1, 3.3); }
    else if (pieces.some(p => p.inner?.length)) { line([[126, 26], [140, 26]], NEXT, .5, { dash: [2.4, 1.6] }); text('Colour this in, or cut it out', 143, 27.1, 3.3); }
    else if (note) text(note, 126, 27.1, 3.3);
    for (const { piece: p, f } of items) {
      line(map(p.poly, f), CUT, .6, { close: true, cut: p.label });
      const own = map(p.poly, f), lines = [], holes = (p.inner || []).map(h => map(h, f)); let spot = null; for (const h of holes) line(h, NEXT, .4, { close: true, dash: [2.4, 1.6] });
      for (const g of p.guides) for (const l of g.lines) { const q = map(l, f); lines.push(q); line(q, NEXT, .4, { dash: [2.4, 1.6], guide: g.label }); }
      if (p.guides.length > 1) for (const g of p.guides) { const inner = map(g.poly, f), q = place(inner, [own], wide(g.label, 1), 4.2, 1, own); if (q.h > 2) { text(g.label, q.x, q.y + q.h * .36, q.h, { mid: true, color: NEXT, bold: true }); const w = wide(g.label, 1) * q.h / 2; lines.push([[q.x - w, q.y], [q.x, q.y], [q.x + w, q.y]]); } }
      const sub = p.level ? `${p.level} on top, edges level` : p.guides.length === 1 ? `${p.guides[0].label} here` : '';
      if (sub) { const area = p.guides.length ? map(p.guides[0].poly, f) : own, r = Math.max(wide(p.label, 1), wide(sub) * .4), q = place(area, [own], r, 9, 1.75, own); if (q.h >= (p.level ? 5 : 5.6)) spot = { ...q, two: true }; }
      spot ||= place(own, lines, wide(p.label, 1), 9, 1, null, holes);
      if (spot.h < 3) spot = place(own, [], wide(p.label, 1), 9, 1, null, holes);
      const { x, y, h, two } = spot; text(p.label, x, y + h * (two ? .08 : .36), h, { mid: true, bold: true, label: true }); if (two) text(sub, x, y + h * .72, h * .4, { mid: true, color: NEXT });
    }
    return out;
  });
}

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), num = n => +n.toFixed(2);
export const toSVG = (page, label) => `<svg viewBox="0 0 210 297" role="img" aria-label="${esc(label)}"><rect width="210" height="297" fill="#fff"/>` + page.map(o => o.pts
  ? `<path d="M${o.pts.map(p => num(p[0]) + ' ' + num(p[1])).join('L')}${o.close ? 'Z' : ''}" fill="none" stroke="${o.stroke}" stroke-width="${o.w}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''} stroke-linejoin="round"/>`
  : `<text x="${num(o.x)}" y="${num(o.y)}" font-size="${num(o.h)}" fill="${o.color}" font-family="Helvetica,Arial,sans-serif"${o.bold ? ' font-weight="700"' : ''}${o.mid ? ' text-anchor="middle"' : o.end ? ' text-anchor="end"' : ''}>${esc(o.str)}</text>`).join('') + '</svg>';
