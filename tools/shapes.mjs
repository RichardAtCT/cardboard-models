// Every silhouette on the site, drawn from scratch. Run `node tools/build.mjs` after changing anything here.
import { writeFileSync } from 'node:fs';
import { cir, cap, ell, poly, box, above, U, I, minus, S, flip, grow, trace, offset, soften, shape, inset, simplify } from './field.mjs';
import { mirror, map, bbox } from '../js/geom.js';

const legs = (x, top, r1, r2) => I(cap(x, top, r1, x, 4, r2), above(0));
const one = (f, o) => shape(f, o);
const star = (n, R, r, a0 = 90) => Array.from({ length: 2 * n }, (_, i) => { const a = (a0 + i * 180 / n) * Math.PI / 180, q = i % 2 ? r : R; return [q * Math.cos(a), q * Math.sin(a)]; });
const at = (ps, x, y, s = 1) => ps.map(p => map(p, (a, b) => [a * s + x, b * s + y]));
const M = {};

// ---- side stacks: layers[0] is the middle, later layers go outwards. Two mirrored halves are cut. ----
{ const h = Array.from({ length: 160 }, (_, i) => { const t = i / 160 * 2 * Math.PI; return [-48 * Math.sin(t) ** 3, 3 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });
  const b = soften([h], 3, 4); M.heart = [b, inset(b, 5), inset(b, 12)]; }
{ const b = soften([star(5, 52, 27)], 5, 4); M.star = [b, inset(b, 5.5), inset(b, 12.5)]; }
{ const body = S(14, ell(0, 34, 27, 16), cap(18, 40, 10, 36, 70, 6.5), cap(36, 71, 7.5, 47, 69, 6), cap(-20, 34, 11, -56, 17, 3.2));
  const torso = S(12, ell(0, 33, 23, 12.5), cap(16, 38, 6, 24, 52, 4.5), cap(-18, 32, 7, -34, 25, 4));
  M.dinosaur = [one(body), one(S(6, torso, legs(14, 26, 8, 7), legs(-14, 26, 8, 7))), [...one(legs(14, 27, 8.5, 6.5)), ...one(legs(-14, 27, 9.5, 6.5))]]; }
{ const big = S(16, ell(-10, 24, 40, 25), cap(20, 24, 15, 46, 40, 5)), tail = S(5, ell(39, 56, 14, 7, 105), ell(60, 47, 14, 7, 15), cir(46, 42, 6));
  const body = I(S(8, big, tail), above(4)), b = one(body), c = one(I(S(14, ell(-12, 24, 34, 19.5), cap(16, 24, 10, 34, 32, 4)), above(4)));
  M.whale = [b, c, one(I(ell(-15, 23, 25, 14), above(4))), one(cap(-8, 18, 6, 6, 8, 3.6))]; }
{ const trunk = S(6, cap(38, 46, 9, 50, 26, 6), cap(50, 26, 6, 53, 13, 5), cap(53, 13, 5, 62, 13, 4.2));
  const body = S(10, ell(-8, 40, 30, 21), cir(27, 50, 17), trunk), t = cap(-34, 48, 3.5, -44, 30, 3);
  M.elephant = [one(U(S(5, body, t))), one(S(6, ell(-8, 40, 26, 17), cir(26, 50, 12.5), legs(12, 26, 9, 9), legs(-24, 26, 9, 9))), one(S(10, ell(15, 52, 11, 15, 10), cir(18, 44, 8)))]; }
{ const head = S(5, ell(0, 68, 21, 17.5), flip(poly([[3, 80], [20, 70], [18, 95]], 2.5))), body = I(S(8, ell(0, 22, 23, 25), cir(0, 46, 15)), above(0));
  const tail = S(6, cap(16, 6, 6, 36, 8, 5.5), cap(36, 8, 5.5, 42, 26, 4.6), cap(42, 26, 4.6, 37, 38, 4.2));
  M.cat = [one(I(S(5, head, body, tail), above(0))), one(I(S(5, grow(head, -2), grow(body, -3)), above(0))), one(ell(0, 68, 16, 13))]; }
{ const cabin = [[-30, 28], [-20, 52], [14, 52], [28, 28]], low = box(-52, 9, 52, 32, 7);
  M.car = [one(U(low, poly(cabin, 2)), { ro: 3, ri: 4 }), one(U(box(-48, 9, 48, 30, 6), poly([[-24, 28], [-17, 45], [11, 45], [21, 28]], 1)), { ro: 3, ri: 4 }), [...one(cir(-28, 12, 12)), ...one(cir(28, 12, 12))]]; }
{ const hull = k => I(ell(0, 40, 17 * k, 58 * k + 2), above(10)), fin = flip(poly([[8, 40], [30, 16], [30, 0], [20, 0], [8, 14]], 2));
  M.rocket = [one(I(U(hull(1), fin), above(0)), { ro: 2, ri: 3 }), one(hull(.86), {}), one(hull(.64), {}), one(I(poly([[-3, 0], [3, 0], [3, 32], [0, 40], [-3, 32]], 2), above(0)))]; }

// ---- outlines used by solids ----
{ const b = S(5, ell(0, 0, 36, 30), ell(44, 0, 12, 10.5), cap(20, 20, 8, 31, 34, 7), cap(20, -20, 8, 31, -34, 7), cap(-20, 20, 8, -30, 33, 7), cap(-20, -20, 8, -30, -33, 7), cap(-34, 0, 5, -46, 0, 3)); M.turtle = [one(b)]; }

// ---- slot-together outlines ----
{ const half = [[0, 104], [21, 74], [11, 74], [31, 46], [16, 46], [42, 14], [15, 14], [15, 0]]; M.xmas = [one(U(cir(0, 96, 8.5), poly([...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])])), { ro: 2, ri: 2 })]; }
{ const pot = poly([[-17, 0], [17, 0], [21, 24], [-21, 24]]), stem = cap(0, 20, 12, 0, 84, 12);
  const a = S(5, stem, cap(0, 44, 6.5, 26, 44, 6.5), cap(26, 44, 6.5, 26, 66, 6.5)), b = S(5, stem, cap(0, 58, 6.5, 24, 58, 6.5), cap(24, 58, 6.5, 24, 74, 6.5), cap(0, 40, 6.5, -25, 40, 6.5), cap(-25, 40, 6.5, -25, 58, 6.5));
  M.cactus = [one(U(a, pot), {}), one(U(b, pot), {})]; }
{ const plate = (x, y, h, w, a) => poly([[x - w, y - 4], [x + w, y - 4], [x + a, y + h]], 1.5);
  const body = S(10, ell(-2, 34, 33, 17), cap(26, 32, 10, 44, 20, 7), cap(44, 20, 7, 54, 17, 5.5), cap(-26, 32, 10, -48, 26, 5), cap(-48, 26, 5, -66, 30, 3.4));
  const f = U(body, plate(-34, 41, 11, 7, -2), plate(-18, 48, 15, 8, -1), plate(0, 50, 17, 8.5, 0), plate(18, 46, 13, 7.5, 2));
  const leg = T => minus(I(S(6, legs(-16, 24, 8, 7.5), legs(16, 24, 8, 7.5), ell(0, 28, 19, T - 28)), above(0)), S(4, cap(0, -10, 8, 0, 9, 8), cap(0, -10, 8, 0, -8, 8)));
  M.stego = [one(f, { ro: 2, ri: 3 }), one(leg(46), { ro: 2, ri: 3 })]; }
{ const body = S(9, ell(-2, 60, 25, 13), cap(16, 64, 9, 31, 106, 6.2)), head = S(5, cap(31, 109, 8, 46, 105, 5.4), cap(29, 114, 3.4, 27, 123, 3.4));
  const tail = cap(-24, 62, 3.6, -34, 42, 3.4);
  const leg = I(minus(S(5, cap(-13, 60, 7, -15, 4, 6.5), cap(13, 60, 7, 15, 4, 6.5), ell(0, 58, 17, 13)), cap(0, -10, 7.5, 0, 34, 6)), above(0));
  const o = { ro: 2, ri: 3 }; M.giraffe = [one(S(5, body, head, tail), o), one(leg, o)]; }

