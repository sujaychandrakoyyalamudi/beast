/* One exercise (#/ex/<id>): the moving figure, how to do it, easier and harder moves, and its place in the program. */
import { store } from '../core/store.js';
import { html, raw, mount, on, $, plural } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { haptics } from '../core/audio.js';
import { weightLb, oneUnit } from '../core/units.js';
import { reducedMotion } from '../core/device.js';
import { Figure } from '../rig/rig.js';
import { ANIMS } from '../rig/anims.js';
import { EXERCISES, MUSCLES, CATEGORIES } from '../data/exercises.js';
import { PROGRAM } from '../data/program.js';
import { exAnim, exName } from '../logic/exinfo.js';
import { LADDERS } from '../logic/program.js';
import { levels, rungList } from '../logic/progress.js';
import { GEAR, levelDots, thumbMarkup } from './library.js';

const BREATH = 'box-breathing';
const sec = (n) => plural(n, 'second');

/** The exercise whose figure this one borrows, or null. A borrowed figure has captions for another move, so they are not shown. */
function borrowed(id) {
  if (EXERCISES[id].anim) return EXERCISES[id].anim;
  const first = Object.keys(ANIMS).find((k) => ANIMS[k].frames === ANIMS[id]?.frames);
  return first === id ? null : first;
}

/* --------------------------------------------------------------- wording */

/* Clocked moves that keep moving; every other exercise counted in seconds is a hold. */
const MOVING = new Set(['flutter-kick', BREATH]);
const counted = (id, x) => (x.unit === 'reps' ? 'Reps' : x.cat === 'cardio' || x.cat === 'warmup' || MOVING.has(id) ? 'Timed' : 'Hold');

/* Tempo is lower-pause-lift. These moves start with the lift; all others start by lowering. */
const LIFT_FIRST = new Set(['elbow-press', 'superman', 'prone-y-raise', 'step-up', 'glute-bridge', 'single-leg-glute-bridge', 'hip-thrust', 'calf-raise', 'single-leg-calf-raise', 'crunch', 'reverse-crunch', 'reverse-plank']);
const JUMPS = new Set(['jump-squat', 'skater-hop', 'jumping-jack', 'jump-rope', 'burpee']);
const PULL_FIRST = new Set(['superman-pull', 'doorframe-row', 'towel-row', 'table-row', 'backpack-row', 'backpack-curl']);
const TEMPO_OF = {
  'reverse-snow-angel': (a, b, c) => `Sweep down for ${sec(a)}, then back up for ${sec(c)}.`,
  'bicycle-crunch': (a) => `Take ${sec(a)} for each side.`,
  'jump-squat': (a) => `Dip for ${sec(a)}, then jump.`,
  'scap-pushup': (a, b, c) => `Sink for ${sec(a)}, push away for ${sec(c)}, pause for ${sec(b)}.`,
  'dead-bug': (a, b, c) => `Reach out for ${sec(a)}, pause for ${sec(b)}, return in ${sec(c)}.`,
  'bird-dog': (a, b, c) => `Reach out in ${sec(c)}, hold for ${sec(b)}, return for ${sec(a)}.`,
  'tuck-up': (a, b, c) => `Stretch out for ${sec(a)}, then pull in for ${sec(c)}.`,
};
function tempoWords(id, tempo) {
  const [a, b, c] = tempo.split('-').map(Number);
  if (TEMPO_OF[id]) return TEMPO_OF[id](a, b, c);
  if (PULL_FIRST.has(id)) return `Pull in ${sec(c)}, ${b ? `squeeze for ${sec(b)}, ` : ''}then return for ${sec(a)}.`;
  if (LIFT_FIRST.has(id)) return `Lift in ${sec(c)}, ${b ? `hold for ${sec(b)}, ` : ''}then lower for ${sec(a)}.`;
  return `Lower for ${sec(a)}, ${b ? `pause for ${sec(b)}, ` : ''}then come up in ${sec(c)}.`;
}

/* --------------------------------------------------- place in the program */

/** Ladders with this exercise: levels() plus `rungs` (every step the user's equipment allows or could unlock) and `mine` (those with this move). */
function laddersOf(id, state) {
  const out = [];
  for (const l of levels(state)) {
    const moves = Object.fromEntries(LADDERS[l.id].rungs.map((r) => [r.r, r.moves || [r.ex]]));
    const rungs = rungList(state, l.id).filter((r) => r.state !== 'skipped');
    const mine = rungs.filter((r) => moves[r.r].includes(id));
    if (mine.length) out.push({ ...l, rungs, mine });
  }
  return out;
}

