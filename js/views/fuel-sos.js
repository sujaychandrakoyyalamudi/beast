/* Fuel: craving toolkit, the ten-minute craving timer and guided breathing. */
import { html, mount, on, clock, plural, clamp, $ } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { store, dayRec } from '../core/store.js';
import { fmtDay, dayKey, fmtTime, minToHm, nowMin } from '../core/dates.js';
import { beep, keepAwake, unlockAudio } from '../core/audio.js';
import { openSheet, toast } from '../ui/sheet.js';
import { EVENING, IF_THEN, SAFETY, SHORT_LIST, SODA, SOS, STRESS, STRESS_HELP, SWAPS } from '../data/nutrition.js';
import * as N from '../logic/nutrition.js';
import { sugarRisk } from '../logic/health.js';
import { fmt, foodDay, itemFrom, line, mealRow, note, pick, quickAdd, quickLog, say, timeFrom } from './fuel-ui.js';

const STALE = 45 * 60e3;
/** The craving timer in progress, or null when there is none (or it is old). */
export function liveSos() {
  const l = N.fuelOf(store.state).live;
  return l && l.step !== 'done' && Date.now() - l.at < STALE ? l : null;
}
const typeName = (id) => SOS.types.find((x) => x.id === id)?.name || '';
const swapItem = (x) => (x.meal && N.foodById(null, x.meal)) || (x.food && N.foodById(null, x.food)) || { id: null, name: x.text, s: '1 serving', kcal: x.kcal, p: x.p, c: x.c || 0, f: x.f || 0, fib: x.fib || 0 };
const swapRow = (x, i, act = 'swap') => html`<div class="item fu-row"><button class="fu-main" data-act="${x.meal ? 'meal' : act}" data-id="${x.meal || ''}" data-i="${i}"><span class="grow"><span class="t">${x.text}</span><span class="s">${line(x)}${x.note ? ` · ${say(x.note)}` : ''}</span></span>${x.meal ? icon('right', 'chev') : ''}</button><button class="iconbtn fu-plus" data-act="${act}" data-i="${i}" aria-label="Log ${x.text}">${icon('plus')}</button></div>`;

/* ---------------------------------------------------------------- toolkit */

