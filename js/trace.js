// Marching squares: closed outlines where a grid of values crosses zero, and a point thinner.
import { area } from './geom.js';
export function contours(v, nx, ny, h = 1, x0 = 0, y0 = 0) {
  const segs = new Map(), pt = new Map();
  const ex = (i, j) => { const k = `h${i},${j}`; if (!pt.has(k)) { const a = v[j * nx + i], b = v[j * nx + i + 1]; pt.set(k, [x0 + (i + a / (a - b)) * h, y0 + j * h]); } return k; };
  const ey = (i, j) => { const k = `v${i},${j}`; if (!pt.has(k)) { const a = v[j * nx + i], b = v[(j + 1) * nx + i]; pt.set(k, [x0 + i * h, y0 + (j + a / (a - b)) * h]); } return k; };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = v[j * nx + i] < 0, b = v[j * nx + i + 1] < 0, c = v[(j + 1) * nx + i + 1] < 0, d = v[(j + 1) * nx + i] < 0, m = a | b << 1 | c << 2 | d << 3;
    if (m === 0 || m === 15) continue;
    const B = () => ex(i, j), R = () => ey(i + 1, j), T = () => ex(i, j + 1), L = () => ey(i, j), add = (p, q) => segs.set(p, q);   // inside on the left
    ({ 1: () => add(B(), L()), 2: () => add(R(), B()), 3: () => add(R(), L()), 4: () => add(T(), R()), 5: () => { add(B(), L()); add(T(), R()); }, 6: () => add(T(), B()), 7: () => add(T(), L()), 8: () => add(L(), T()), 9: () => add(B(), T()), 10: () => { add(R(), B()); add(L(), T()); }, 11: () => add(R(), T()), 12: () => add(L(), R()), 13: () => add(B(), R()), 14: () => add(L(), B()) })[m]();
  }
  const out = [];
  while (segs.size) { const s = segs.keys().next().value, p = []; let k = s; while (segs.has(k)) { p.push(pt.get(k)); const n = segs.get(k); segs.delete(k); k = n; } if (k !== s) throw Error('open outline: box too small'); out.push(p); }
  return out.filter(p => Math.abs(area(p)) > 4);
}
export function simplify(p, tol = 0.04) {
  const keep = new Uint8Array(p.length); const n = p.length, half = p.reduce((b, q, i) => Math.hypot(q[0] - p[0][0], q[1] - p[0][1]) > Math.hypot(p[b][0] - p[0][0], p[b][1] - p[0][1]) ? i : b, 0);
  const go = (a, b) => { const A = p[a % n], B = p[b % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; let m = 0, k = -1; for (let i = a + 1; i < b; i++) { const q = p[i % n], d = Math.abs((B[0] - A[0]) * (A[1] - q[1]) - (A[0] - q[0]) * (B[1] - A[1])) / L; if (d > m) { m = d; k = i; } } if (m > tol) { go(a, k); go(k, b); } else keep[a % n] = keep[b % n] = 1; };
  go(0, half); go(half, n); return p.filter((_, i) => keep[i]);
}
