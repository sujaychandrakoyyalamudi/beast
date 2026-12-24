// Dev tool: contact sheet of exercise keyframes.
//   lab.html?ids=squat,pushup   only these
//   lab.html?live=1             add a live animated cell
//   lab.html?mid=1              add in-between frames (catches bad interpolation)
//   lab.html?from=0&n=12        slice of the catalogue
import { figureSVG, Figure, compile } from '../js/rig/rig.js';
import { ANIMS } from '../js/rig/anims.js';

const q = new URLSearchParams(location.search);
let ids = q.get('ids') ? q.get('ids').split(',') : Object.keys(ANIMS);
if (q.get('from') || q.get('n')) {
  const from = +(q.get('from') || 0);
  ids = ids.slice(from, from + +(q.get('n') || 12));
}
const live = q.get('live') === '1';
const mid = q.get('mid') === '1';
if (q.get('cw')) document.body.style.setProperty('--cw', q.get('cw') + 'px');
const root = document.getElementById('root');

for (const id of ids) {
  const def = ANIMS[id];
  const row = document.createElement('div');
  row.className = 'row';
  if (!def) {
    row.innerHTML = `<div class="name">${id}<small>MISSING</small></div>`;
    root.appendChild(row);
    continue;
  }
  const c = compile(def);
  let html = `<div class="name">${id}<small>${def.view || 'side'} · ${c.total.toFixed(1)}s${def.alt ? ' · alt' : ''}</small></div>`;
  const n = def.frames.length;
  for (let i = 0; i < n; i++) {
    html += `<div class="cell"><span class="cap">${i}${def.frames[i].label ? ' · ' + def.frames[i].label : ''}</span>${figureSVG(def, { frame: i })}</div>`;
  }
  if (mid) {
    for (const sg of c.segs) {
      if (sg.hold) continue;
      html += `<div class="cell"><span class="cap">${sg.a}→${sg.b} mid</span>${figureSVG(def, { time: sg.t0 + sg.d / 2 })}</div>`;
    }
  }
  row.innerHTML = html;
  if (live) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    row.appendChild(cell);
    new Figure(cell, def);
  }
  root.appendChild(row);
}
window.__ready = true;
