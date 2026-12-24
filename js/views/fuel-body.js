/* Fuel guides about the body: sleep, energy, stress, water and heat, and where the numbers come from. */
import { html, mount, on } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { store, dayRec, dayView } from '../core/store.js';
import { dayKey, fmtDay } from '../core/dates.js';
import { confirmSheet, toast } from '../ui/sheet.js';
import { EXTRAS, HEAT, INDOOR, LEVERS, LIBIDO, PLATEAU, SAFETY, SLEEP, SLUMP, STRESS, STRESS_HELP, TRAINING_FOOD, WATER } from '../data/nutrition.js';
import * as N from '../logic/nutrition.js';
import { fmt, foodDay, imperial, kgText, note, pick, quickLog, say, timeFrom, volume } from './fuel-ui.js';

const block = (title, body, sub = '') => html`<div class="sec"><div class="sec-h"><div class="h2">${title}</div>${sub ? html`<span class="muted sm">${sub}</span>` : ''}</div>${body}</div>`;
const bullets = (list) => html`<div class="card"><ul class="bul fu-last">${list.map((x) => html`<li>${x}</li>`)}</ul></div>`;
const facts = (list) => html`<div class="list">${list.map((x) => html`<div class="item"><span class="grow"><span class="t fu-block">${x.t}</span><span class="s fu-block">${x.s}</span></span></div>`)}</div>`;
/** Tabs inside a page. pages = { id: () => html }, returns a function that unhooks everything. */
function tabbed(ctx, tabs, pages, first, handlers = {}) {
  let tab = pages[ctx.query.tab] ? ctx.query.tab : first;
  mount(ctx.root, html`<div class="seg fu-seg">${tabs.map(([id, name]) => html`<button class="${id === tab ? 'on' : ''}" data-act="tab" data-id="${id}">${name}</button>`)}</div><div id="fu-tab"></div>`);
  const box = ctx.root.querySelector('#fu-tab');
  const draw = () => mount(box, pages[tab]());
  draw();
  return on(ctx.root, 'click', {
    tab: (n) => {
      tab = n.dataset.id;
      pick(n);
      draw();
    },
    go: (n) => ctx.go(n.dataset.to),
    ...Object.fromEntries(Object.entries(handlers).map(([key, fn]) => [key, (n) => (fn(n), draw())])),
  });
}

/* ---------------------------------------------------------------- sleep, energy, stress */

export function sleepPage(ctx) {
  const s = store.state;
  const calm = N.isCalm(s);
  ctx.setTop({ title: 'Sleep and energy', small: true, back: 'fuel' });
  const pages = {
    sleep() {
      const mg = N.caffeineToday(s, foodDay());
      return html`${s.health?.flags?.snoring ? html`<div class="card amber fu-card mt12"><div class="h3">Worth a check</div><p class="muted sm mt4">${SLEEP.doctor}</p></div>` : ''}
        <div class="card violet fu-card mt12"><div class="h3">Tonight</div><ul class="fu-times mt12">${SLEEP.winddown.filter((x) => !calm || x.from === 'bed').map((x) => html`<li><b>${timeFrom(x.from, x.at)}</b><span>${x.text}</span></li>`)}</ul><p class="muted sm mt12">${SLEEP.steady}</p></div>
        <div class="card mt12"><div class="row"><span class="ico amber">${icon('mug')}</span><div class="grow"><div class="h3">Caffeine by ${say('{caffeine}')}</div><div class="muted sm">${mg ? `About ${mg} mg logged today. ` : ''}${SLEEP.caffeineMax}</div></div></div><p class="muted sm mt12">${say(SLEEP.caffeine)}</p></div>
        ${block('Light', facts(SLEEP.light))}
        ${block('Awake at night?', html`<div class="card"><p>${SLEEP.awake}</p><p class="mt12">${SLEEP.worry}</p></div>`)}
        ${block('After a bad night', html`<div class="card"><p>${say(SLEEP.badNight)}</p></div>`)}
        ${s.health?.flags?.snoring ? '' : html`<div class="mt16">${note(SLEEP.doctor, 'heart')}</div>`}`;
    },
    energy: () => html`<div class="card sky fu-card mt12"><div class="h3">Afternoon slump? Do these in order</div><ol class="steps fu-last mt12">${SLUMP.steps.map((x) => html`<li>${say(x.text)}</li>`)}</ol></div>
      ${block('Stop it before it starts', bullets(calm ? SLUMP.prevent.filter((x) => !/large lunches/.test(x)) : SLUMP.prevent))}
      ${block('Food around training', html`<div class="list">${TRAINING_FOOD.before.map((x) => html`<div class="item"><span class="grow"><span class="s fu-block">${x.if}</span><span class="t fu-block mt4">${x.then}</span></span></div>`)}</div><div class="card mt12"><ul class="bul fu-last">${[...TRAINING_FOOD.after.slice(0, calm ? 1 : 2), TRAINING_FOOD.water].map((x) => html`<li>${x}</li>`)}</ul></div>`)}
      ${calm ? '' : creatine(s)}
      <div class="mt16">${note(SLUMP.low, 'heart')}</div>`,
    stress: () => html`${STRESS.map((x) => html`<div class="card mt12"><div class="row"><span class="ico violet">${icon(x.icon)}</span><div class="grow"><div class="h3">${x.name}</div><div class="muted sm">${x.min} min. ${x.why}</div></div></div><ol class="steps fu-last mt12">${x.steps.map((y) => html`<li>${y}</li>`)}</ol>${x.id === 'sigh' ? html`<button class="btn block fu-violet mt12" data-act="go" data-to="fuel/breathe">${icon('wave')} Breathe with me</button>` : ''}</div>`)}
      <div class="mt16">${note(STRESS_HELP, 'heart')}</div>`,
    drive: () => html`<div class="card hero mt12"><div class="h3">${LIBIDO.title}</div><p class="muted mt8">${LIBIDO.intro}</p></div>
      <div class="mt12">${facts(calm ? LIBIDO.points.filter((x) => !/fat|under-eat/i.test(x.t)) : LIBIDO.points)}</div>
      <div class="mt12">${note(LIBIDO.expect, 'clock')}</div><div class="mt12">${note(LIBIDO.doctor, 'heart')}</div>`,
  };
  return tabbed(ctx, [['sleep', 'Sleep'], ['energy', 'Energy'], ['stress', 'Stress'], ['drive', 'Sex drive']], pages, 'sleep', {
    creatine: () => {
      const on = N.fuelOf(store.state).creatine;
      store.update((st) => (N.ensureFuel(st).creatine = on ? null : dayKey()));
      toast(on ? 'Turned off.' : 'Noted. Weight checks pause for 14 days.');
    },
  });
}

