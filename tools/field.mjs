// Shapes are drawn as distance fields, then traced into smooth outlines with no sharp inside corners.
import { sdPoly, bbox, area } from '../js/geom.js';
export const cir = (x, y, r) => (a, b) => Math.hypot(a - x, b - y) - r;
export const cap = (x1, y1, r1, x2, y2, r2 = r1) => (a, b) => { const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((a - x1) * dx + (b - y1) * dy) / (dx * dx + dy * dy))); return Math.hypot(a - x1 - t * dx, b - y1 - t * dy) - r1 - (r2 - r1) * t; };
export const ell = (x, y, rx, ry, deg = 0) => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return (a, b) => { const u = (a - x) * c + (b - y) * s, v = -(a - x) * s + (b - y) * c, k = Math.hypot(u / rx, v / ry), g = Math.hypot(u / rx / rx, v / ry / ry); return g < 1e-9 ? -Math.min(rx, ry) : k * (k - 1) / g; }; };
export const poly = (p, r = 0) => (a, b) => sdPoly(p, a, b) - r;
export const box = (x, y, X, Y, r = 0) => poly([[x + r, y + r], [X - r, y + r], [X - r, Y - r], [x + r, Y - r]], r);
export const above = y => (a, b) => y - b;
export const U = (...f) => (a, b) => Math.min(...f.map(g => g(a, b)));
export const I = (...f) => (a, b) => Math.max(...f.map(g => g(a, b)));
export const minus = (f, g) => (a, b) => Math.max(f(a, b), -g(a, b));
export const S = (k, ...f) => (a, b) => f.map(g => g(a, b)).reduce((p, q) => { const h = Math.max(k - Math.abs(p - q), 0) / k; return Math.min(p, q) - h * h * k / 4; });
export const grow = (f, d) => (a, b) => f(a, b) - d;
export const flip = f => (a, b) => Math.min(f(a, b), f(-a, b));   // mirror left-right

// Marching squares: every closed outline of field = 0 inside the box.
export function trace(f, [x0, y0, x1, y1], h = 0.6) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = f(x0 + i * h, y0 + j * h) || 1e-9;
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
const inflate = (b, d) => [b[0] - d, b[1] - d, b[2] + d, b[3] + d];
const many = ps => (a, b) => { let n = 0, m = 1e9; for (const p of ps) { const d = sdPoly(p, a, b); if (d < 0) n++; m = Math.min(m, Math.abs(d)); } return n % 2 ? -m : m; };
export const offset = (ps, d, h) => (ps = ps.map(p => simplify(p, 0.008)), trace((a, b) => many(ps)(a, b) - d, inflate(bbox(ps), Math.max(d, 0) + 2.3), h));
// Round outside corners to at least ro and inside corners to at least ri.
export const soften = (ps, ro, ri) => { if (ri) ps = offset(offset(ps, ri), -ri); if (ro) ps = offset(offset(ps, -ro), ro); return ps; };
export function simplify(p, tol = 0.04) {
  const keep = new Uint8Array(p.length); const n = p.length, half = p.reduce((b, q, i) => Math.hypot(q[0] - p[0][0], q[1] - p[0][1]) > Math.hypot(p[b][0] - p[0][0], p[b][1] - p[0][1]) ? i : b, 0);
  const go = (a, b) => { const A = p[a % n], B = p[b % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; let m = 0, k = -1; for (let i = a + 1; i < b; i++) { const q = p[i % n], d = Math.abs((B[0] - A[0]) * (A[1] - q[1]) - (A[0] - q[0]) * (B[1] - A[1])) / L; if (d > m) { m = d; k = i; } } if (m > tol) { go(a, k); go(k, b); } else keep[a % n] = keep[b % n] = 1; };
  go(0, half); go(half, n); return p.filter((_, i) => keep[i]);
}
export const shape = (f, { ro = 2.2, ri = 2.2, box = [-80, -60, 80, 132] } = {}) => soften(trace(f, box), ro, ri);
export const inset = (ps, d) => soften(offset(ps, -d), 2, 2);
