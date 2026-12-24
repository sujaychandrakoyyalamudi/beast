/* Exercise library (#/library): search, filters and one row per exercise.
   All rows exist from the start, so the scroll position can be restored; only the thumbnails are drawn lazily. */
import { store } from '../core/store.js';
import { html, mount, on, $, el, plural } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { haptics } from '../core/audio.js';
import { reducedMotion } from '../core/device.js';
import { openSheet } from '../ui/sheet.js';
import { figureSVG } from '../rig/rig.js';
import { EXERCISES, MUSCLES, CATEGORIES } from '../data/exercises.js';
import { exAnim } from '../logic/exinfo.js';
import { LADDERS } from '../logic/program.js';
import { levels } from '../logic/progress.js';

/* ------------------------------------------------ shared with exercise.js */

export const GEAR = { mat: 'Mat', wall: 'Wall', chair: 'Chair', table: 'Table', doorframe: 'Door frame', towel: 'Towel', backpack: 'Backpack', step: 'Step' };

/** Five dots, filled up to the level. */
export const levelDots = (n) => html`<span class="lib-dots" role="img" aria-label="Level ${n} of 5">${[1, 2, 3, 4, 5].map((i) => html`<i class="${i <= n ? 'on' : ''}"></i>`)}</span>`;

const thumbs = new Map();
/** Square thumbnail markup of an exercise (a circle for box breathing, which has no figure). Drawn once, then reused. */
export function thumbMarkup(id) {
  if (!thumbs.has(id)) {
    const def = id === 'box-breathing' ? null : exAnim(id);
    thumbs.set(id, def ? figureSVG(def, { frame: 1, hl: false, aspect: 1 }) : '<i class="lib-orb"></i>');
  }
  return thumbs.get(id);
}

/** Exercises on the current step of every ladder that is in use this week: Map of id -> [what to do now]. */
function planNow(state) {
  const out = new Map();
  for (const l of levels(state)) {
    if (!l.active) continue;
    const rung = LADDERS[l.id].rungs.find((r) => r.r === l.rung);
    const amount = rung.moves ? 'intervals' : `${l.range.join('-')} ${l.unit === 'sec' ? 'seconds' : 'reps'}${l.perSide ? ' each side' : ''}`;
    for (const id of new Set(rung.moves || [l.ex])) out.set(id, [...(out.get(id) || []), l.title === EXERCISES[id].name ? amount : `${l.title}, ${amount}`]);
  }
  return out;
}

/* --------------------------------------------------------------- search */

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/* Everyday words people type for a muscle or a piece of gear. */
const MUSCLE_WORDS = {
  chest: 'pecs', shoulders: 'delts', triceps: 'arms', biceps: 'arms', forearms: 'arms wrists', upperBack: 'back posture traps', lats: 'back', lowerBack: 'back spine',
  abs: 'core stomach belly', obliques: 'core abs waist', glutes: 'butt hips', hipFlexors: 'hips', quads: 'thighs legs', hamstrings: 'thighs legs', adductors: 'thighs groin hips',
  calves: 'calf ankles legs', neck: 'posture', pelvicFloor: 'kegel', heart: 'cardio stamina',
};
const GEAR_WORDS = { mat: 'floor', doorframe: 'doorway', backpack: 'bag', step: 'stairs' };
const SKIP = new Set(['a', 'the', 'and', 'for', 'with', 'my', 'to', 'exercise', 'exercises', 'move', 'moves', 'workout']);

const INDEX = Object.entries(EXERCISES).map(([id, x]) => {
  const muscle = (m) => `${MUSCLES[m]} ${MUSCLE_WORDS[m] || ''}`;
  return {
    id,
    x,
    flat: norm(x.name).replace(/ /g, ''), // so that "pushup" finds "Push-up"
    name: ' ' + norm(`${x.name} ${id}`),
    main: ' ' + norm(x.muscles.primary.map(muscle).join(' ')),
    more: ' ' + norm([CATEGORIES[x.cat], ...x.muscles.secondary.map(muscle), ...x.equip.map((q) => `${GEAR[q]} ${GEAR_WORDS[q] || ''}`)].join(' ')),
  };
});

/** Words of a query. A final "s" is dropped: words match from their start, so "squats" and "squat" find the same rows. */
const parse = (q) =>
  norm(q)
    .split(' ')
    .filter((w) => w && !SKIP.has(w))
    .map((w) => (w.length > 2 ? w.replace(/s$/, '') : w));