/** Other places: warm-ups, cool-downs, routines, sessions, Quick 10 and the test. */
function alsoIn(id) {
  const P = PROGRAM;
  const out = [];
  for (const r of Object.values(P.routines)) if ((r.steps || []).some((s) => s.ex === id)) out.push(r.name.split(':')[0]);
  if (id === 'kegel' && P.routines.kegel_set) out.push(P.routines.kegel_set.name);
  const days = new Set();
  for (const set of Object.values(P.sessions)) for (const [code, t] of Object.entries(set)) if (t.blocks.some((b) => b.items.some((it) => it.ex === id))) days.add(`Session ${code}`);
  out.push(...days);
  const quick = Object.values(P.quick10).some((q) => [q.warmup, q.stations, q.cooldown].some((l) => (l || []).some((s) => s.ex === id)));
  if (quick) out.push('Quick 10');
  if (P.test.tests.some((t) => t.ex === id)) out.push('Test day');
  return out;
}

const LOCKED = { table_ok: 'Opens when your table passes the safety test' };

function rungRow(l, r, before, imperial) {
  const locked = r.state === 'locked';
  const here = l.active && r.r === l.rung;
  const load = r.load ? `${imperial ? `${r.load.lb} lb` : `${r.load.kg} kg`}${r.load.each_hand ? ' each hand' : ''}` : '';
  const variant = oneUnit(r.variant);
  const amount = r.reps ? `${r.reps.join('-')} ${r.unit === 'sec' ? 'seconds' : 'reps'}${r.perSide ? ' each side' : ''}` : variant;
  const more = locked ? LOCKED[r.why] || 'Not open yet' : r.reps && r.variant !== before ? variant.charAt(0).toUpperCase() + variant.slice(1) : '';
  return html`<div class="item lib-rung${here ? ' here' : ''}">
    <div class="lib-step">${locked ? icon('lock') : l.rungs.filter((x) => x.state !== 'locked' && x.r <= r.r).length}</div>
    <div class="grow">
      <div class="t">${r.title}</div>
      <div class="s">${[load, amount].filter(Boolean).join(', ')}</div>
      ${more ? html`<div class="s dim">${more}</div>` : ''}
      ${here ? html`<div class="tag lime mt8">You are here</div>` : ''}
    </div>
  </div>`;
}

function program(id, state) {
  const imperial = weightLb(state.profile);
  const ladders = laddersOf(id, state);
  const also = alsoIn(id);
  const { level } = EXERCISES[id];
  if (!ladders.length && !also.length) {
    const why = (id === 'chair-dip' && PROGRAM.checks.chair_dips) || (JUMPS.has(id) && 'This move has jumps, so it is not in the program. Wait until you have trained 8 weeks without joint pain.');
    return html`<div class="pl-sec">In your program</div>
      <div class="note">${icon(why ? 'x' : 'info')}<div>${why || `This move is not in the program. ${level <= 2 ? 'It is an extra for days when you want something different.' : `It is an extra for later, once level ${level - 1} moves feel easy.`}`}</div></div>`;
  }
  return html`<div class="pl-sec">In your program</div>
    ${ladders.map((l) => {
      const onIt = l.mine.some((r) => r.r === l.rung);
      const where = l.blocked ? 'Backpack rows take its place until your door frame passes the safety check.' : l.active ? `You are on step ${l.step} of ${l.steps}${onIt ? '.' : `: ${l.title}.`}` : `Joins your plan in week ${l.opens}.`;
      return html`<div class="card pad0 lib-ladder">
        <div class="lib-lhead">
          <div class="h3">${l.name}</div>
          <div class="sm muted mt4">${where}</div>
          <div class="lib-track" aria-hidden="true">${l.rungs.filter((r) => r.state !== 'locked').map((r) => html`<i class="${l.active && r.r === l.rung ? 'now' : l.mine.includes(r) ? 'mine' : ''}"></i>`)}</div>
        </div>
        ${l.mine.map((r, i) => rungRow(l, r, i ? l.mine[i - 1].variant : '', imperial))}
      </div>`;
    })}
    ${also.length ? html`<div class="lib-also"><span class="sm dim">${ladders.length ? 'Also in' : 'You meet it in'}</span>${also.map((t) => html`<span class="tag">${t}</span>`)}</div>` : ''}`;
}

/* ---------------------------------------------------------------- motion */

