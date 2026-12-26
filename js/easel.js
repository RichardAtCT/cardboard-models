// The drawing page: a fat brush, rubbing out, mirror, undo, and shapes that fill themselves in.
import { N, BRUSH, parts, fillHoles } from './drawing.js';
const CARD = [201, 153, 95], LOOSE = [214, 208, 198];
export function easel($, store, make) {
  const c = $('paper'), g = c.getContext('2d', { willReadFrequently: true }); let past = [], pen = null, blank = new Uint8Array(N * N), now = blank;
  g.lineCap = g.lineJoin = 'round';
  // Read the drawing, fill holes, and show parts that don't touch the main shape in grey.
  const settle = () => { const im = g.getImageData(0, 0, N, N), px = im.data, on = new Uint8Array(N * N); for (let i = 0; i < on.length; i++) on[i] = px[i * 4 + 3] > 110 ? 1 : 0; const seen = on.slice(); fillHoles(on);
    const p = parts(on); for (let i = 0; i < on.length; i++) { const a = on[i] && !seen[i] ? 255 : px[i * 4 + 3]; let k = p.id[i]; if (!k && a) for (const j of [i - 1, i + 1, i - N, i + N]) k ||= p.id[j] || 0; const col = !k || k === p.largest ? CARD : LOOSE; px[i * 4] = col[0]; px[i * 4 + 1] = col[1]; px[i * 4 + 2] = col[2]; px[i * 4 + 3] = a; if (on[i] && (!seen[i] || (on[i - 1] && on[i + 1] && on[i - N] && on[i + N]))) px[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); now = new Uint8Array(N * N); for (let i = 0; i < now.length; i++) now[i] = px[i * 4 + 3];
    const loose = p.size.slice(1).filter((s, i) => i + 1 !== p.largest && s > 60).length, any = p.size.length > 1;
    $('note').textContent = loose ? 'The grey parts don\'t touch the rest, so they\'ll be left out. Draw a line to join them.' : ''; $('hint').hidden = any; $('make').disabled = !any; $('undo').disabled = !past.length; $('clear').disabled = !any; };
  const put = a => { const im = g.createImageData(N, N); for (let i = 0; i < a.length; i++) { im.data[i * 4] = CARD[0]; im.data[i * 4 + 1] = CARD[1]; im.data[i * 4 + 2] = CARD[2]; im.data[i * 4 + 3] = a[i]; } g.putImageData(im, 0, 0); settle(); };
  const keep = () => store.set('drawing', now.some(v => v) ? c.toDataURL() : '');
  const spot = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * N / r.width, (e.clientY - r.top) * N / r.height]; };
  const stroke = (a, b) => { g.globalCompositeOperation = pen.rub ? 'destination-out' : 'source-over'; g.strokeStyle = `rgb(${CARD})`; g.lineWidth = BRUSH; for (const f of $('twin').checked ? [x => x, x => N - x] : [x => x]) { g.beginPath(); g.moveTo(f(a[0]), a[1]); g.lineTo(f(b[0]) + .01, b[1]); g.stroke(); } g.globalCompositeOperation = 'source-over'; };
  c.addEventListener('touchstart', e => e.preventDefault(), { passive: false });   // no scrolling or flicking, so the next tap on a button always counts
  c.addEventListener('pointerdown', e => { if (pen || e.button) return; e.preventDefault(); c.setPointerCapture(e.pointerId); past.push(now); if (past.length > 60) past.shift(); pen = { id: e.pointerId, at: spot(e), rub: document.querySelector('[name=tool]:checked').value === 'erase' }; $('hint').hidden = true; stroke(pen.at, pen.at); });
  c.addEventListener('pointermove', e => { if (pen?.id !== e.pointerId) return; const list = e.getCoalescedEvents?.() || []; for (const q of list.length ? list : [e]) { const p = spot(q); stroke(pen.at, p); pen.at = p; } });
  const end = e => { if (pen?.id !== e.pointerId) return; pen = null; settle(); keep(); }; c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  $('undo').addEventListener('click', () => { if (past.length) { put(past.pop()); keep(); } }); $('clear').addEventListener('click', () => { past.push(now); put(blank); keep(); });
  $('twin').addEventListener('change', e => c.parentNode.classList.toggle('twin', e.target.checked));
  const mask = a => a.map(v => v > 110 ? 1 : 0);
  $('make').addEventListener('click', () => { if (make(mask(now))) location.hash = 'mine'; else $('note').textContent = 'That\'s a bit small to cut. Draw something bigger first.'; });
  settle();
  return {
    async load() { const url = store.get('drawing', ''); if (!url.startsWith('data:image/png')) return; const i = new Image(); i.src = url; try { await i.decode(); g.drawImage(i, 0, 0); settle(); make(mask(now)); } catch { /* start with a clean page */ } },
    // A friendly blob for the picture on the first tile.
    sample() { const k = document.createElement('canvas'); k.width = k.height = N; const s = k.getContext('2d'); s.lineCap = s.lineJoin = 'round'; s.lineWidth = BRUSH; const line = (...p) => { s.beginPath(); p.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.stroke(); };
      s.beginPath(); s.ellipse(140, 150, 68, 74, 0, 0, 7); s.fill(); line([100, 85], [84, 34]); line([180, 85], [198, 30]); line([80, 150], [34, 112]); line([200, 150], [248, 176]); line([110, 210], [106, 256], [88, 258]); line([170, 210], [174, 256], [194, 258]);
      const a = s.getImageData(0, 0, N, N).data, o = new Uint8Array(N * N); for (let i = 0; i < o.length; i++) o[i] = a[i * 4 + 3] > 110 ? 1 : 0; return o; },
  };
}