/** 0 = best match, 9 = no match: name first, then main muscles, then everything else. */
function score(e, words) {
  const all = words.join('');
  if (e.flat.startsWith(all)) return 0;
  if (all.length > 3 && e.flat.includes(all)) return 1;
  return Math.max(...words.map((w) => (e.name.includes(' ' + w) ? 1 : e.main.includes(' ' + w) ? 2 : e.more.includes(' ' + w) ? 3 : 9)));
}

/* -------------------------------------------------------------- filters */

const LEVELS = { 0: 'Any', 1: '1-2', 3: '3', 4: '4-5' };
const inLevel = { 0: () => true, 1: (n) => n <= 2, 3: (n) => n === 3, 4: (n) => n >= 4 };
const NO_GEAR = 'none';
const inGear = (x, g) => !g || (g === NO_GEAR ? x.equip.every((q) => q === 'mat' || q === 'wall') : x.equip.includes(g));

const PLAN = 'plan';
const blank = () => ({ q: '', cat: '', gear: '', level: 0 }); // cat: '' = all, 'plan' = in my plan, or a category
let mem = blank(); // kept while the user looks at an exercise and comes back

function select(plan) {
  const words = parse(mem.q);
  const hits = [];
  for (const e of INDEX) {
    if (mem.cat && (mem.cat === PLAN ? !plan.has(e.id) : e.x.cat !== mem.cat)) continue;
    if (!inGear(e.x, mem.gear) || !inLevel[mem.level](e.x.level)) continue;
    const s = words.length ? score(e, words) : 0;
    if (s < 9) hits.push({ id: e.id, s });
  }
  return hits.sort((a, b) => a.s - b.s).map((h) => h.id); // stable sort: the file order (easy to hard) stays inside a score
}

/* ----------------------------------------------------------------- view */