/** The breathing circle, with the same controls as a Figure. */
function breathing(stage, autoplay) {
  const PHASES = ['Breathe in', 'Hold', 'Breathe out', 'Hold'];
  const orb = $('.pl-orb', stage);
  const word = $('.pl-orbtxt b', stage);
  const count = $('.pl-orbtxt span', stage);
  const at = (scale, offset) => ({ transform: `scale(${scale})`, offset, easing: 'ease-in-out' });
  const anim = orb.animate([at(0.45, 0), at(1, 0.25), at(1, 0.5), at(0.45, 0.75), at(0.45, 1)], { duration: 16000, iterations: Infinity });
  const show = () => {
    const t = (Number(anim.currentTime || 0) / 1000) % 16;
    word.textContent = PHASES[Math.floor(t / 4)];
    count.textContent = 4 - Math.floor(t % 4);
  };
  const timer = setInterval(show, 100);
  if (!autoplay) anim.pause();
  show();
  return {
    play: () => anim.play(),
    pause: () => anim.pause(),
    restart() {
      anim.currentTime = 0;
      show();
    },
    destroy() {
      clearInterval(timer);
      anim.cancel();
    },
  };
}

/* ----------------------------------------------------------------- view */

export const view = {
  tab: 'train',
  render(ctx) {
    const id = ctx.params[0] || '';
    return Object.hasOwn(EXERCISES, id) ? detail(ctx, id, EXERCISES[id]) : missing(ctx, id);
  },
};

function missing(ctx, id) {
  ctx.setTop({ eyebrow: 'Exercise library', title: 'Not found', small: true, back: 'library' });
  mount(
    ctx.root,
    html`<div class="card empty mt12">
      <div class="lib-miss">${icon('search')}</div>
      <div class="h2 mt12 lib-t">No exercise with that name</div>
      <p class="mt8">${id ? html`There is nothing called "${id}" here. The link may be old.` : 'This link does not name an exercise.'}</p>
      <button class="btn pri block mt20" data-act="library">Open the library</button>
    </div>`,
  );
  on(ctx.root, 'click', { library: () => ctx.go('library', { replace: true }) });
  return null;
}

