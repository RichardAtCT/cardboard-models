// Checks every template: page margins, spacing, numbering, guide lines, slots, thin spots and whether models stand up.
import { MODELS, SIZES, THICK, build, usesThickness, pdfName } from '../js/models.js';
import { draw } from '../js/pages.js'; import { bad, say, thin, inspect } from './inspect.mjs'; import info from '../js/info.js';
import { readFileSync } from 'node:fs'; import { inflateSync } from 'node:zlib';
let templates = 0, sheets = 0;
for (const m of MODELS) for (const t of usesThickness(m) ? THICK : [4]) for (let s = 0; s < 3; s++) {
  const w = `${m.id} ${SIZES[s]} ${t}mm`, ps = build(m.id, s, t), pages = draw(ps, 'x', ''); templates++; sheets += pages.length;
  if (info[m.id][t][s].join() !== [ps.length, pages.length].join()) say(w, 'counts are out of date');
  const labels = ps.map(p => p.label), layered = m.kind === 'side' || m.kind === 'up';
  if (layered) for (const h of m.kind === 'side' || m.halves ? ['A', 'B'] : ['']) { const own = labels.filter(l => l.startsWith(h)); own.forEach((l, i) => l === h + (i + 1) || say(w, 'numbering ' + own)); }
  inspect(w, m.id, ps, pages, layered);
  // the finished PDF: A4, same number of pages, a 100 mm ruler and one closed path per piece
  const pdf = readFileSync(new URL('../' + pdfName(m, s, t), import.meta.url)), raw = pdf.toString('latin1'); if ((raw.match(/MediaBox\[0 0 595.276 841.89\]/g) || []).length !== pages.length) say(w, 'pdf pages');
  let paths = 0; for (const x of raw.matchAll(/FlateDecode\/Length (\d+)>>stream\n/g)) { const st = x.index + x[0].length, txt = inflateSync(pdf.subarray(st, st + +x[1])).toString('latin1'); paths += (txt.match(/ l s$|l\ns$|^s$/gm) || []).length; const r = txt.match(/\n([\d.]+) ([\d.]+) m ([\d.]+) \2 l\n/); if (!r || Math.abs((r[3] - r[1]) / 72 * 25.4 - 100) > .01) say(w, 'pdf ruler'); } if (paths !== ps.length) say(w, `pdf has ${paths} outlines, expected ${ps.length}`);
  // standing: the balance point must sit over the feet
  if ((['dinosaur', 'elephant', 'cat', 'car', 'rocket', 'whale'].includes(m.id) || m.kind === 'slot')) { let A = 0, X = 0, lo = 1e9, hi = -1e9, y0 = 1e9; const pts = [];
    for (const p of ps) { let a = 0, cx = 0; p.poly.forEach((q, i) => { const r = p.poly.at(i - 1), k = r[0] * q[1] - q[0] * r[1]; a += k / 2; cx += (r[0] + q[0]) * k / 6; }); const f = p.o[0] + p.u[0] * cx / a; A += Math.abs(a); X += Math.abs(a) * f; for (const [x, y] of p.poly) pts.push([p.o[0] + p.u[0] * x + p.v[0] * y, p.o[1] + p.v[1] * y]); }
    for (const q of pts) y0 = Math.min(y0, q[1]); for (const q of pts) if (q[1] < y0 + 1) { lo = Math.min(lo, q[0]); hi = Math.max(hi, q[0]); } const c = X / A; if (s === 1 && t === 4) console.log(`${m.id}: balance ${c.toFixed(0)}, feet ${lo.toFixed(0)} to ${hi.toFixed(0)} mm`); if (c < lo + 3 || c > hi - 3) say(w, `tips over: balance ${c.toFixed(0)}, feet ${lo.toFixed(0)} to ${hi.toFixed(0)}`); }
}
console.log('narrowest spots, mm:', Object.entries(thin).map(([k, [v, w]]) => `${k} ${v.toFixed(1)} (${w})`).join('; '));
console.log(`${templates} templates, ${sheets} pages, ${bad.length} problems`); for (const b of bad.slice(0, 60)) console.log(' -', b); process.exitCode = bad.length ? 1 : 0;
