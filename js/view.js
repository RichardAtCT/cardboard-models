// Draws cardboard pieces in 3D on a plain canvas (its own depth buffer, no WebGL), with the wavy cardboard edge.
import { area } from './geom.js';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const FACE = [214, 166, 106], EDGE = [178, 128, 74], LIGHT = [-.3, .75, .8];
export function solid(pieces, t) {
  const c = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const p of pieces) for (const [x, y] of p.poly) for (const z of [0, t]) { const q = add(add(add(p.o, p.u, x), p.v, y), p.n, z); for (let i = 0; i < 3; i++) { c[i] = Math.min(c[i], q[i]); c[i + 3] = Math.max(c[i + 3], q[i]); } }
  const centre = [0, 1, 2].map(i => (c[i] + c[i + 3]) / 2), radius = Math.hypot(c[3] - c[0], c[4] - c[1], c[5] - c[2]) / 2;
  return { pieces: pieces.map(p => ({ ...p, poly: area(p.poly) < 0 ? [...p.poly].reverse() : p.poly })), t, centre, radius };
}
export function render(canvas, s, { yaw = .6, pitch = .35, apart = 0, zoom = 1 } = {}) {
  const W = canvas.width, H = canvas.height, ctx = canvas.getContext('2d'), img = ctx.createImageData(W, H), px = img.data, zb = new Float32Array(W * H).fill(-1e9), id = new Int16Array(W * H);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), X = [cy, 0, -sy], Z = [sy * cp, sp, cy * cp], Y = [-sy * sp, cp, -cy * sp];
  const gap = apart * Math.max(s.t * 2.2, s.radius * .16), far = Math.max(...s.pieces.map(p => Math.hypot(...p.ex))), k = Math.min(W, H) * .47 * zoom / (s.radius + gap * far * .8), L = 1 / Math.hypot(...LIGHT);
  const shade = n => .62 + .42 * Math.max(0, dot(n, LIGHT) * L);
  // Fill one flat polygon; colour(x, y, depth) is asked for every pixel.
  const fill = (pts, colour, tag) => {
    const [a, b] = pts; let c, det = 0; for (let i = 2; i < pts.length; i++) { const e = (b[0] - a[0]) * (pts[i][1] - a[1]) - (b[1] - a[1]) * (pts[i][0] - a[0]); if (Math.abs(e) > Math.abs(det)) { det = e; c = pts[i]; } } if (Math.abs(det) < 1e-6) return;
    const gx = ((b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1])) / det, gy = ((c[2] - a[2]) * (b[0] - a[0]) - (b[2] - a[2]) * (c[0] - a[0])) / det;
    let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.max(0, Math.ceil(y0 - .5)); y <= Math.min(H - 1, y1 - .5); y++) { const yc = y + .5, xs = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const p = pts[j], q = pts[i]; if ((p[1] > yc) !== (q[1] > yc)) xs.push(p[0] + (yc - p[1]) * (q[0] - p[0]) / (q[1] - p[1])); } xs.sort((m, n) => m - n);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil(xs[i] - .5)); x <= Math.min(W - 1, xs[i + 1] - .5); x++) { const z = a[2] + gx * (x + .5 - a[0]) + gy * (yc - a[1]), n = y * W + x; if (z > zb[n]) { zb[n] = z; id[n] = tag; const col = colour(x + .5, yc), o = n * 4; px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = 255; } } } };
  s.pieces.forEach((p, i) => {
    const o = add(add(p.o, p.ex, gap), s.centre, -1), pr = (x, y, z) => { const q = add(add(add(o, p.u, x), p.v, y), p.n, z); return [W / 2 + dot(q, X) * k, H / 2 - dot(q, Y) * k, dot(q, Z) * k]; }, front = dot(p.n, Z) > 0, f = shade(front ? p.n : p.n.map(v => -v)), c = FACE.map(v => Math.min(255, v * f * (i % 2 ? 1.05 : 1)));
    fill(p.poly.map(([x, y]) => pr(x, y, front ? s.t : 0)), () => c, i * 2 + 1); for (const h of p.inner || []) fill(h.map(([x, y]) => pr(x, y, front ? s.t + .05 : -.05)), () => c.map(v => v * .42), i * 2 + 1);
    let run = 0; const wave = s.t * 1.7;
    for (let a = 0; a < p.poly.length; a++) { const [x0, y0] = p.poly[a], [x1, y1] = p.poly[(a + 1) % p.poly.length], l = Math.hypot(x1 - x0, y1 - y0); if (!l) continue;
      const nx = (y1 - y0) / l, ny = (x0 - x1) / l, n = add([p.u[0] * nx, p.u[1] * nx, p.u[2] * nx], p.v, ny), r0 = run; run += l; if (dot(n, Z) <= 0) continue;
      const A = pr(x0, y0, 0), B = pr(x1, y1, 0), D = pr(x0, y0, s.t), g = shade(n), ux = B[0] - A[0], uy = B[1] - A[1], vx = D[0] - A[0], vy = D[1] - A[1], det = ux * vy - uy * vx, big = k * s.t > 3.5;
      fill([A, B, pr(x1, y1, s.t), D], (x, y) => { const qx = x - A[0], qy = y - A[1], u = (qx * vy - qy * vx) / det, v = (ux * qy - uy * qx) / det, liner = v < .16 || v > .84, w = .5 + .3 * Math.sin((r0 + u * l) / wave * 2 * Math.PI), on = Math.abs(v - w) < .13, m = g * (liner ? 1.12 : big ? (on ? 1.08 : .56) : .82); return [EDGE[0] * m, EDGE[1] * m, EDGE[2] * m]; }, i * 2 + 2); }
  });
  // A darker line wherever one piece meets another, so the layers read clearly.
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const n = y * W + x; if (!id[n]) continue; const a = id[n - 1], b = id[n - W]; if (a !== id[n] || b !== id[n]) { const d = (a && a + a % 2 === id[n] + id[n] % 2 && b && b + b % 2 === id[n] + id[n] % 2) ? .86 : .6, o = n * 4; px[o] *= d; px[o + 1] *= d; px[o + 2] *= d; } }
  ctx.putImageData(img, 0, 0);
}