export function toolkitPage(ctx) {
  const s = store.state;
  if (N.isCalm(s)) return ctx.go('fuel/breathe', { replace: true });
  ctx.setTop({ title: 'Craving toolkit', small: true, back: 'fuel' });
  const all = SWAPS.flatMap((g) => g.items);
  const pages = {
    swaps: () => html`${SWAPS.map((g) => html`<div class="sec-h fu-head"><span class="eyebrow">${g.name}</span></div><div class="list">${g.items.map((x) => swapRow(x, all.indexOf(x)))}</div>`)}
      <div class="sec-h fu-head"><span class="eyebrow">Truly hungry after closing</span></div><div class="list">${SHORT_LIST.map((x) => html`<div class="item"><span class="grow"><span class="t fu-block">${x.text}</span><span class="s fu-block">${line(x)}</span></span></div>`)}</div>`,
    soda() {
      const f = N.fuelOf(s).soda;
      const c = N.sodaStatus(s, foodDay());
      const limit = (i) => (c.base ? N.sodaLimit(c.base, i + 1) : null);
      return html`${f.off ? html`<div class="card mt12"><div class="h3">No regular soda</div><p class="muted sm mt4">Nothing to taper. Log one if it happens and it shows up here.</p></div>` : html`<div class="card mt12"><div class="row between"><div><div class="h3">${c.title || 'Soda plan'}</div><p class="muted sm mt4">${c.limit == null ? `${c.used || 0} regular sodas so far this week` : `${c.used} of ${c.limit} regular sodas this week`}</p></div></div>
          <div class="row g8 mt12"><button class="btn sm grow fu-hit" data-act="can" data-i="0">${icon('plus')} 12 oz can</button><button class="btn sm grow fu-hit" data-act="can" data-i="1">${icon('plus')} 20 oz bottle</button></div></div>
        <div class="card mt12"><ol class="fu-path">${SODA.weeks.map((x, i) => html`<li class="${i + 1 === c.week ? 'on' : i + 1 < c.week ? 'done' : ''}"><b>${x.title}</b>${limit(i) ? html`<span class="tag ${i + 1 === c.week ? 'lime' : ''}">${limit(i)} a week</span>` : ''}<p class="muted sm mt4">${x.say}</p></li>`)}</ol></div>
        <p class="muted sm mt12 fu-pad">${SODA.unit}</p>
        <div class="mt12">${note(say(SODA.caffeine), 'mug')}</div><div class="mt8">${note(SODA.step2, 'spark')}</div>${sugarRisk(s) ? html`<div class="mt8">${note(SAFETY.lowSugar, 'info')}</div>` : ''}`}
        <div class="label fu-head">Regular soda a day before you started</div>
        <div class="chips fu-chips">${[['None', 0], ['A few a week', 0.5], ['1', 1], ['2', 2], ['3 or more', 3.5]].map(([name, n]) => html`<button class="chip ${f.base === n ? 'on' : ''}" data-act="base" data-n="${n}">${name}</button>`)}</div>`;
    },
    evening: () => html`<div class="card violet fu-card mt12"><ul class="fu-times">${EVENING.plan.map((x) => html`<li><b>${timeFrom(x.from, x.at)}</b><span><b class="fu-block">${x.title}</b><span class="muted sm">${x.say}</span></span></li>`)}</ul></div>
      <div class="sec-h fu-head"><span class="eyebrow">Set it up once</span></div><div class="card"><ul class="bul fu-last">${EVENING.setup.map((x) => html`<li>${x}</li>`)}</ul></div>
      <div class="sec-h fu-head"><span class="eyebrow">Plans that hold</span></div><div class="list">${IF_THEN.map((x) => html`<div class="item"><span class="grow"><span class="s fu-block">If ${say(x.if)}</span><span class="t fu-block mt4">then ${say(x.then)}</span></span></div>`)}</div>`,
    log() {
      const list = [...N.fuelOf(s).sos].reverse();
      const passed = list.filter((x) => x.end === 'passed').length;
      const insight = N.cravingInsight(s);
      if (!list.length) return html`<div class="empty">Nothing here yet. Each time you use the timer it leaves a line, and patterns show up after a few.</div>`;
      return html`<div class="card hero mt12"><div class="row g16"><div class="num big lime">${passed}</div><div class="grow"><div class="h3">${passed === 1 ? 'craving passed' : 'cravings passed'}</div><div class="muted sm">out of ${plural(list.length, 'time', 'times')} you used the timer</div></div></div>${insight?.hour != null && insight.why ? html`<p class="mt12">${N.fill(SOS.insight, { hour: fmtTime(`${insight.hour}:00`), reason: SOS.reasons.find((x) => x.id === insight.why).name.toLowerCase() })}</p>` : ''}</div>
        <div class="list mt12">${list.slice(0, 30).map((x) => html`<div class="item"><span class="grow"><span class="t fu-block">${typeName(x.type) || 'Craving'}</span><span class="s fu-block">${fmtDay(dayKey(new Date(x.at)))}, ${fmtTime(minToHm(nowMin(new Date(x.at))))}${x.after ? ` · ${x.before} to ${x.after} out of 5` : ''}</span></span><span class="tag ${x.end === 'passed' ? 'lime' : ''}">${{ passed: 'Passed', swap: 'Swap', purpose: 'On purpose', meal: 'Ate a meal' }[x.end] || ''}</span></div>`)}</div>`;
    },
  };
  const TABS = [['swaps', 'Swaps'], ['soda', 'Soda'], ['evening', 'Evening'], ['log', 'History']];
  let tab = pages[ctx.query.tab] ? ctx.query.tab : 'swaps';
  mount(ctx.root, html`<button class="card violet fu-card tap" data-act="sos"><span class="row"><span class="ico violet">${icon('sos')}</span><span class="grow"><span class="h3 fu-block">Craving right now?</span><span class="muted sm">Ten minutes, step by step</span></span>${icon('right')}</span></button>
    <div class="seg fu-seg mt16">${TABS.map(([id, name]) => html`<button class="${id === tab ? 'on' : ''}" data-act="tab" data-id="${id}">${name}</button>`)}</div><div id="fu-tab"></div>`);
  const draw = () => mount($('#fu-tab', ctx.root), pages[tab]());
  draw();
  return on(ctx.root, 'click', {
    sos: () => ctx.go('fuel/sos'),
    tab: (n) => ((tab = n.dataset.id), pick(n), draw()),
    meal: (n) => ctx.go('fuel/meal/' + n.dataset.id),
    swap: (n) => quickLog(swapItem(all[n.dataset.i])),
    can: (n) => quickLog(SODA.log[n.dataset.i], { onDone: draw }),
    base: (n) => {
      const base = Number(n.dataset.n);
      store.update((st) => (N.ensureFuel(st).soda = { base, off: base === 0 }));
      draw();
    },
  });
}