const creatine = (s) => {
  const since = N.fuelOf(s).creatine;
  const c = EXTRAS.creatine;
  return block(
    'Supplements',
    html`<div class="card"><div class="h3">${c.title}</div><p class="muted sm mt8">${c.say}</p><p class="muted sm mt8">${c.avoid}</p>
      <div class="row between mt12"><span class="grow"><span class="b fu-block">I take creatine</span><span class="muted sm">${since ? `Since ${fmtDay(since, { dow: false })}. ` : ''}${c.expect}</span></span><label class="switch fu-hit"><input type="checkbox" data-act="creatine" ${since ? 'checked' : ''} aria-label="I take creatine"><i></i></label></div></div>
    <p class="muted sm mt12 fu-pad">${EXTRAS.powder} Skip: ${EXTRAS.skip.join(', ').toLowerCase()}.</p>`,
  );
};

/* ---------------------------------------------------------------- water, heat, walks */

export function waterPage(ctx) {
  const s = store.state;
  const k = foodDay();
  const hot = dayView(s, k).hot || 0;
  const goal = N.waterGoal(s, k);
  const have = dayView(s, k).water || 0;
  const w = N.walkTarget(s);
  const walks = s.local?.walks || [];
  const color = { ok: 'lime', warm: 'sky', hot: 'amber', danger: 'rose' };
  ctx.setTop({ title: 'Water, heat and walks', small: true, back: 'fuel' });
  mount(
    ctx.root,
    html`<div class="card sky fu-card">
        <div class="row between"><div><div class="num big">${have}<span class="fu-of"> of ${goal}</span></div><div class="muted sm mt4">glasses, about ${volume(goal)} in total</div></div>
          <div class="row g8"><button class="iconbtn" data-act="water" data-n="-1" aria-label="One glass less">${icon('minus')}</button><button class="iconbtn fu-drink" data-act="water" data-n="1" aria-label="Add a glass">${icon('plus')}</button></div></div>
        <div class="fu-segs mt12" aria-hidden="true">${Array.from({ length: goal }, (_, i) => html`<i class="${i < have ? 'on' : ''}"></i>`)}</div>
        <div class="label fu-head">How hot is it today?</div>
        <div class="seg fu-seg">${[['0', 'Normal'], ['2', 'Hot, +2'], ['4', 'Very hot, +4']].map(([n, name]) => html`<button class="${Number(n) === hot ? 'on' : ''}" data-act="hot" data-n="${n}">${name}</button>`)}</div>
        <p class="muted sm mt8">${HEAT.hot}</p>
      </div>
      ${block('When to drink', html`<div class="card"><ol class="steps fu-last">${WATER.schedule.map((x) => html`<li>${x}</li>`)}</ol><p class="muted sm mt12">${WATER.evening}</p></div>`)}
      <div class="mt12">${note(WATER.color, 'eye')}</div><div class="mt8">${note(WATER.counts, 'glass')}</div><div class="mt8">${note(WATER.tooMuch)}</div>
      ${block('Heat and walking', html`<div class="list">${HEAT.levels.map((x) => html`<div class="item"><span class="tag ${color[x.id]} fu-heat">${imperial() ? x.f : x.c}</span><span class="grow"><span class="t fu-block">${x.title}</span><span class="s fu-block">${x.say}</span></span></div>`)}</div><p class="muted sm mt12 fu-pad">Use the "feels like" temperature. Full sun feels up to ${imperial() ? '15°F' : '8°C'} hotter. ${HEAT.adjust}</p>
        <div class="mt12">${note(HEAT.stop, 'sun')}</div><div class="card rose fu-card mt8"><div class="h3">Emergency</div><p class="muted sm mt4">${HEAT.call}</p></div><div class="mt8">${note(HEAT.storm, 'bolt')}</div>`)}
      ${block('Where to walk', html`${walks.length ? html`<div class="list">${walks.map((x) => html`<div class="item"><span class="ico mint">${icon('pin')}</span><span class="grow"><span class="t fu-block">${x.n}</span><span class="s fu-block">${x.t}</span></span></div>`)}</div>${(s.local.notes || []).length ? html`<ul class="bul muted sm mt12 fu-pad">${s.local.notes.map((x) => html`<li>${x}</li>`)}</ul>` : ''}<div class="sec-h fu-head"><span class="eyebrow">Indoors</span></div>` : ''}
        <div class="list">${INDOOR.map((x) => html`<div class="item"><span class="ico gray">${icon('walk')}</span><span class="grow t">${x.text}</span><span class="v">${x.min} min</span></div>`)}</div>`, `Goal ${fmt(w.steps)} steps or ${w.minutes} min`)}`,
  );
  return on(ctx.root, 'click', {
    water: (n) => {
      store.update((st) => N.addWater(st, Number(n.dataset.n), k));
      ctx.refresh();
    },
    hot: (n) => {
      store.update((st) => (dayRec(st, k).hot = Number(n.dataset.n)));
      ctx.refresh();
    },
  });
}

