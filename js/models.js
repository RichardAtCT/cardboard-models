// The catalogue, and the code that turns a model + size + cardboard thickness into pieces.
import shapes from './shapes.js';
import { bbox, map, mirror, slot, circle, edgeDist, inside } from './geom.js';

export const SIZES = ['small', 'medium', 'large'];
export const THICK = [3, 4, 5, 7];

// kind: side  = two mirrored halves, glued back to back
//       up    = layers piled on the table (halves: true when the shape bulges in the middle)
//       slot  = pieces that slide together      flat = cut-outs
const clampR = r => Math.max(6, r);
const round = f => (u, W, H) => circle(clampR(f(u) * W / 2));
export const MODELS = [
  { id: 'star', name: 'Puffy star', kind: 'side', color: '#1f5fd6', mm: [100, 140, 180] },
  { id: 'dinosaur', name: 'Long-neck dinosaur', kind: 'side', color: '#14804a', mm: [120, 155, 190] },
  { id: 'xmas', name: 'Christmas tree', kind: 'slot', color: '#d8342b', mm: [110, 160, 220], cross: 50 },
  { id: 'egg', name: 'Egg', kind: 'up', halves: true, color: '#f4b400', mm: [40, 56, 80], tall: 1, wide: .77, section: round(u => { const z = -.95 + 1.93 * u; return Math.sqrt(1 - z * z) * (1 - .17 * z) * .985; }) },
  { id: 'rocket', name: 'Rocket', kind: 'side', color: '#6a3fd0', mm: [120, 160, 210] },
  { id: 'heart', name: 'Puffy heart', kind: 'side', color: '#d62b66', mm: [90, 130, 170] },
  { id: 'stego', name: 'Spiky dinosaur', kind: 'slot', color: '#cf4510', mm: [130, 170, 215], legs: [[-19, 'Back legs'], [17, 'Front legs']], cross: 31 },
  { id: 'volcano', name: 'Volcano', kind: 'up', color: '#0b7f8e', mm: [100, 140, 180], tall: .34, wide: 1, section: (u, W) => { const k = (.27 + .73 * (1 - u) ** 1.6) * W / 2; return Array.from({ length: 90 }, (_, i) => { const a = i * Math.PI / 45, r = k * (.9 + .055 * Math.sin(3 * a + 1) + .035 * Math.sin(5 * a)); return [r * Math.cos(a), r * Math.sin(a)]; }); } },
  { id: 'butterfly', name: 'Butterfly', kind: 'flat', color: '#6a3fd0', mm: [90, 140, 185], names: ['Butterfly'], tip: 'Paint both sides, then fold the wings up a little along the body.' },
  { id: 'elephant', name: 'Elephant', kind: 'side', color: '#0b7f8e', mm: [120, 155, 190] },
  { id: 'saucer', name: 'Flying saucer', kind: 'up', halves: true, color: '#d62b66', mm: [90, 130, 170], tall: .3, wide: 1, section: round(u => u <= .45 ? .4 + .6 * (u / .45) ** .6 : u <= .62 ? 1 - .45 * ((u - .45) / .17) ** 1.5 : .46 * Math.sqrt(1 - ((u - .62) / .42) ** 2)) },
  { id: 'giraffe', name: 'Giraffe', kind: 'slot', color: '#1f5fd6', mm: [140, 190, 235], legs: [[-15, 'Back legs'], [12, 'Front legs']], cross: 58 },
  { id: 'car', name: 'Car', kind: 'side', color: '#d8342b', mm: [100, 140, 180] },
  { id: 'discs', name: 'Building discs', kind: 'flat', needsThickness: true, color: '#f4b400', mm: [50, 65, 80], tip: 'Push the slots of two discs together and keep building. Print the page again for more discs.' },
  { id: 'whale', name: 'Whale', kind: 'side', color: '#1f5fd6', mm: [120, 155, 190] },
  { id: 'cactus', name: 'Cactus', kind: 'slot', color: '#cf4510', mm: [110, 160, 210], cross: 50 },
  { id: 'cat', name: 'Sitting cat', kind: 'side', color: '#14804a', mm: [110, 150, 200] },
  { id: 'pyramid', name: 'Stepped pyramid', kind: 'up', color: '#f4b400', mm: [80, 110, 150], tall: .42, wide: 1, section: (u, W) => { const r = Math.max(6, (1 - u * .9) * W / 2 * 1.04); return [[-r, -r], [r, -r], [r, r], [-r, r]]; } },
  { id: 'moon', name: 'Moon and stars', kind: 'flat', color: '#1f3a8a', mm: [120, 165, 230], names: ['Moon', 'Star', 'Star', 'Star'], tip: 'Tape a thread to each piece and hang them up.' },
  { id: 'turtle', name: 'Turtle', kind: 'up', color: '#14804a', mm: [100, 140, 180], tall: .24, wide: 1, base: 'turtle', section: (u, W) => { const k = Math.sqrt(1 - (.12 + .84 * u) ** 2) * W / 105; return map(circle(1), (x, y) => [x * 32.5 * k, y * 26.5 * k]); } },
  { id: 'snowflake', name: 'Snowflake', kind: 'flat', color: '#0b7f8e', mm: [100, 140, 185], names: ['Snowflake'], tip: 'Paint it white and hang it in a window.' },
  { id: 'puppets', name: 'Animal puppets', kind: 'flat', color: '#d8342b', mm: [180, 230, 300], names: ['Dinosaur', 'Elephant', 'Whale', 'Cat'], tip: 'Tape a stick to the back of each animal, then make shadows with a torch.' },
  { id: 'flower', name: 'Flower', kind: 'flat', color: '#d62b66', mm: [130, 180, 235], names: ['Stem', 'Petals', 'Middle'], layered: true, tip: 'Glue the petals to the top of the stem, then the middle onto the petals.' },
  { id: 'weather', name: 'Sun, cloud and rain', kind: 'flat', color: '#1f5fd6', mm: [140, 190, 250], names: ['Sun', 'Cloud', 'Drop', 'Drop', 'Drop'], tip: 'Tape threads between the pieces to hang the rain under the cloud.' },
  { id: 'fish', name: 'Fish family', kind: 'flat', color: '#cf4510', mm: [120, 180, 240], names: ['Big fish', 'Middle fish', 'Little fish'], tip: 'Draw on eyes and scales, then hang them up so they swim.' },
  { id: 'bunting', name: 'Party flags', kind: 'flat', color: '#6a3fd0', mm: [240, 320, 420], names: ['Flag', 'Flag', 'Flag', 'Flag'], tip: 'Tape the flat ends along a piece of string. Print the page again for a longer line.' },
];
// Made by the visitor: a finger drawing, and a name.
export const own = { flat: false, word: [], copies: 1 };
const DRAWING = { id: 'mine', name: 'My drawing', kind: 'side', own: true, color: '#d62b66', mm: [90, 130, 180], names: ['My drawing'], tip: 'Colour it in, then tape a stick or a thread to the back.' };
const NAME = { id: 'name', name: 'Names and numbers', kind: 'flat', own: true, color: '#6a3fd0', mm: [60, 90, 130] };
export const byId = Object.fromEntries([...MODELS, DRAWING, NAME].map(m => [m.id, m]));
export const kindOf = m => m.id === 'mine' && own.flat ? 'flat' : m.kind;
export const usesThickness = m => m.kind === 'up' || m.kind === 'slot' || !!m.needsThickness;
export const pdfName = (m, s, t) => `pdf/${m.id}-${SIZES[s]}${usesThickness(m) ? `-${t}mm` : ''}.pdf`;

