// Turns typed letters and numbers into outlines by drawing each one large and tracing it.
import { area, bbox, inside } from './geom.js';
import { contours, simplify } from './trace.js';
const G = 360, FONT = 200, BASE = 250, LEFT = 60, cache = new Map();
const family = `${FONT}px Londrina, Impact, sans-serif`;
export const ready = () => document.fonts.load(`900 ${family}`).catch(() => {});
let ctx, cap = 0;
function scan(ch) {
  if (!ctx) { const c = document.createElement('canvas'); c.width = c.height = G; ctx = c.getContext('2d', { willReadFrequently: true }); }
  ctx.clearRect(0, 0, G, G); ctx.font = `900 ${family}`; ctx.fillText(ch, LEFT, BASE);
  const px = ctx.getImageData(0, 0, G, G).data, v = new Float64Array(G * G); for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const edge = !x || !y || x === G - 1 || y === G - 1; v[(G - 1 - y) * G + x] = edge ? 1 : 127.5 - px[(y * G + x) * 4 + 3] || 1e-9; }
  return contours(v, G, G).map(p => p.map(([x, y]) => [x - LEFT, y - (G - 1 - BASE) ]));
}
// One entry per solid part of the letter, scaled so that a capital is 1 tall. inner = the middles, as in O or A.
export function letter(ch) {
  if (cache.has(ch)) return cache.get(ch);
  if (!cap) { const b = bbox(scan('H')); cap = b[3] - b[1]; }
  const all = scan(ch).map(p => simplify(p, .12).map(([x, y]) => [x / cap, y / cap])), solid = all.filter(p => area(p) > .004), holes = all.filter(p => area(p) < -.002);
  const out = solid.map(poly => ({ poly, inner: holes.filter(h => inside(poly, ...h[0])) })); cache.set(ch, out); return out;
}
