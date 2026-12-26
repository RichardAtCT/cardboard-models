// Writes every PDF template and js/info.js (piece and page counts). Run `node tools/shapes.mjs` first if a silhouette changed.
import { writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { MODELS, SIZES, THICK, build, usesThickness, pdfName } from '../js/models.js';
import { draw } from '../js/pages.js'; import { pdf } from '../js/pdf.js'; import { deflateSync } from 'node:zlib';
const root = new URL('../', import.meta.url); mkdirSync(new URL('pdf/', root), { recursive: true }); for (const f of readdirSync(new URL('pdf/', root))) unlinkSync(new URL('pdf/' + f, root));
const info = {};
for (const m of MODELS) { info[m.id] = {}; for (const t of usesThickness(m) ? THICK : [4]) info[m.id][t] = SIZES.map((name, s) => { const pieces = build(m.id, s, t), title = `${m.name}, ${name}`, pages = draw(pieces, title + (usesThickness(m) ? `, ${t} mm cardboard` : ''), noteFor(m)); writeFileSync(new URL(pdfName(m, s, t), root), pdf(pages, title, deflateSync)); return [pieces.length, pages.length]; }); console.log(m.id, JSON.stringify(info[m.id])); }
function noteFor(m) { return m.kind === 'slot' || m.needsThickness ? 'Cut out the thin slots too' : ''; }
writeFileSync(new URL('js/info.js', root), '// Made by tools/build.mjs: pieces and pages for each model, by cardboard thickness and size.\nexport default ' + JSON.stringify(info) + ';\n');
