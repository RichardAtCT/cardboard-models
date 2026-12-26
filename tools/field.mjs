// Shapes are drawn as distance fields, then traced into smooth outlines with no sharp inside corners.
import { sdPoly, bbox } from '../js/geom.js';
import { contours, simplify } from '../js/trace.js';
export { simplify };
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
  return contours(v, nx, ny, h, x0, y0);
}
const inflate = (b, d) => [b[0] - d, b[1] - d, b[2] + d, b[3] + d];
const many = ps => (a, b) => { let n = 0, m = 1e9; for (const p of ps) { const d = sdPoly(p, a, b); if (d < 0) n++; m = Math.min(m, Math.abs(d)); } return n % 2 ? -m : m; };
export const offset = (ps, d, h) => (ps = ps.map(p => simplify(p, 0.008)), trace((a, b) => many(ps)(a, b) - d, inflate(bbox(ps), Math.max(d, 0) + 2.3), h));
// Round outside corners to at least ro and inside corners to at least ri.
export const soften = (ps, ro, ri) => { if (ri) ps = offset(offset(ps, ri), -ri); if (ro) ps = offset(offset(ps, -ro), ro); return ps; };
export const shape = (f, { ro = 2.2, ri = 2.2, box = [-80, -60, 80, 132] } = {}) => soften(trace(f, box), ro, ri);
export const inset = (ps, d) => soften(offset(ps, -d), 2, 2);
