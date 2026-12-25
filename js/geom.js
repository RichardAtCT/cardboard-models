// Small 2D polygon helpers. A polygon is an array of [x, y] points in millimetres, y up.
export const area = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s / 2; };
export const bbox = ps => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of ps) for (const [x, y] of p) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return [a, b, c, d]; };
export const map = (p, f) => p.map(([x, y]) => f(x, y));
export const mirror = p => p.map(([x, y]) => [-x, y]).reverse();

export const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };

export const edgeDist = (p, x, y) => { let m = 1e18; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const ax = p[j][0], ay = p[j][1], dx = p[i][0] - ax, dy = p[i][1] - ay; const l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0; const ex = x - ax - t * dx, ey = y - ay - t * dy, q = ex * ex + ey * ey; if (q < m) m = q; } return Math.sqrt(m); };

// Distance to the outline, negative inside.
export const sdPoly = (p, x, y) => (inside(p, x, y) ? -1 : 1) * edgeDist(p, x, y);

// The roomiest point in a polygon, optionally away from other spots. Returns [x, y, radius].
export function roomiest(p, avoid = []) {
  const [a, b, c, d] = bbox([p]); let best = [0, 0, -1], n = 26;
  const score = (x, y) => { if (!inside(p, x, y)) return -1; let s = edgeDist(p, x, y); for (const [u, v, r = 1] of avoid) s = Math.min(s, Math.max(0, Math.hypot(x - u, y - v) - r)); return s; };
  const scan = (x0, y0, w, h) => { for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const x = x0 + w * i / n, y = y0 + h * j / n, s = score(x, y); if (s > best[2] + 1e-6) best = [x, y, s]; } };
  scan(a, b, c - a, d - b); const w = (c - a) / n * 2, h = (d - b) / n * 2; scan(best[0] - w / 2, best[1] - h / 2, w, h); return best;
}

// Cut a straight slot of width w into a polygon, centred on x = cx, entering from the bottom or the top and ending at y = to.
export function slot(p, cx, w, to, from) {
  const dir = from === 'bottom' ? 1 : -1, xs = [cx - w / 2, cx + w / 2], hit = [];
  for (const x of xs) { let best = null; for (let i = 0; i < p.length; i++) { const A = p[i], B = p[(i + 1) % p.length]; if ((A[0] - x) * (B[0] - x) > 0 || A[0] === B[0]) continue; const y = A[1] + (x - A[0]) * (B[1] - A[1]) / (B[0] - A[0]); if (!best || y * dir < best.y * dir) best = { i, y }; } if (!best) throw Error('slot misses the shape'); hit.push({ x, ...best }); }
  // Walk the outline counter-clockwise: keep the long way round, replace the mouth of the slot.
  const ccw = area(p) > 0, [first, last] = (from === 'bottom') === ccw ? [hit[0], hit[1]] : [hit[1], hit[0]];
  const out = [[first.x, first.y], [first.x, to], [last.x, to], [last.x, last.y]];
  for (let k = (last.i + 1) % p.length, n = 0; n < p.length; k = (k + 1) % p.length, n++) { out.push(p[k]); if (k === first.i) break; }
  return out;
}

export const circle = (r, n = 72, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i * 2 * Math.PI / n), cy + r * Math.sin(i * 2 * Math.PI / n)]);