export const view = {
  tab: 'train',
  render(ctx) {
    const { root } = ctx;
    const scroller = root.closest('#view') || root.parentElement;
    const plan = planNow(store.state);
    ctx.setTop({ eyebrow: 'Train', title: 'Exercise library', back: 'train' });

    mount(
      root,
      html`<div class="lib-bar">
          <div class="lib-find">
            <div class="lib-box">
              ${icon('search')}
              <input class="input" id="lib-q" type="search" inputmode="search" enterkeyhint="search" placeholder="Name, muscle or gear" aria-label="Search exercises" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="${mem.q}" />
              <button class="iconbtn clear lib-x" data-act="wipe" aria-label="Clear search" hidden>${icon('x')}</button>
            </div>
            <button class="iconbtn lib-fbtn" data-act="filters" data-hap aria-label="Filter by gear and level">${icon('sliders')}</button>
          </div>
          <div class="chips scroll lib-chips" id="lib-cats">
            ${Object.entries({ '': 'All', [PLAN]: 'In my plan', ...CATEGORIES }).map(([k, t]) => html`<button class="chip" data-act="cat" data-v="${k}" data-hap>${t}</button>`)}
          </div>
        </div>
        <div class="lib-count"><span id="lib-n" role="status"></span><button class="linkbtn" data-act="unfilter" hidden>Clear filters</button></div>
        <div id="lib-out"></div>`,
    );
    const input = $('#lib-q', root);
    const out = $('#lib-out', root);

    /* thumbnails: only near the screen, a few milliseconds of drawing per frame */
    const queue = [];
    let raf = 0;
    const pump = () => {
      raf = 0;
      const t0 = performance.now();
      while (queue.length && performance.now() - t0 < 6) {
        const t = queue.shift();
        t.insertAdjacentHTML('afterbegin', thumbMarkup(t.dataset.ex));
      }
      if (queue.length) raf = requestAnimationFrame(pump);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          queue.push(e.target);
        }
        if (queue.length && !raf) raf = requestAnimationFrame(pump);
      },
      { root: scroller, rootMargin: '500px 0px' },
    );

    const rows = new Map(
      INDEX.map(({ id, x }) => {
        const row = el(html`<button class="item lib-row" data-act="open" data-id="${id}">
          <div class="thumb" data-ex="${id}"></div>
          <div class="grow"><div class="t">${x.name}</div><div class="s"></div><div class="lib-meta">${levelDots(x.level)}${plan.has(id) ? html`<span class="lib-in">In your plan</span>` : ''}</div></div>
          ${icon('right', 'chev')}
        </button>`);
        io.observe(row.firstElementChild);
        return [id, row];
      }),
    );

    function draw() {
      const ids = select(plan);
      const searched = !!parse(mem.q).length;
      const filtered = !!(mem.gear || mem.level);
      for (const [id, row] of rows) row.querySelector('.s').textContent = mem.cat === PLAN && plan.has(id) ? plan.get(id).join('; ') : EXERCISES[id].muscles.primary.map((m) => MUSCLES[m]).join(', ');

      if (!ids.length) {
        mount(
          out,
          html`<div class="card empty">
            <div class="h3 lib-t">${searched ? html`Nothing found for "${mem.q.trim()}"` : 'No exercise fits these filters'}</div>
            <p class="mt8">${searched && !filtered && !mem.cat ? 'Try a muscle, like glutes, or a shorter word.' : 'Your filters may hide what you want.'}</p>
            <button class="btn sm mt16" data-act="clear">Show all exercises</button>
          </div>`,
        );
      } else {
        const list = (some) => {
          const n = el('<div class="list"></div>');
          n.append(...some.map((id) => rows.get(id)));
          return n;
        };
        if (searched || filtered || mem.cat) out.replaceChildren(list(ids));
        else {
          const parts = [];
          for (const [k, t] of Object.entries(CATEGORIES)) {
            const some = ids.filter((id) => EXERCISES[id].cat === k);
            parts.push(el(html`<div class="pl-sec">${t}<span>${some.length}</span></div>`), list(some));
          }
          out.replaceChildren(...parts);
        }
      }

      $('#lib-n', root).textContent = [plural(ids.length, 'exercise'), mem.gear && (mem.gear === NO_GEAR ? 'no gear' : GEAR[mem.gear].toLowerCase()), mem.level && `level ${LEVELS[mem.level]}`].filter(Boolean).join(', ');
      out.classList.toggle('lib-planned', mem.cat === PLAN);
      $('.lib-count', root).hidden = !searched && !filtered && !mem.cat;
      $('.lib-count .linkbtn', root).hidden = !filtered;
      $('.lib-x', root).hidden = !mem.q;
      $('.lib-fbtn', root).classList.toggle('on', filtered);
      for (const c of root.querySelectorAll('.lib-chips .chip')) {
        c.classList.toggle('on', c.dataset.v === mem.cat);
        c.setAttribute('aria-pressed', c.dataset.v === mem.cat);
      }
    }

    const change = (patch) => {
      Object.assign(mem, patch);
      draw();
      scroller.scrollTop = 0;
    };

    function filters() {
      const gears = { '': 'Any', [NO_GEAR]: 'No gear', ...GEAR };
      delete gears.mat; // a mat is a comfort, not a limit
      delete gears.wall;
      const body = () => html`<div class="pl-sec lib-first">Gear</div>
        <div class="chips lib-pick">${Object.entries(gears).map(([k, t]) => html`<button class="chip${mem.gear === k ? ' on' : ''}" data-act="gear" data-v="${k}" aria-pressed="${mem.gear === k}">${t}</button>`)}</div>
        <div class="pl-sec">Level<span>1 is easy, 5 is hard</span></div>
        <div class="seg lib-seg">${Object.entries(LEVELS).map(([k, t]) => html`<button class="${mem.level === +k ? 'on' : ''}" data-act="level" data-v="${k}" aria-pressed="${mem.level === +k}">${t}</button>`)}</div>
        <button class="btn pri block mt20" data-act="done">Show ${plural(select(plan).length, 'exercise')}</button>`;
      openSheet({
        title: 'Filters',
        body: body(),
        onMount(box, close) {
          const set = (patch) => {
            change(patch);
            mount(box, body());
          };
          on(box, 'click', { gear: (t) => set({ gear: t.dataset.v }), level: (t) => set({ level: +t.dataset.v }), done: () => close() });
        },
      });
    }

    on(root, 'click', {
      open: (t) => ctx.go('ex/' + t.dataset.id),
      cat: (t) => {
        change({ cat: t.dataset.v });
        t.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
      },
      filters: () => {
        input.blur();
        filters();
      },
      wipe: () => {
        input.value = '';
        change({ q: '' });
        input.focus();
      },
      unfilter: () => change({ gear: '', level: 0 }),
      clear: () => {
        input.value = '';
        change(blank());
        $('#lib-cats', root).scrollLeft = 0;
      },
    });
    input.addEventListener('input', () => change({ q: input.value }));
    input.addEventListener('keydown', (e) => e.key === 'Enter' && input.blur());
    root.addEventListener('touchmove', () => document.activeElement === input && input.blur(), { passive: true }); // scrolling puts the keyboard away

    haptics(root);
    draw();
    const chosen = mem.cat && $(`.lib-chips .chip[data-v="${mem.cat}"]`, root);
    if (chosen) $('#lib-cats', root).scrollLeft = chosen.offsetLeft - 120;

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      if (!/^#\/(ex|library)\b/.test(location.hash)) mem = blank(); // left for another part of the app: start clean next time
    };
  },
};