/* ---------------------------------------------------------------- breathing */

const BREATH = [
  ['Breathe in', 2300, 0.86],
  ['A little more', 1100, 1],
  ['Slowly out', 6200, 0.5],
];
/** Two breaths in, one long breath out. Moves the orb and writes the words until stop() is called. */
function breathe(orb, words) {
  let i = 0;
  let timer = 0;
  const move = (text, ms, size) => {
    words.textContent = text;
    orb.style.transitionDuration = `${ms}ms`;
    orb.style.transform = `scale(${size})`;
    orb.style.setProperty('--o', size); // reduced motion: the orb fades instead of moving
  };
  const step = () => {
    const [text, ms, size] = BREATH[i++ % BREATH.length];
    move(text, ms, size);
    timer = setTimeout(step, ms + 150);
  };
  move('Breathe out first', 1800, 0.5);
  timer = setTimeout(step, 2000);
  return () => clearTimeout(timer);
}

export function breathePage(ctx) {
  const calm = N.isCalm(store.state);
  const sigh = STRESS.find((x) => x.id === 'sigh');
  ctx.setTop({ title: 'Breathe', small: true, back: 'fuel' });
  mount(
    ctx.root,
    html`<div class="card violet fu-card center"><div class="fu-breath"><div class="fu-orb" id="fu-orb"></div><div class="fu-words" id="fu-words">Ready when you are</div></div>
        <div class="num fu-stat" id="fu-time">5:00</div>
        <button class="btn pri block mt16" data-act="go">Start</button></div>
      <div class="card mt12"><ol class="steps fu-last">${sigh.steps.map((x) => html`<li>${x}</li>`)}</ol><p class="muted sm mt12">${sigh.why} Stop if you feel dizzy.</p></div>
      ${calm ? html`<div class="mt12">${note(SAFETY.help, 'heart')}</div>` : ''}<div class="mt12">${note(STRESS_HELP, 'heart')}</div>`,
  );
  const [orb, words, time, btn] = ['#fu-orb', '#fu-words', '#fu-time', '[data-act="go"]'].map((x) => $(x, ctx.root));
  let stop = null;
  let ends = 0;
  let timer = 0;
  const end = (text) => {
    stop?.();
    stop = null;
    clearInterval(timer);
    keepAwake(false);
    orb.style.transitionDuration = '900ms';
    orb.style.transform = '';
    words.textContent = text;
    time.textContent = '5:00';
    btn.textContent = 'Start';
  };
  const off = on(ctx.root, 'click', {
    go: () => {
      if (stop) return end('Ready when you are');
      unlockAudio();
      keepAwake(true);
      ends = Date.now() + 300e3;
      stop = breathe(orb, words);
      btn.textContent = 'Stop';
      timer = setInterval(() => {
        const left = ends - Date.now();
        time.textContent = clock(Math.max(0, left / 1000));
        if (left <= 0) {
          beep('done');
          end('Well done');
        }
      }, 250);
    },
  });
  return () => {
    off();
    stop?.();
    clearInterval(timer);
    keepAwake(false);
  };
}

/* ---------------------------------------------------------------- craving timer */

const LEVELS = [[1, 'Mild'], [2, 'Noticeable'], [3, 'Strong'], [4, 'Very strong'], [5, 'Intense']];
const SAME = { soda: ['soda_12', 'soda_20'], chocolate: ['q_snickers', 'q_reeses', 'q_sandwich_cookies'], pastry: ['q_donut', 'q_cookies'], icecream: ['q_ice_cream'], salty: ['q_potato_chips', 'q_tortilla_chips'] };
const ORDER = ['type', 'level', 'why', 'ride', 'after', 'choose'];
const PREV = { level: 'type', why: 'level', hungry: 'why', purpose: 'choose' }; // from the other steps the back arrow leaves the page