function detail(ctx, id, x) {
  const { root } = ctx;
  const state = store.state;
  const breath = id === BREATH;
  const def = exAnim(id);
  const base = breath ? null : borrowed(id);
  const card = PROGRAM.cards[id] || {};
  const names = (keys) => keys.map((m) => MUSCLES[m]).join(', ');

  const next = [
    ['easier', 'Make it easier', 'down', x.easier],
    ['harder', 'Make it harder', 'up', x.harder],
  ].filter(([, , , to]) => to);
  const fact = (ic, tone, title, text, sub = '') => html`<div class="item lib-fact"><div class="ico s ${tone}">${icon(ic)}</div><div class="grow"><div class="t">${title}</div><div class="lib-txt">${text}</div>${sub ? html`<div class="s">${sub}</div>` : ''}</div></div>`;

  mount(
    root,
    html`<div class="pl-stage lib-stage${breath ? ' orb' : ''}" data-act="toggle" role="img" aria-label="${breath ? 'Breathing circle' : `Moving figure: ${x.name}`}">
        ${breath ? html`<div class="pl-orb"></div><div class="pl-orbtxt"><b></b><span class="num"></span></div>` : html`<div class="pl-fig"></div>`}
        <span class="pl-chip" id="lib-paused" hidden>Paused</span>
      </div>
      <div class="lib-ctl">
        <div class="lib-cap" id="lib-cap">${breath ? 'Follow the circle. It grows as you breathe in.' : base ? `Closest figure: ${exName(base)}. Follow the steps below.` : ''}</div>
        <button class="iconbtn" data-act="restart" data-hap aria-label="Start again">${icon('refresh')}</button>
        ${breath ? '' : html`<button class="iconbtn lib-slow num" data-act="slow" data-hap aria-label="Slow motion" aria-pressed="false">0.5x</button>`}
        <button class="iconbtn" data-act="toggle" data-hap id="lib-play" aria-label="Pause">${icon('pause')}</button>
      </div>

      <h1 class="h1 lib-name">${x.name}</h1>
      <div class="lib-tags">
        <span class="tag lime">${CATEGORIES[x.cat]}</span>
        <span class="tag">Level ${x.level} ${levelDots(x.level)}</span>
        ${x.equip.length ? x.equip.map((q) => html`<span class="tag">${GEAR[q]}</span>`) : html`<span class="tag">No gear</span>`}
        <span class="tag">${counted(id, x)}</span>
        ${x.perSide ? html`<span class="tag">Each side</span>` : ''}
        ${x.safety ? html`<button class="tag amber lib-jump" data-act="safety">${icon('shield')} Safety note</button>` : ''}
      </div>
      <p class="muted mt12">${x.summary}</p>

      <div class="pl-sec">Set up</div>
      <div class="card"><ul class="bul lib-ul">${x.setup.map((s) => html`<li>${s}</li>`)}</ul></div>
      <div class="pl-sec">Do it</div>
      <div class="card"><ol class="steps lib-ul">${x.steps.map((s) => html`<li>${s}</li>`)}</ol></div>
      <div class="pl-sec">Think</div>
      <div class="card hero lib-cues">${x.cues.map((c) => html`<div>${c}</div>`)}</div>
      <div class="pl-sec">Common mistakes</div>
      <div class="list">${x.mistakes.map((m) => html`<div class="item lib-slip"><div class="grow"><div class="lib-bad">${icon('x')}<span>${m.bad}</span></div><div class="lib-fix">${icon('check')}<span>${m.fix}</span></div></div></div>`)}</div>

      <div class="list mt20">
        ${fact('wave', 'sky', 'Breathing', x.breathing)}
        ${fact('target', 'mint', 'Where you feel it', x.feel, `Main: ${names(x.muscles.primary)}.${x.muscles.secondary.length ? ` Also: ${names(x.muscles.secondary)}.` : ''}`)}
        ${x.tempo ? fact('timer', 'amber', 'Tempo', tempoWords(id, x.tempo), `About ${sec(x.tempo.split('-').reduce((a, b) => a + +b, 0))} per rep.`) : ''}
      </div>
      ${x.safety ? html`<div class="note lib-safe mt12" id="lib-safety">${icon('shield')}<div>${x.safety}</div></div>` : ''}
      ${card.avoid ? html`<div class="note mt12">${icon('x')}<div><b>Avoid:</b> ${oneUnit(card.avoid)}</div></div>` : ''}

      ${next.length
        ? html`<div class="pl-sec">Too hard or too easy?</div>
            <div class="list">${next.map(
              ([, label, ic, to]) => html`<button class="item lib-row" data-act="open" data-id="${to}">
                <div class="thumb">${raw(thumbMarkup(to))}</div>
                <div class="grow"><div class="lib-dir">${icon(ic)}${label}</div><div class="t">${exName(to)}</div>${levelDots(EXERCISES[to].level)}</div>
                ${icon('right', 'chev')}
              </button>`,
            )}</div>`
        : ''}
      ${program(id, state)}`,
  );

  /* ---- the figure and its controls */
  const stage = $('.lib-stage', root);
  const cap = $('#lib-cap', root);
  const calm = reducedMotion();
  let motion = null;
  if (breath) motion = breathing(stage, !calm);
  else if (def) {
    // the pelvic floor figure lights up the glutes, which must stay soft: no highlight there
    motion = new Figure($('.pl-fig', stage), def, { aspect: 1.25, autoplay: !calm, hl: id !== 'kegel' });
    if (!base) {
      cap.textContent = motion.c.frames[0].label || '';
      motion.onSeg = (seg, to) => {
        if (to.label) cap.textContent = to.label;
      };
    }
  }
  let wants = !calm; // what the user asked for
  let seen = true; // the figure rests while it is scrolled out of view
  const sync = () => {
    if (motion) wants && seen ? motion.play() : motion.pause();
    const b = $('#lib-play', root);
    b.querySelector('.ic').outerHTML = String(icon(wants ? 'pause' : 'play'));
    b.setAttribute('aria-label', wants ? 'Pause' : 'Play');
    $('#lib-paused', root).hidden = wants;
  };
  sync();

  /* ---- top bar: the category, then the name once the big title has scrolled away */
  const top = (named) => ctx.setTop({ eyebrow: named ? CATEGORIES[x.cat] : 'Exercise library', title: named ? x.name : CATEGORIES[x.cat], small: true, back: 'library' });
  top(false);
  const title = $('.lib-name', root);
  let named = false;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.target === stage) {
          seen = e.isIntersecting;
          if (motion) wants && seen ? motion.play() : motion.pause();
        } else {
          const gone = !e.isIntersecting && e.boundingClientRect.top < (e.rootBounds ? e.rootBounds.top : 0) + 1;
          if (gone !== named) top((named = gone));
        }
      }
    },
    { root: root.closest('#view') },
  );
  io.observe(stage);
  io.observe(title);

  on(root, 'click', {
    toggle: () => {
      wants = !wants;
      sync();
    },
    restart: () => {
      if (motion) motion.restart();
      wants = true;
      sync();
    },
    slow: (b) => {
      const slow = motion.speed === 1;
      motion.speed = slow ? 0.5 : 1;
      b.classList.toggle('on', slow);
      b.setAttribute('aria-pressed', slow);
    },
    safety: () => $('#lib-safety', root).scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }),
    open: (b) => ctx.go('ex/' + b.dataset.id),
  });
  haptics(root);

  return () => {
    io.disconnect();
    if (motion) motion.destroy();
  };
}
