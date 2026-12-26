// Draws many random scribbles and checks that each one still makes a template that can be cut.
import { N, BRUSH, fillHoles, toLayers } from '../js/drawing.js'; import shapes from '../js/shapes.js'; import { build, SIZES } from '../js/models.js'; import { draw } from '../js/pages.js'; import { bad, thin, inspect } from './inspect.mjs';
let seed = +process.argv[2] || 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, many = +process.argv[3] || 40; let made = 0, most = [0, 0], slow = 0;
for (let k = 0; k < many; k++) {
  const on = new Uint8Array(N * N), dab = (x, y, r = BRUSH / 2) => { for (let j = Math.max(0, Math.ceil(y - r)); j <= Math.min(N - 1, y + r); j++) for (let i = Math.max(0, Math.ceil(x - r)); i <= Math.min(N - 1, x + r); i++) if ((i - x) ** 2 + (j - y) ** 2 <= r * r) on[j * N + i] = 1; };
  for (let s = 0, n = 1 + rnd() * 5 | 0; s < n; s++) { let x = 40 + rnd() * 200, y = 40 + rnd() * 200, a = rnd() * 7; const bend = (rnd() - .5) * .08, l = 60 + rnd() * 500; for (let i = 0; i < l; i++) { dab(x, y); a += bend + (rnd() - .5) * .15; x = Math.max(0, Math.min(N, x + Math.cos(a))); y = Math.max(0, Math.min(N, y + Math.sin(a))); } fillHoles(on); }
  const t0 = performance.now(), layers = toLayers(on); slow = Math.max(slow, performance.now() - t0); if (!layers) continue; made++; shapes.mine = layers;
  for (let s = 0; s < 3; s++) { const ps = build('mine', s, 3), pages = draw(ps, 'x', ''); inspect(`scribble ${k} ${SIZES[s]}`, 'scribble ' + SIZES[s], ps, pages, true); most = [Math.max(most[0], ps.length), Math.max(most[1], pages.length)]; }
}
console.log(`${made} of ${many} scribbles made; most pieces ${most[0]}, most pages ${most[1]}, slowest ${slow.toFixed(0)} ms; narrowest ${Object.entries(thin).map(([k, v]) => `${k.slice(9)} ${v[0].toFixed(1)} mm`).join(', ')}; ${bad.length} problems`); for (const b of bad.slice(0, 20)) console.log(' -', b); process.exitCode = bad.length ? 1 : 0;