const FRONT = { u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] }, BACK = { u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1] };
const TOP = { u: [1, 0, 0], v: [0, 0, -1], n: [0, 1, 0] }, UNDER = { u: [-1, 0, 0], v: [0, 0, -1], n: [0, -1, 0] };
const SIDE = { u: [0, 0, -1], v: [0, 1, 0], n: [1, 0, 0] };

// The parts of the next piece's outline that can be seen on this piece, as open lines.
function visible(next, own) {
  const lines = []; let cur = null, seen = 0, total = 0, far = 0; const n = next.length, pts = [];
  for (let i = 0; i < n; i++) { const [a, b] = next[i], [c, d] = next[(i + 1) % n], k = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 1.5)); for (let j = 0; j < k; j++) pts.push([a + (c - a) * j / k, b + (d - b) * j / k]); }
  const ok = pts.map(p => { if (!inside(own, ...p)) return false; const d = edgeDist(own, ...p); far = Math.max(far, d); return d > .9; });
  const start = Math.max(0, ok.indexOf(false));
  for (let k = 0; k <= pts.length; k++) { const i = (start + k) % pts.length; total++; if (ok[i] && k < pts.length) { seen++; (cur ||= []).push(pts[i]); } else if (cur) { if (!ok.includes(false)) cur.push(cur[0]); if (cur.length > 2) lines.push(cur); cur = null; } }
  return { lines, share: seen / total, far };
}

// One pile: layers[0] is at the bottom, printed side up.
function pile(layers, prefix, place) {
  let k = 0; const named = layers.map(l => l.map(poly => ({ poly, label: prefix + ++k }))), out = [];
  named.forEach((l, i) => l.forEach(({ poly, label }) => {
    const next = (named[i + 1] || []).map(q => ({ ...q, ...visible(q.poly, poly) })).filter(q => q.far > 0);
    const level = next.length > 0 && next.every(q => q.far < 1.6);
    out.push({ poly, label, layer: i, level: level ? next[0].label : '', guides: level ? [] : next, ...place(i) });
  }));
  return out;
}

