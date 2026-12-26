// Turns a finger drawing into layers: fills closed outlines, smooths, then shrinks the shape step by step.
import { bbox, inside, roomiest } from './geom.js';
import { contours, simplify } from './trace.js';
export const N = 280, BRUSH = 26; const PAD = 24, G = N + 2 * PAD;   // drawing size in dots, brush width in dots

// Split a mask into joined-up parts. Returns a part number for each dot, and the size of each part.
export function parts(on, n = N, want = 1) {
  const id = new Int32Array(n * n), size = [0], stack = [];
  for (let s = 0; s < n * n; s++) { if (id[s] || !!on[s] !== !!want) continue; const k = size.length; let c = 0; stack.push(s); id[s] = k;
    while (stack.length) { const i = stack.pop(), x = i % n; c++; for (const j of [x ? i - 1 : -1, x < n - 1 ? i + 1 : -1, i - n, i + n]) if (j >= 0 && j < n * n && !id[j] && !!on[j] === !!want) { id[j] = k; stack.push(j); } } size.push(c); }
  return { id, size, largest: size.indexOf(Math.max(...size.slice(1), 0), 1) };
}
// Fill every hole: empty dots that can't be reached from the edge.
export function fillHoles(on, n = N) {
  const { id } = parts(on, n, 0), open = new Set(); for (let i = 0; i < n; i++) for (const j of [i, (n - 1) * n + i, i * n, i * n + n - 1]) open.add(id[j]);
  let filled = 0; for (let i = 0; i < n * n; i++) if (!on[i] && !open.has(id[i])) { on[i] = 1; filled++; } return filled;
}
const FAR = 1e9;
function squared(f, n) {   // exact squared distance to the nearest dot where f = 0
  const v = new Int32Array(n), z = new Float64Array(n + 1), a = new Float64Array(n);
  const line = (get, set) => { for (let i = 0; i < n; i++) a[i] = get(i); let k = 0; z[0] = -FAR; z[1] = FAR;
    for (let q = 1; q < n; q++) { let s; do { const p = v[k]; s = (a[q] + q * q - a[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = FAR; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const p = v[k]; set(q, (q - p) * (q - p) + a[p]); } };
  for (let x = 0; x < n; x++) line(y => f[y * n + x], (y, d) => { f[y * n + x] = d; }); for (let y = 0; y < n; y++) line(x => f[y * n + x], (x, d) => { f[y * n + x] = d; }); return f;
}
function distance(on) { const a = new Float64Array(G * G), b = new Float64Array(G * G); for (let i = 0; i < a.length; i++) { a[i] = on[i] ? 0 : 1e6; b[i] = on[i] ? 1e6 : 0; } squared(a, G); squared(b, G); for (let i = 0; i < a.length; i++) a[i] = on[i] ? .5 - Math.sqrt(b[i]) : Math.sqrt(a[i]) - .5; return a; }
const less = (d, r) => { const o = new Uint8Array(d.length); for (let i = 0; i < o.length; i++) o[i] = d[i] < r ? 1 : 0; return o; };
const keepLargest = on => { const p = parts(on, G); for (let i = 0; i < on.length; i++) on[i] = p.id[i] === p.largest ? 1 : 0; return on; };
function blur(d, r) { for (let pass = 0; pass < 2; pass++) for (const step of [1, G]) { const o = d.slice(), other = G + 1 - step; for (let a = 0; a < G; a++) { const s = a * other; let sum = 0; for (let k = 0; k <= 2 * r; k++) sum += o[s + k * step]; for (let k = r; k < G - r; k++) { d[s + k * step] = sum / (2 * r + 1); if (k + r + 1 < G) sum += o[s + (k + r + 1) * step] - o[s + (k - r) * step]; } } } return d; }

// mask: N x N dots, row 0 at the top. Returns layers of outlines (y up, about 100 across), or null if there is too little to cut.
export function toLayers(mask) {
  let on = new Uint8Array(G * G); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (mask[y * N + x]) on[(G - 1 - y - PAD) * G + x + PAD] = 1;
  keepLargest(on); const box = () => { let a = G, b = G, c = -1, d = -1; for (let i = 0; i < on.length; i++) if (on[i]) { const x = i % G, y = (i - x) / G; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } return Math.max(c - a, d - b) + 1; };
  const across = box(); if (across < 50) return null; const u = across / 100;
  on = less(distance(less(distance(on), 3 * u)), -3 * u); fillHoles(on, G);        // round the inside corners
  on = keepLargest(less(distance(less(distance(on), -2.4 * u)), 2.4 * u));         // drop slivers, round the outside corners
  const d = distance(on), layers = []; let below = null;
  for (const [i, r] of [0, 5.5, 12.5].entries()) {
    let ps = contours(blur(i ? distance(less(distance(less(d, -(r + 2.4) * u)), 2.4 * u)) : d.slice(), 2), G, G).map(p => simplify(p.map(([x, y]) => [x / u, y / u]), .06)).map(p => [p, roomiest(p)]).filter(([, q]) => i === 0 || q[2] > 4.6);
    ps = ps.filter(([, q]) => !below || below.some(b => inside(b, q[0], q[1]))).sort((a, b) => b[1][2] - a[1][2]).slice(0, i ? 4 : 1).map(q => q[0]); if (!ps.length) break; layers.push(ps); below = ps; }
  if (!layers.length) return null; const b = bbox(layers[0]); return layers.map(l => l.map(p => p.map(([x, y]) => [x - (b[0] + b[2]) / 2, y - b[1]])));
}