/* ---------------------------------------------------------------- your numbers */

const RULE = { need_data: 'Not enough weigh-ins', paused: 'Skipped, unusual weeks', too_fast: 'Too fast, more food', slightly_fast: 'A little fast, more food', strength_dropping: 'Protect strength', on_track: 'On track', fix_habit_first: 'Tighten the log first', recomposition: 'Waist down, no change', maintenance_break: 'Two weeks at maintenance', add_steps: 'More steps', accept_slower: 'Keep going', trim_food: 'Small trim' };

export function numbersPage(ctx) {
  const s = store.state;
  const k = foodDay();
  const t = N.targets(s, k);
  if (t.locked === 'ed') return ctx.go('fuel', { replace: true });
  ctx.setTop({ title: 'Your numbers', small: true, back: 'fuel' });
  const row = (a, b, sub = '') => html`<div class="item"><span class="grow"><span class="t fu-block">${a}</span>${sub ? html`<span class="s fu-block">${sub}</span>` : ''}</span><span class="v num">${b}</span></div>`;
  const hide = html`<div class="sec"><button class="btn ghost block" data-act="calm">${icon('eye')} Hide calories and weight</button></div>`;
  let body;
  if (t.locked) {
    body = html`<div class="card amber fu-card"><div class="h3">${t.reason === 'todo' ? 'Health questions first' : 'Check with a clinician first'}</div><p class="muted sm mt8">${t.note}</p>${t.reason === 'todo' ? html`<button class="btn pri block mt16" data-act="go" data-to="welcome?edit=health">Answer them now</button>` : ''}</div>
      ${block('How targets work', bullets(['Your resting energy comes from sex, age, height and weight.', 'Daily activity is added on top. Workouts and walks are already in it.', 'A gentle gap below that is the target. It is checked against the scale every two weeks.']))}`;
  } else {
    const b = N.breakdown(s, k);
    const h = N.handPlan(t.kcal, t.protein);
    const pace = (100 * b.rate) / b.kg;
    const checks = N.fuelOf(s).reviews.filter((r) => r.rule).slice(-8).reverse();
    const cut = t.phase === 'cut';
    body = html`<div class="card hero"><div class="row between"><div><div class="num big">${fmt(t.kcal)}</div><div class="muted sm mt4">calories a day</div></div><div class="center"><div class="num big sky">${t.protein} g</div><div class="muted sm mt4">protein</div></div></div>
        ${t.note ? html`<p class="muted sm mt16">${t.note}</p>` : ''}</div>
      <div class="list mt12">
        ${row('Resting energy', fmt(b.rest), 'What your body burns lying still')}
        ${row('You burn about', fmt(b.maintenance), b.learned ? `A full day, adjusted ${b.learned > 0 ? 'up' : 'down'} by ${Math.abs(b.learned)} from your scale` : 'A full normal day, workouts and walks included')}
        ${cut ? row('Daily gap', `${fmt(b.maintenance - t.kcal)}`, `Aims at about ${kgText(b.rate, 1)} a week (${pace.toFixed(1)}% of your weight)`) : ''}
        ${b.maintenance <= b.floor ? row('Lowest the app will go', fmt(b.maintenance), 'Your body uses no more than this, so the app holds you here and plans no weight loss') : row('Lowest the app will go', fmt(b.floor))}
        ${row('Carbs, fat, fiber', `${t.carbs} · ${t.fat} · ${t.fiber} g`, 'Guides, not rules. Protein and calories matter most')}
        ${row('In your hands', `${h.palm} · ${h.fist} · ${h.cupped} · ${h.thumb}`, 'Palms, fists, cupped hands, thumbs a day')}
      </div>
      ${cut ? html`<div class="mt12">${note(b.nextCheck ? (b.nextCheck === b.week ? 'Your next weight check comes with this week\'s check-in.' : `Next weight check: week ${b.nextCheck}. You are in week ${b.week}. Until then the target stays put.`) : 'No more weight checks before your date. Keep going.', 'calendar')}</div>` : ''}
      ${b.nextRecharge && cut ? html`<div class="mt8">${note(`Week ${b.nextRecharge} is a recharge week: seven days at maintenance, on purpose.`, 'bolt')}</div>` : ''}
      ${block('Easy ways to adjust', html`<div class="list">${LEVERS.down.map((x) => row(x.text, x.kcal))}</div><div class="sec-h fu-head"><span class="eyebrow">Need more?</span></div><div class="list">${LEVERS.up.map((x) => row(x.text, `+${x.kcal}`))}</div>`)}
      ${block('Quick protein', html`<div class="list">${LEVERS.protein.map((x) => {
        const f = N.foodById(s, x.id);
        return html`<div class="item fu-row"><div class="fu-main"><span class="grow"><span class="t">${x.text}</span><span class="s">${f.p} g for ${f.kcal} cal</span></span></div><button class="iconbtn fu-plus" data-act="log" data-id="${x.id}" aria-label="Log it">${icon('plus')}</button></div>`;
      })}</div>`)}
      ${checks.length ? block('Weight checks', html`<div class="list">${checks.map((r) => row(RULE[r.rule] || r.rule, r.kcalTo !== r.kcalFrom ? `${fmt(r.kcalFrom)} → ${fmt(r.kcalTo)}` : fmt(r.kcalTo), `Week ${r.w}, ${fmtDay(r.d, { dow: false })}`))}</div>`) : ''}
      ${block('If the scale gets stuck', html`<div class="card"><ol class="steps fu-last">${PLATEAU.map((x) => html`<li><b>${x.t}.</b> ${x.s}</li>`)}</ol></div>`)}
      ${block('Safety', html`<div class="card"><p class="muted sm">${say(SAFETY.floor, { floor: fmt(b.floor) })}</p><p class="b sm mt12">See a doctor soon for:</p><ul class="bul fu-last sm mt8">${SAFETY.soon.map((x) => html`<li>${x}</li>`)}</ul><p class="muted sm mt12">${SAFETY.meds}</p><p class="muted sm mt8">${SAFETY.checkup}</p></div>`)}`;
  }
  mount(ctx.root, html`${body}${hide}`);
  return on(ctx.root, 'click', {
    go: (n) => ctx.go(n.dataset.to),
    log: (n) => quickLog(N.foodById(store.state, n.dataset.id)),
    calm: async () => {
      if (!(await confirmSheet({ title: 'Hide the numbers?', text: 'Fuel switches to plates and habits: no calories, no weight checks. You can switch back on the Fuel page.', yes: 'Hide them', no: 'Keep them' }))) return;
      store.update((st) => (N.ensureFuel(st).calm = true));
      ctx.go('fuel');
    },
  });
}