// Letters stand in a row; copies are cut again and glued behind for thicker letters.
function spell(size, t) {
  const out = []; let x = 0;
  own.word.forEach(({ label, parts }) => { const scaled = parts.map(p => ({ poly: map(p.poly, (a, b) => [a * size, b * size]), inner: p.inner.map(h => map(h, (a, b) => [a * size, b * size])) })), b = bbox(scaled.map(p => p.poly));
    for (const p of scaled) for (let c = 0; c < own.copies; c++) out.push({ ...p, label, guides: [], layer: c, ...FRONT, o: [x - b[0], 0, c * t], ex: [0, 0, c] });
    x += b[2] - b[0] + size * .1; });
  return out;
}

export function build(id, s, t) {
  const m = byId[id], size = m.mm[s], kind = kindOf(m);
  if (id === 'name') return spell(size, t);
  if (id === 'discs') { const r = size / 2, w = t / 2, poly = []; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, e = Math.asin(w / r), rot = (x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; poly.push(rot(Math.sqrt(r * r - w * w), -w), rot(r * .62, -w), rot(r * .62, w), rot(Math.sqrt(r * r - w * w), w)); for (let j = 1; j < 10; j++) { const b = a + e + (Math.PI / 3 - 2 * e) * j / 10; poly.push([r * Math.cos(b), r * Math.sin(b)]); } }
    return Array.from({ length: 6 }, (_, i) => ({ poly, label: 'Disc', guides: [], layer: 0, ...FRONT, o: [(i % 3 - 1) * size * 1.12, (.5 - (i / 3 | 0)) * size * 1.12, 0], ex: [0, 0, 0] })); }

  if (kind === 'up') {
    const H = size * m.tall, W = size * m.wide, n = Math.max(4, Math.round(H / t)), L = Array.from({ length: n }, (_, i) => [m.section((i + .5) / n, W, H)]);
    if (m.base) { const b = shapes[m.base][0], B = bbox(b), k = size / (B[2] - B[0]); L.unshift(b.map(p => map(p, (x, y) => [x * k, y * k]))); }
    if (!m.halves) return pile(L, '', i => ({ ...TOP, o: [0, i * t, 0], ex: [0, i, 0] }));
    const w = L.map(l => { const b = bbox(l); return b[2] - b[0]; }), mid = Math.max(1, w.indexOf(Math.max(...w)));
    return [...pile(L.slice(mid), 'A', i => ({ ...TOP, o: [0, (mid + i) * t, 0], ex: [0, i + .7, 0] })),
      ...pile(L.slice(0, mid).reverse().map(l => l.map(mirror)), 'B', i => ({ ...UNDER, o: [0, (mid - i) * t, 0], ex: [0, -i - .7, 0] }))];
  }

  const src = kind === 'flat' && m.own ? shapes[id].slice(0, 1) : shapes[id], b = bbox(src.flat()), k = size / Math.max(b[2] - b[0], b[3] - b[1]), P = src.map(l => l.map(p => map(p, (x, y) => [x * k, y * k])));
  if (kind === 'side') return [...pile(P, 'A', i => ({ ...FRONT, o: [0, 0, i * t], ex: [0, 0, i + .7] })), ...pile(P.map(l => l.map(mirror)), 'B', i => ({ ...BACK, o: [0, 0, -i * t], ex: [0, 0, -i - .7] }))];

  if (kind === 'slot') {
    const y = m.cross * k, gap = .4, body = P[0][0], piece = (poly, label, pl) => ({ poly, label, guides: [], layer: 0, ...pl });
    if (m.legs) { let p = body; for (const [x] of m.legs) p = slot(p, x * k, t, y + gap, 'bottom'); const leg = slot(P[1][0], 0, t, y - gap, 'top');
      return [piece(p, 'Body', { ...FRONT, o: [0, 0, -t / 2], ex: [0, 1, 0] }), ...m.legs.map(([x, name]) => piece(leg, name, { ...SIDE, o: [x * k - t / 2, 0, 0], ex: [0, -2, 0] }))]; }
    return [piece(slot(body, 0, t, y - gap, 'top'), '1', { ...FRONT, o: [0, 0, -t / 2], ex: [0, -1, 0] }), piece(slot((P[1] || P[0])[0], 0, t, y + gap, 'bottom'), '2', { ...SIDE, o: [-t / 2, 0, 0], ex: [0, 3, 0] })];
  }
  // flat
  return P.flat().map((poly, i) => { const next = m.layered && P[i + 1] ? { poly: P[i + 1][0], label: m.names[i + 1] } : null, g = next && visible(next.poly, poly);
    return { poly, label: m.names[i], layer: 0, guides: g ? [{ ...next, ...g }] : [], ...FRONT, o: [0, 0, m.layered ? i * t : 0], ex: [0, 0, m.layered ? i : 0] }; });
}