export function sosPage(ctx) {
  if (N.isCalm(store.state)) return breathePage(ctx);
  if (!liveSos() && N.fuelOf(store.state).live) store.update((s) => (N.ensureFuel(s).live = null));
  let timer = 0;
  let stopBreath = null;
  const get = () => N.fuelOf(store.state).live || { step: 'type' };
  const set = (o) => {
    store.update((s) => {
      const f = N.ensureFuel(s);
      f.live = { at: Date.now(), ...(f.live || {}), ...o };
    });
    draw();
  };
  /** Write the line in the craving log and show the closing screen. */
  const finish = (end, extra = {}) => {
    store.update((s) => {
      const f = N.ensureFuel(s);
      const { at = Date.now(), type = null, why = null, before = null, after = null, act = null, hard } = f.live || {};
      f.sos = [...f.sos, { at, type, why, before, after, act, end, ...(hard ? { hard: 1 } : {}) }].slice(-200);
      const d = dayRec(s, foodDay());
      d.sos = (d.sos || 0) + 1;
      f.live = { ...(f.live || { at }), step: 'done', end, ...extra };
    });
    draw();
  };
  const eat = (item, end, qty = 1) => {
    const closed = N.kitchenStatus(store.state).closed;
    store.update((s) => N.logFood(s, item, { qty, slot: closed ? 'evening' : null, late: closed }, foodDay()));
    finish(end, { ate: item.name });
  };

  const opts = (list, act) => html`<div class="grid2 fu-opts mt16">${list.map((x) => html`<button data-act="${act}" data-id="${x.id}">${icon(x.icon)}<span>${x.name}</span></button>`)}</div>`;
  const levels = (act) => html`<div class="col g8 mt16">${LEVELS.map(([n, name]) => html`<button class="fu-level" data-act="${act}" data-n="${n}"><i style="width:${n * 18 + 10}%"></i><b>${n}</b><span>${name}</span></button>`)}</div>`;
  const head = (title, sub = '') => html`<div class="h1 mt8">${title}</div>${sub ? html`<p class="muted mt8">${sub}</p>` : ''}`;
  const hard = html`<button class="btn ghost block mt16" data-act="hard">This feels out of control</button>`;

  const steps = {
    type: () => html`${head('Good catch.', 'You opened this before the pantry. What are you craving?')}
      ${sugarRisk(store.state) ? html`<div class="mt16">${note(SAFETY.lowSugar, 'info')}</div>` : ''}${opts(SOS.types, 'type')}`,
    level: () => html`${head('How strong is it?')}${levels('level')}${hard}`,
    why: () => html`${head('What is going on?', 'A guess is fine.')}${opts(SOS.reasons, 'why')}`,
    hungry() {
      const s = store.state;
      if (N.kitchenStatus(s).closed) {
        return html`${head('Then eat.', SOS.hungryClosed)}<div class="list mt16">${SHORT_LIST.map((x, i) => swapRow(x, i, 'short'))}</div><button class="btn ghost block mt12" data-act="ride">It is more of a craving. Start the timer</button>`;
      }
      const e = N.eatNext(s);
      return html`${head('Then eat.', SOS.hungryOpen)}<div class="list mt16">${e.meals.map((m) => mealRow(m))}</div><button class="btn block mt12" data-act="other">${icon('plus')} Log something else</button><button class="btn ghost block mt8" data-act="ride">It is more of a craving. Start the timer</button>`;
    },
    ride(l) {
      const act = SOS.acts.find((x) => x.id === l.act);
      return html`<div class="center"><div class="fu-breath fu-clock"><svg viewBox="0 0 220 220" aria-hidden="true"><circle class="trk" cx="110" cy="110" r="102" /><circle class="val" id="fu-arc" cx="110" cy="110" r="102" pathLength="100" stroke-dasharray="100" /></svg><div class="fu-orb ${l.act === 'breathe' ? '' : 'fu-still'}" id="fu-orb"></div><div class="fu-words"><div class="num" id="fu-time"></div><div class="sm" id="fu-breathe"></div></div></div>
        <p class="fu-prompt" id="fu-prompt"></p></div>
        ${act ? html`<div class="card violet fu-card mt12"><div class="row"><span class="ico violet">${icon(act.icon)}</span><div class="grow"><div class="h3">${act.name}</div><div class="muted sm">${act.text}</div></div></div></div>` : ''}
        <div class="sec-h fu-head"><span class="eyebrow">${act ? 'Or try' : 'Do one thing until the timer ends'}</span></div>
        <div class="grid2 fu-opts">${SOS.acts.map((x) => html`<button class="${x.id === l.act ? 'on' : ''}" data-act="do" data-id="${x.id}">${icon(x.icon)}<span>${x.name}</span></button>`)}</div>
        <button class="btn line block mt16" data-act="early">It has passed already</button><button class="btn ghost block mt4" data-act="skip">I have decided to eat something</button>`;
    },
    after: () => html`${head('Ten minutes.', 'How strong is it now?')}${levels('after')}`,
    choose(l) {
      const lower = l.after != null && l.after < l.before;
      const swaps = SWAPS.find((g) => g.id === l.type) || SWAPS[1];
      return html`${head(lower ? 'It came down.' : l.after == null ? 'Your call.' : 'Still there.', lower ? N.fill(SOS.lower, { before: l.before, after: l.after }) : l.after == null ? 'Two good ways to do this.' : SOS.same)}
        ${l.after == null ? '' : html`<button class="btn pri block mt16" data-act="passed">${icon('check')} I am good without it</button>`}
        <div class="sec-h fu-head"><span class="eyebrow">A better version</span></div><div class="list">${swaps.items.map((x) => swapRow(x, SWAPS.flatMap((g) => g.items).indexOf(x)))}</div>
        <button class="btn line block mt12" data-act="purpose">${SOS.purpose.title}</button>${hard}`;
    },
    purpose(l) {
      const list = (SAME[l.type] || []).map((id) => N.foodById(null, id)).filter(Boolean);
      return html`${head(`${SOS.purpose.title}.`, SOS.purpose.say)}<div class="card mt16"><ol class="steps fu-last">${SOS.purpose.steps.map((x) => html`<li>${x}</li>`)}</ol></div>
        ${list.length ? html`<div class="list mt12">${list.map((x) => html`<button class="item" data-act="real" data-id="${x.id}"><span class="grow"><span class="t fu-block">${x.name}</span><span class="s fu-block">${x.s}</span></span><span class="v num">${fmt(x.kcal)}</span>${icon('plus')}</button>`)}</div>` : ''}
        <button class="btn block mt12" data-act="other">${icon('plus')} Log something else</button>`;
    },
    done(l) {
      const s = store.state;
      const n = N.fuelOf(s).sos.length;
      const insight = N.cravingInsight(s);
      const pass = l.end === 'passed';
      const text = pass ? SOS.passed[n % SOS.passed.length] : l.end === 'swap' ? SOS.swapDone : l.end === 'meal' ? 'Eat it sitting down. That is hunger handled.' : SOS.ate[n % SOS.ate.length];
      return html`<div class="fu-end center"><div class="fu-badge ${pass ? 'pop' : ''}">${icon(pass ? 'check' : 'heart')}</div>${head(pass ? 'That one is done.' : 'Logged.')}<p class="muted mt8">${pass && text.startsWith('That one is done') ? 'Each time gets a little easier.' : text}</p></div>
        ${insight?.hour != null && insight.why ? html`<div class="card sky fu-card mt20"><p>${N.fill(SOS.insight, { hour: fmtTime(`${insight.hour}:00`), reason: SOS.reasons.find((x) => x.id === insight.why).name.toLowerCase() })}</p></div>` : ''}
        ${insight?.hard ? html`<div class="card rose fu-card mt12"><p>${SAFETY.offer}</p><p class="muted sm mt8">${SAFETY.help}</p></div>` : ''}
        <button class="btn pri block mt20" data-act="close">Done</button>`;
    },
  };

  function draw() {
    clearInterval(timer);
    stopBreath?.();
    stopBreath = null;
    const l = get();
    const i = ORDER.indexOf({ hungry: 'why', purpose: 'choose' }[l.step] || l.step);
    const prev = PREV[l.step];
    ctx.setTop({ title: 'Craving timer', small: true, back: 'fuel', onBack: prev ? () => set({ step: prev }) : null });
    mount(ctx.root, html`${i >= 0 ? html`<div class="fu-dots" aria-hidden="true">${ORDER.map((_, j) => html`<i class="${j <= i ? 'on' : ''}"></i>`)}</div>` : ''}<div class="view-in">${steps[l.step] ? steps[l.step](l) : steps.type()}</div>`);
    if (l.step === 'ride') ride(l);
  }

  function ride(l) {
    const [arc, time, prompt, orb, words] = ['#fu-arc', '#fu-time', '#fu-prompt', '#fu-orb', '#fu-breathe'].map((x) => $(x, ctx.root));
    if (l.act === 'breathe') stopBreath = breathe(orb, words);
    let last = '';
    const tick = () => {
      const left = clamp((l.end - Date.now()) / 1000, 0, SOS.seconds);
      const gone = SOS.seconds - left;
      time.textContent = clock(left);
      arc.style.strokeDashoffset = String((100 * gone) / SOS.seconds);
      const p = SOS.prompts.filter((x) => x.at <= gone).pop().say;
      if (p !== last) {
        last = p;
        prompt.textContent = p;
        prompt.classList.remove('view-in');
        void prompt.offsetWidth;
        prompt.classList.add('view-in');
      }
      if (left <= 0) {
        clearInterval(timer);
        beep('done');
        set({ step: 'after' });
      }
    };
    timer = setInterval(tick, 250);
    tick();
  }

  const start = () => {
    unlockAudio();
    set({ step: 'ride', end: Date.now() + SOS.seconds * 1000 });
  };
  const allSwaps = SWAPS.flatMap((g) => g.items);
  draw();
  const off = on(ctx.root, 'click', {
    type: (n) => set({ type: n.dataset.id, step: 'level' }),
    level: (n) => set({ before: Number(n.dataset.n), step: 'why' }),
    why: (n) => (n.dataset.id === 'hungry' || get().type === 'meal' ? set({ why: n.dataset.id, step: 'hungry' }) : (store.update((s) => (N.ensureFuel(s).live.why = n.dataset.id)), start())),
    ride: start,
    do: (n) => set({ act: n.dataset.id }),
    early: () => set({ step: 'after' }),
    skip: () => set({ step: 'choose', after: null }),
    after: (n) => set({ after: Number(n.dataset.n), step: 'choose' }),
    passed: () => finish('passed'),
    purpose: () => set({ step: 'purpose' }),
    swap: (n) => eat(swapItem(allSwaps[n.dataset.i]), 'swap'),
    short: (n) => eat(swapItem(SHORT_LIST[n.dataset.i]), 'meal'),
    real: (n) => eat(N.foodById(null, n.dataset.id), 'purpose'),
    add: (n) => eat(itemFrom(n), 'meal'),
    meal: (n) => ctx.go('fuel/meal/' + n.dataset.id),
    other: () => quickAdd({ onDone: () => finish(get().step === 'hungry' ? 'meal' : 'purpose') }),
    close: () => ctx.back('fuel'),
    hard: () => {
      store.update((s) => (N.ensureFuel(s).live = { at: Date.now(), ...(N.ensureFuel(s).live || {}), hard: true }));
      openSheet({
        title: 'You are not alone in this',
        body: html`<p>${SAFETY.offer}</p><p class="muted sm mt12">${SAFETY.help}</p>
          <div class="row g8 mt16"><a class="btn sm grow fu-hit" href="tel:+18666621235">${icon('phone')} Helpline</a><a class="btn sm grow fu-hit" href="tel:988">${icon('phone')} Call 988</a></div>
          <button class="btn line block mt12" data-act="calm">Hide calorie numbers</button>`,
        onMount: (root, close) =>
          on(root, 'click', {
            calm: () => {
              store.update((s) => {
                const f = N.ensureFuel(s);
                f.calm = true;
                f.live = null;
              });
              toast('Numbers are hidden.');
              close();
              ctx.go('fuel', { replace: true });
            },
          }),
      });
    },
  });
  // the timer must be right the moment the app comes back
  const wake = () => !document.hidden && get().step === 'ride' && draw();
  document.addEventListener('visibilitychange', wake);
  return () => {
    off();
    clearInterval(timer);
    stopBreath?.();
    document.removeEventListener('visibilitychange', wake);
    if (get().step === 'done') store.update((s) => (N.ensureFuel(s).live = null));
  };
}