// ---- flat cut-outs: a list of loose pieces ----
{ const f = S(3, flip(ell(26, 20, 25, 18, 38)), flip(ell(21, -18, 19, 14, -38)), cap(0, -26, 5.5, 0, 24, 5.5), flip(cap(0, 24, 3, 11, 44, 3))); M.butterfly = [one(f, { ri: 3 })]; }
{ const arm = U(cap(0, 0, 5, 0, 46, 4.6), flip(cap(0, 24, 4, 13, 36, 4)));
  const f = (a, b) => { let m = 1e9; for (let i = 0; i < 6; i++) { const c = Math.cos(i * Math.PI / 3), s = Math.sin(i * Math.PI / 3); m = Math.min(m, arm(a * c - b * s, a * s + b * c)); } return Math.min(m, Math.hypot(a, b) - 13); }; M.snowflake = [one(f, { ro: 2, ri: 2.5 })]; }
const st = soften([star(5, 24, 13)], 2.5, 2.5);
M.moon = [one(minus(cir(0, 0, 44), cir(22, 12, 36)), { ro: 2.5, ri: 2 }), at(st, 46, 22, .95), at(st, 74, -10, .7), at(st, 48, -40, .55)];
{ const sun = one(S(4, cir(0, 0, 21), poly(star(9, 38, 20))), { ro: 3, ri: 3 }), cloud = one(I(S(4, cir(-20, 10, 15), cir(2, 17, 20), cir(24, 9, 14), box(-34, -5, 37, 12, 6)), above(-5)), { ro: 3, ri: 3 });
  const drop = one(S(6, cir(0, 0, 8), poly([[-5, 4], [5, 4], [0, 19]], 1)), { ro: 1.6, ri: 2 }); M.weather = [at(sun, -34, 66), at(cloud, 34, 28, 1.1), at(drop, 10, 0), at(drop, 36, -8), at(drop, 62, 0)]; }
{ const f = one(S(6, ell(0, 0, 32, 19), cap(28, 0, 7, 46, 14, 6), cap(28, 0, 7, 46, -14, 6), poly([[-10, 12], [16, 12], [12, 27]], 2)), { ro: 2.5, ri: 3 }); M.fish = [at(f, 0, 26), at(f, -20, -24, .72), at(f, 36, -28, .5)]; }
{ const petals = (a, b) => { let m = 1e9; for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3 + Math.PI / 6; m = Math.min(m, Math.hypot(a - 19 * Math.cos(t), b - 19 * Math.sin(t)) - 14.5); } return Math.min(m, Math.hypot(a, b) - 20); };
  const stem = one(I(S(5, cap(0, 6, 5.5, 0, 72, 5.5), cap(0, 16, 4, 12, 24, 5), ell(24, 32, 16, 8, 32), cap(0, 24, 4, -12, 32, 5), ell(-24, 40, 16, 8, -32)), above(0)), { ro: 2, ri: 3 }); M.flower = [stem, at(one(petals, { ro: 3, ri: 3 }), 0, 78), one(cir(0, 78, 12), {})]; }
{ const flag = [[[-24, 62], [24, 62], [24, 0], [0, 18], [-24, 0]]]; M.bunting = [0, 1, 2, 3].map(i => at(flag, i * 56, 0)); }
{ const d = S(7, S(14, ell(0, 34, 27, 16), cap(18, 40, 10, 36, 70, 6.5), cap(36, 71, 7.5, 47, 69, 6), cap(-20, 34, 11, -56, 17, 3.2)), legs(14, 26, 8, 7), legs(-14, 26, 8, 7));
  const w = M.whale[0]; const e = one(U(S(6, (a, b) => S(5, S(10, ell(-8, 40, 30, 21), cir(27, 50, 17), cap(38, 46, 9, 50, 26, 6), cap(50, 26, 6, 53, 13, 5), cap(53, 13, 5, 62, 13, 4.2)), cap(-34, 48, 3.5, -44, 30, 3))(a, b), legs(12, 26, 9, 9), legs(-24, 26, 9, 9))));
  M.puppets = [at(one(d), 0, 72), at(e, 0, 0, .95), at(w, 100, 78, .85), at(M.cat[0], 100, -2, .72)]; }

const out = {};
for (const [id, layers] of Object.entries(M)) out[id] = layers.map(l => l.map(p => simplify(p).map(q => q.map(n => Math.round(n * 100) / 100))));
export default out;
if (process.argv[1].endsWith('shapes.mjs')) {
  writeFileSync(new URL('../js/shapes.js', import.meta.url), '// Made by tools/shapes.mjs. Do not edit by hand.\nexport default ' + JSON.stringify(out).replace(/\]\]\],\[\[\[/g, ']]],\n[[[').replace(/,"(\w+)":/g, ',\n"$1":') + ';\n');
  for (const [k, v] of Object.entries(out)) console.log(k, v.map(l => l.length + 'x' + l.map(p => p.length).join('/')).join(' '), bbox(v.flat()).map(Math.round).join(','));
}
