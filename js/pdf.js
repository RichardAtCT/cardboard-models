// A very small PDF writer: vector lines and Helvetica, exact A4, print scaling off. Runs in the browser and in Node.
const R = { ' ': 278, '%': 889, '.': 278, ',': 278, '-': 333, A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500, K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611, c: 500, f: 278, i: 222, j: 222, k: 500, l: 222, m: 833, r: 333, s: 500, t: 278, v: 500, w: 722, x: 500, y: 500, z: 500 };
const B = { ...R, A: 722, B: 722, J: 556, K: 722, L: 611, b: 611, c: 556, d: 611, f: 333, g: 611, h: 611, i: 278, j: 278, k: 556, l: 278, m: 889, n: 611, o: 611, p: 611, q: 611, r: 389, s: 556, t: 333, u: 611, v: 556, w: 778, x: 556, y: 556 };
const width = (s, b) => [...s].reduce((n, c) => n + ((b ? B : R)[c] ?? 556), 0) / 1000, K = 72 / 25.4, n = v => +(v * K).toFixed(3) + '', X = v => n(v), Y = v => n(297 - v);
const rgb = h => [1, 3, 5].map(i => +(parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
const bytes = s => Uint8Array.from(s, c => c.charCodeAt(0) & 255), join = list => { const out = new Uint8Array(list.reduce((s, b) => s + b.length, 0)); let i = 0; for (const b of list) { out.set(b, i); i += b.length; } return out; };
// squeeze: an optional zlib deflate function, to make smaller files
export function pdf(pages, title, squeeze) {
  const obj = [], add = s => obj.push(s) && obj.length, q = s => s.replace(/[\\()]/g, '\\$&');
  const stream = s => { const b = squeeze ? squeeze(bytes(s)) : bytes(s); return join([bytes(`<<${squeeze ? '/Filter/FlateDecode' : ''}/Length ${b.length}>>stream\n`), b, bytes('\nendstream')]); };
  add(`<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None/DisplayDocTitle true>>>>`); add(''); add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>'); add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>'); add(`<</Title(${q(title)})>>`);
  const kids = pages.map(p => { const s = ['1 j 1 J']; for (const o of p) if (o.pts) s.push(`${rgb(o.stroke)} RG ${n(o.w)} w [${(o.dash || []).map(n).join(' ')}] 0 d ${o.dash ? 0 : 1} J`, o.pts.map((a, i) => `${X(a[0])} ${Y(a[1])} ${i ? 'l' : 'm'}`).join(' '), o.close ? 's' : 'S'); else { const w = width(o.str, o.bold) * o.h; s.push(`BT ${rgb(o.color)} rg /F${o.bold ? 2 : 1} ${n(o.h)} Tf ${X(o.x - (o.mid ? w / 2 : o.end ? w : 0))} ${Y(o.y)} Td (${q(o.str)}) Tj ET`); }
    const c = add(stream(s.join('\n'))); return add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.276 841.89]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${c} 0 R>>`); });
  obj[1] = `<</Type/Pages/Count ${kids.length}/Kids[${kids.map(k => k + ' 0 R').join(' ')}]>>`;
  const parts = [bytes('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')], at = []; let pos = parts[0].length;
  obj.forEach((o, i) => { const b = join([bytes(`${i + 1} 0 obj\n`), typeof o === 'string' ? bytes(o) : o, bytes('\nendobj\n')]); at.push(pos); pos += b.length; parts.push(b); });
  parts.push(bytes(`xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${at.map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${obj.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${pos}\n%%EOF\n`)); return join(parts);
}
