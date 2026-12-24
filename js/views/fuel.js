/* Fuel: today's food, water and evening on one page. Sub-pages live in the fuel-*.js files next to this one. */
import { html, mount, on, plural } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { store, dayRec, dayView } from '../core/store.js';
import { addDays, dayKey, fmtDay, fmtTime, minToHm, nowMin, weekday, DOW_LONG } from '../core/dates.js';
import { openSheet, confirmSheet, toast } from '../ui/sheet.js';
import { HAND, MODES, SAFETY, SICK_BACK, SLEEP, SLOTS, SODA, SOS, WELCOME_BACK } from '../data/nutrition.js';
import * as N from '../logic/nutrition.js';
import { amountSheet, clockFrom, fmt, itemFrom, line, link, mealRow, note, pct, prot, qtyText, quickAdd, quickLog, rings, settle, timeFrom, volume } from './fuel-ui.js';
import { logPage } from './fuel-log.js';
import { mealsPage, mealPage, shopPage, outPage } from './fuel-food.js';
import { sleepPage, waterPage, numbersPage } from './fuel-body.js';
import { toolkitPage, sosPage, breathePage, liveSos } from './fuel-sos.js';
import { reviewPage } from './fuel-review.js';

const PAGES = { log: logPage, meals: mealsPage, meal: mealPage, shop: shopPage, out: outPage, toolkit: toolkitPage, sos: sosPage, breathe: breathePage, sleep: sleepPage, water: waterPage, numbers: numbersPage, review: reviewPage };

export const view = {
  tab: 'fuel',
  render(ctx) {
    const page = PAGES[ctx.params[0]];
    return page ? page(ctx, ctx.params[1]) : main(ctx);
  },
};

/* ---------------------------------------------------------------- hero */

function hero({ t, tot }) {
  const left = t.kcal - tot.kcal;
  const pLeft = t.protein - tot.protein;
  const mid = html`<div><div class="num fu-left">${fmt(Math.abs(left))}</div><div class="xs muted">${left >= 0 ? 'cal left' : 'cal above'}</div></div>`;
  const bar = (name, have, goal, color) => html`<div><div class="xs muted">${name}</div><div class="bar thin ${color} mt4"><i style="width:${pct(have, goal)}"></i></div><div class="xs mt4"><b>${have}</b><span class="dim"> / ${goal} g</span></div></div>`;
  return html`<button class="card hero tap" data-act="go" data-to="fuel/numbers" aria-label="Today's numbers">
    <span class="row g16">
      ${rings(tot.kcal / t.kcal, tot.protein / t.protein, mid)}
      <span class="grow">
        <span class="fu-key"><i class="dot"></i>Calories</span>
        <span class="fu-num"><b class="num">${fmt(tot.kcal)}</b> of ${fmt(t.kcal)}</span>
        <span class="fu-key mt16"><i class="dot fu-sky"></i>Protein</span>
        <span class="fu-num"><b class="num">${tot.protein}</b> of ${t.protein} g</span>
        <span class="xs muted mt4 fu-block">${pLeft > 10 ? `${pLeft} g to go` : 'Goal reached'}</span>
      </span>
    </span>
    <span class="grid3 mt16">${bar('Carbs', tot.carbs, t.carbs, 'amber')}${bar('Fat', tot.fat, t.fat, 'violet')}${bar('Fiber', tot.fiber, t.fiber, 'fu-mint')}</span>
    ${left < -50 ? html`<span class="fu-line">One day over is not a trend. Your next meal is normal.</span>` : t.note ? html`<span class="fu-line">${t.note}</span>` : ''}
  </button>`;
}

/** Shown while the health questions are open or a clinician's OK is missing. */
function lockedHero({ t, tot }) {
  const todo = t.reason === 'todo';
  return html`<div class="card amber fu-card">
    <div class="row top"><span class="ico amber">${icon(todo ? 'lock' : 'heart')}</span><div class="grow"><div class="h3">${todo ? 'Your targets are waiting' : 'Check first, then numbers'}</div><p class="muted sm mt4">${t.note}</p></div></div>
    ${todo ? html`<button class="btn pri block mt16" data-act="go" data-to="welcome?edit=health">Answer the health questions</button>` : html`<button class="btn line block mt16" data-act="cleared">My clinician says it is fine</button>`}
    ${tot.count ? html`<p class="muted sm mt12 center">Logged today: ${line({ kcal: tot.kcal, p: tot.protein })}</p>` : ''}
  </div>`;
}

/** Calm mode: no numbers, just plates. */
function plates({ d }) {
  const got = d.plates || {};
  const n = SLOTS.filter((x) => got[x.id]).length;
  return html`<div class="card hero">
    <div class="row between"><div class="h3">Today's plates</div><span class="muted sm">${n ? `${n} ticked` : 'Tick as you go'}</span></div>
    <div class="fu-plates mt12">${SLOTS.map((x) => html`<button class="fu-plate ${got[x.id] ? 'on' : ''}" data-act="plate" data-slot="${x.id}" aria-pressed="${got[x.id] ? 'true' : 'false'}">${icon(got[x.id] ? 'check' : x.icon)}<span>${x.short}</span></button>`)}</div>
    <p class="muted sm mt12">${HAND.plate}</p>
  </div>`;
}

const fastRow = ({ s, k, now, kit }) => {
  const again = kit.closed ? [] : N.againFoods(s, k, now, 12).filter((x) => !x.item.soda).slice(0, 8); // soda has its own card, not a one-tap reminder
  return html`<div class="row g8 mt12">
      <button class="btn pri grow" data-act="go" data-to="fuel/log">${icon('plus')} Log food</button>
      <button class="btn" data-act="quick">${icon('bolt')} Quick add</button>
    </div>
    ${again.length ? html`<div class="mt12"><div class="chips scroll fu-chips" aria-label="Log again">${again.map(({ item, qty }) => html`<button class="chip" data-act="add" data-id="${item.id || ''}" data-name="${item.name}" data-q="${qty}">${icon('plus')}<span class="fu-clip">${item.name}</span><span class="dim">${fmt(item.kcal * qty)}</span></button>`)}</div></div>` : ''}`;
};

/* ---------------------------------------------------------------- water */

function water({ d, t }) {
  const have = d.water || 0;
  const goal = t.water;
  const done = have >= goal;
  return html`<div class="card sky fu-card mt12">
    <div class="row">
      <button class="fu-main fu-tight" data-act="go" data-to="fuel/water"><span class="ico sky">${icon('drop')}</span><span class="grow"><span class="t">Water</span><span class="s">${done ? `Goal reached · ${plural(have, 'glass', 'glasses')}` : `${have} of ${goal} glasses · ${volume(have)}`}</span></span></button>
      ${have ? html`<button class="iconbtn clear" data-act="water" data-n="-1" aria-label="One glass less">${icon('minus')}</button>` : ''}
      <button class="iconbtn fu-drink" data-act="water" data-n="1" aria-label="Add a glass">${icon('plus')}</button>
    </div>
    <div class="fu-segs mt12" aria-hidden="true">${Array.from({ length: goal }, (_, i) => html`<i class="${i < have ? 'on' : ''}"></i>`)}</div>
  </div>`;
}

/* ---------------------------------------------------------------- evening */

/** The next steps of the wind-down with their clock times. */
function windDown(s, now) {
  const next = SLEEP.winddown.filter((x) => x.from === 'bed' && N.minsUntil(s, clockFrom(x.from, x.at), now) > -15).slice(0, 3);
  return next.length ? html`<ul class="fu-times mt12">${next.map((x) => html`<li><b>${timeFrom(x.from, x.at)}</b><span>${x.text}</span></li>`)}</ul>` : '';
}

/** One card that follows the evening: plan the snack, snack window, last call, closed. */
function evening({ s, d, kit, now }, gap) {
  const snack = N.plannedSnack(s);
  const had = d.foods.some((x) => x.slot === 'evening');
  const sos = html`<button class="btn line block mt12" data-act="go" data-to="fuel/sos">${icon('sos')} Craving? 10-minute timer</button>`;
  if (d.kitchen) {
    return html`<div class="card violet fu-card ${gap}">
      <div class="row"><span class="ico violet">${icon('lock')}</span><div class="grow"><div class="t h3">Kitchen closed</div><div class="muted sm">At ${fmtTime(minToHm(nowMin(new Date(d.kitchen))))}. That is a win.</div></div><button class="btn ghost sm fu-hit" data-act="kitchen">Undo</button></div>
      ${windDown(s, now)}${sos}
    </div>`;
  }
  if (kit.closed) {
    return html`<div class="card violet fu-card ${gap}">
      <div class="row"><span class="ico violet">${icon('moon')}</span><div class="grow"><div class="h3">The kitchen is closed</div><div class="muted sm">Since ${fmtTime(kit.closesAt)}. Lights off in there, teeth brushed, water filled.</div></div></div>
      <button class="btn block mt12 fu-violet" data-act="kitchen">${icon('check')} Closed for tonight</button>${sos}
    </div>`;
  }
  const soon = kit.phase === 'soon';
  const title = soon ? "Tonight's snack" : kit.phase === 'last' ? 'Last call' : 'Snack time';
  const sub = soon ? `Opens at ${fmtTime(kit.snackFrom)}. Decide now, enjoy it later.` : had ? 'Snack done. Close the kitchen whenever you are ready.' : 'Plate it, sit down, enjoy it.';
  return html`<div class="card violet fu-card ${gap}">
    <div class="row"><span class="ico violet">${icon('moon')}</span><div class="grow"><div class="h3">${title}</div><div class="muted sm">${sub}</div></div>${soon ? '' : html`<div class="center"><div class="num fu-min">${kit.minsLeft}</div><div class="xs muted">min left</div></div>`}</div>
    ${had ? '' : html`<div class="fu-in mt12"><button class="fu-main" data-act="meal" data-id="${snack.id}"><span class="grow"><span class="t">${snack.name}</span><span class="s">${line(snack)}</span></span></button><button class="iconbtn clear" data-act="swap" aria-label="Choose another snack">${icon('swap')}</button>${soon ? '' : html`<button class="btn sm fu-violet fu-hit" data-act="add" data-id="${snack.id}" data-slot="evening">Log</button>`}</div>`}
    ${soon ? '' : html`<button class="btn line block mt12" data-act="kitchen">${icon('lock')} Close the kitchen</button>`}
  </div>`;
}

function snackSheet(refresh) {
  const s = store.state;
  const left = (N.targets(s).kcal || 9999) - N.dayTotals(s).kcal;
  const list = [...N.eveningSnacks].sort((a, b) => (b.kcal <= left) - (a.kcal <= left)); // what still fits comes first
  openSheet({
    title: "Tonight's snack",
    body: html`<div class="list">${list.map((m) => html`<button class="item" data-act="pick" data-id="${m.id}"><span class="grow"><span class="t fu-block">${m.name}</span><span class="s fu-block">${line(m)} · ${m.min} min</span></span>${N.plannedSnack(s).id === m.id ? icon('check', 'lime') : ''}</button>`)}</div>`,
    onMount(root, close) {
      on(root, 'click', {
        pick: (n) => {
          store.update((st) => (N.ensureFuel(st).snack = n.dataset.id));
          close();
          refresh();
        },
      });
    },
  });
}

/* ---------------------------------------------------------------- next meal, today's log */

function next({ s, k, now, calm }) {
  const e = N.eatNext(s, now, k);
  if (e.tomorrow) return html`<div class="sec"><div class="sec-h"><div><div class="h2">Tomorrow: breakfast</div><div class="muted sm mt4">Pick one and set it out tonight.</div></div><button class="fu-hit" data-act="go" data-to="fuel/meals?slot=breakfast">All ideas</button></div><div class="list">${e.meals.map((m) => mealRow(m, true))}</div></div>`;
  const goal = e.kcal ? `About ${fmt(e.kcal)} cal, ${e.protein} g protein` : '';
  if (!e.meals.length) {
    return html`<div class="sec"><div class="sec-h"><div class="h2">What to eat next</div></div>${note('You are close to today\'s number. Still hungry? Yogurt, cottage cheese or a glass of milk fits any day.', 'leaf')}</div>`;
  }
  return html`<div class="sec">
    <div class="sec-h"><div><div class="h2">Next: ${e.name.toLowerCase()}</div>${goal && !calm ? html`<div class="muted sm mt4">${goal}</div>` : ''}</div><button class="fu-hit" data-act="go" data-to="fuel/meals?slot=${e.slot === 'evening' ? 'snack' : e.slot}">All ideas</button></div>
    <div class="list">${e.meals.map((m) => mealRow(m, calm))}</div>
  </div>`;
}

function dayLog({ d, t }) {
  const groups = SLOTS.map((x) => [x, d.foods.filter((f) => (f.slot || 'snack') === x.id)]).filter((g) => g[1].length);
  return html`<div class="sec">
    <div class="sec-h"><div class="h2">Today's log</div>${d.foods.length ? html`<span class="muted sm">${plural(d.foods.length, 'entry', 'entries')}</span>` : ''}</div>
    <div class="list">
      ${groups.map(
        ([x, foods]) => html`<div class="fu-group"><span class="eyebrow">${x.short}</span><span class="xs muted">${fmt(foods.reduce((a, f) => a + f.kcal, 0))} cal</span></div>
          ${foods.map((f) => html`<button class="item fu-entry" data-act="entry" data-id="${f.id}"><span class="grow"><span class="t fu-block">${f.name}</span><span class="s fu-block">${f.qty && f.qty !== 1 ? `${qtyText(f.qty)} × ` : ''}${f.s || ''}${prot(f.p)}</span></span><span class="v num">${fmt(f.kcal)}</span></button>`)}`,
      )}
      <div class="item"><span class="ico gray">${icon('hand')}</span><button class="fu-main fu-tight" data-act="hands"><span class="grow"><span class="t">Ate to plan</span><span class="s">${groups.length ? 'Portions right, not every bite logged' : 'No time to log? Portions about right counts too'}</span></span></button>
        <label class="switch fu-hit"><input type="checkbox" data-act="plan" ${d.plan ? 'checked' : ''} aria-label="Ate to plan"><i></i></label></div>
    </div>
    ${t.locked ? '' : html`<button class="linkbtn fu-hit fu-pad" data-act="hands">How the hand method works</button>`}
  </div>`;
}

function handSheet({ t }) {
  const h = t.kcal ? N.handPlan(t.kcal, t.protein) : null;
  // a main meal gets about a third of the day, a bit more of the vegetables
  const each = (x) => {
    const n = Math.max(0.5, Math.round(h[x.id] * (x.id === 'fist' ? 0.9 : 0.62)) / 2);
    return `${qtyText(n)} ${n > 1 ? x.many : x.one}`;
  };
  openSheet({
    title: 'Portions by hand',
    body: html`<p class="muted sm">${HAND.plate}</p>
      ${h ? html`<div class="fu-hands mt16">${HAND.portions.map((x) => html`<div><div class="num big lime">${h[x.id]}</div><div class="b sm mt4">${h[x.id] === 1 ? x.one : x.many}</div></div>`)}</div><p class="center muted sm mt8">Your whole day, about ${fmt(t.kcal)} calories</p>` : ''}
      <ul class="bul mt16">${HAND.portions.map((x) => html`<li><b>${x.name}.</b> ${x.means}${h ? `. About ${x.kcal} calories` : ''}.</li>`)}</ul>
      ${h ? html`<p class="muted sm mt8">${N.fill(HAND.split, { each: HAND.portions.map(each).join(', ') })}</p>` : ''}
      <div class="mt16">${note(HAND.tick, 'check')}</div>`,
  });
}

/* ---------------------------------------------------------------- soda */

function soda({ s, k }) {
  const f = N.fuelOf(s);
  const c = N.sodaStatus(s, k);
  if (c.ask) {
    return html`<div class="card mt12"><div class="row"><span class="ico rose">${icon('soda')}</span><div class="grow"><div class="h3">How much regular soda do you drink?</div><div class="muted sm">Sweet tea, sports and energy drinks count too.</div></div></div>
      <div class="chips fu-chips mt12">${[['None', 0], ['A few a week', 0.5], ['1 a day', 1], ['2 a day', 2], ['3 or more', 3.5]].map(([name, n]) => html`<button class="chip" data-act="soda-base" data-n="${n}">${name}</button>`)}</div></div>`;
  }
  if (!c.on || f.soda.off) return '';
  const settled = c.week >= 5 && !c.used;
  const dots = c.limit != null && c.limit <= 14 ? html`<div class="fu-segs fu-rose mt12" aria-hidden="true">${Array.from({ length: Math.max(c.limit, Math.ceil(c.used)) }, (_, i) => html`<i class="${i < c.used ? 'on' : ''}"></i>`)}</div>` : '';
  if (settled) return '';
  return html`<div class="card mt12">
    <button class="fu-main fu-tight fu-wide" data-act="go" data-to="fuel/toolkit?tab=soda"><span class="ico rose">${icon('soda')}</span><span class="grow"><span class="t">Soda plan: ${c.title.toLowerCase()}</span><span class="s">${c.limit == null ? `${c.used} regular so far this week` : `${c.used} of ${c.limit} regular this week`}</span></span>${icon('right', 'dim')}</button>
    ${dots}
    <p class="muted sm mt12">${c.over ? SODA.over : c.say}</p>
    <div class="row g8 mt12"><button class="btn sm grow fu-hit" data-act="soda" data-i="0">${icon('plus')} 12 oz can</button><button class="btn sm grow fu-hit" data-act="soda" data-i="1">${icon('plus')} 20 oz bottle</button></div>
  </div>`;
}

/* ---------------------------------------------------------------- not a normal day */

/** Rough day: the two smallest things that still make it a good day. */
function roughSheet(ctx, k) {
  const calm = N.isCalm(store.state);
  const row = (done, act, ic, name, sub) => html`<button class="item" data-act="${act}" aria-pressed="${done}"><span class="ico ${done ? '' : 'gray'}">${icon(done ? 'check' : ic)}</span><span class="grow"><span class="t fu-block">${name}</span><span class="s fu-block">${done ? 'Done' : sub}</span></span></button>`;
  const draw = (el) => {
    const m = N.minimumDay(store.state, k);
    mount(el, html`<p>${m.moved && m.logged ? MODES.rough.done : MODES.rough.say}</p><div class="list mt16">${row(m.moved, 'moved', 'walk', 'Move for 10 minutes', 'A walk, a stretch, anything. Tap when done')}${row(m.logged, 'log', 'list', calm ? 'Tick one plate' : 'Log one thing', 'Any meal or snack')}</div>`);
  };
  openSheet({
    title: MODES.rough.name,
    body: '',
    onMount(root, close) {
      draw(root);
      on(root, 'click', {
        moved: () => {
          store.update((st) => {
            const d = dayRec(st, k);
            if (d.moved) delete d.moved;
            else d.moved = true;
          });
          draw(root);
        },
        log: () => {
          close();
          if (!calm) ctx.go('fuel/log');
        },
      });
    },
  });
}

function modeSheet(ctx, k) {
  const refresh = ctx.refresh;
  const s = store.state;
  const cur = N.breakOn(s, k);
  const row = (id) => html`<button class="item" data-act="mode" data-id="${id}"><span class="ico ${{ rough: 'amber', ate: 'rose', sick: 'sky', travel: 'violet', reset: '' }[id]}">${icon(MODES[id].icon)}</span><span class="grow"><span class="t fu-block">${MODES[id].name}</span><span class="s fu-block">${MODES[id].sub}</span></span></button>`;
  openSheet({
    title: 'Not a normal day?',
    body: html`<div class="list">${(N.isCalm(s) ? ['rough', 'sick', 'travel'] : ['rough', 'ate', 'sick', 'travel', 'reset']).map(row)}</div>
      ${cur ? html`<button class="btn pri block mt16" data-act="end">Back to normal</button>` : ''}`,
    onMount(root, close) {
      on(root, 'click', {
        end: () => {
          store.update((st) => N.setBreak(st, null, k));
          toast(cur === 'sick' ? 'Glad you are better.' : 'Back to normal.');
          close();
          refresh();
        },
        mode: (n) => {
          const id = n.dataset.id;
          if (id === 'rough') {
            close();
            return roughSheet(ctx, k);
          }
          if (id === 'sick' || id === 'travel') store.update((st) => N.setBreak(st, id, k));
          if (id === 'reset') store.update((st) => N.setBreak(st, 'reset', k, 7));
          close();
          refresh();
          openSheet({ title: MODES[id].name, body: html`<p>${MODES[id].say}</p>${id === 'sick' ? html`<div class="mt16">${note(SICK_BACK, 'heart')}</div>` : ''}` });
        },
      });
    },
  });
}

const breakCard = (s, k) => {
  const id = N.breakOn(s, k);
  if (!id || !MODES[id]) return '';
  return html`<div class="card sky fu-card fu-mb"><div class="row"><span class="ico sky">${icon(MODES[id].icon)}</span><div class="grow"><div class="h3">${{ sick: 'Rest mode', travel: 'Travel mode', reset: 'Reset week' }[id]}</div><div class="muted sm">${MODES[id].say}</div></div></div><button class="btn sm block mt12 fu-hit" data-act="end-break">Back to normal</button></div>`;
};

/* ---------------------------------------------------------------- page */

function main(ctx) {
  const s = store.state;
  const now = new Date();
  const k = N.eveningKey(s, now);
  const v = { s, now, k, d: dayView(s, k), t: N.targets(s, k), tot: N.dayTotals(s, k), kit: N.kitchenStatus(s, now), calm: N.isCalm(s) };
  const { t, kit, calm } = v;
  const live = liveSos();
  const late = k !== dayKey(now);
  const open = kit.phase === 'day';
  const top = !calm && !open && kit.phase !== 'soon'; // from the snack window on, the evening comes first
  const eve = calm || open ? '' : evening(v, top ? 'fu-mb' : 'mt12');
  const review = t.reason === 'todo' ? null : N.review(s, k, now);
  const quiet = !v.d.foods.length && !v.d.water && !review && [1, 2, 3].every((i) => !dayView(s, addDays(k, -i)).foods.length && !dayView(s, addDays(k, -i)).water) && N.fuelOf(s).recents.length > 0;

  ctx.setTop({
    eyebrow: late ? `Still ${DOW_LONG[weekday(k)]} night` : fmtDay(k),
    title: 'Fuel',
    actions: html`<button class="btn sm fu-sos fu-hit" data-act="sos">${icon(calm ? 'wave' : 'sos')} ${calm ? 'Breathe' : SOS.button}</button>`,
    handlers: { sos: () => ctx.go(calm ? 'fuel/breathe' : 'fuel/sos') },
  });

  mount(
    ctx.root,
    html`${live && !calm ? html`<button class="card violet fu-card tap fu-mb" data-act="go" data-to="fuel/sos"><span class="row"><span class="ico violet">${icon('timer')}</span><span class="grow"><span class="h3 fu-block">Your craving timer is open</span><span class="muted sm">Tap to continue</span></span>${icon('right')}</span></button>` : ''}
    ${quiet ? html`<div class="card hero fu-mb"><p>${WELCOME_BACK}</p></div>` : ''}
    ${breakCard(s, k)}
    ${review ? html`<button class="card hero tap fu-mb" data-act="go" data-to="fuel/review"><span class="row"><span class="ico">${icon('trend')}</span><span class="grow"><span class="h3 fu-block">${review.title}</span><span class="muted sm">One minute, then pick one focus</span></span>${icon('right')}</span></button>` : ''}
    ${top ? eve : ''}
    ${calm ? plates(v) : t.locked ? lockedHero(v) : hero(v)}
    ${calm ? '' : fastRow(v)}
    ${water(v)}
    ${top ? '' : eve}
    ${next(v)}
    ${calm ? '' : dayLog(v)}
    ${calm ? '' : soda(v)}
    <div class="sec"><div class="sec-h"><div class="h2">Guides</div></div><div class="list">
      ${link('fuel/meals', 'fuel', 'Meal ideas', calm ? '32 simple, cheap recipes' : '32 cheap, high-protein recipes')}
      ${link('fuel/shop', 'cart', 'Grocery guide', 'List, prices, sample week, savings', 'mint')}
      ${link('fuel/out', 'store', 'Eating out', `What to order at ${N.outPlaces(s).length} usual places`, 'amber')}
      ${calm ? '' : link('fuel/toolkit', 'cookie', 'Craving toolkit', open ? `Swaps and evening plan. Kitchen closes at ${fmtTime(kit.closesAt)}` : 'Swaps, soda plan, evening plan', 'violet')}
      ${link('fuel/sleep', 'bed', 'Sleep and energy', 'Wind-down, afternoon slump, stress', 'sky')}
      ${link('fuel/water', 'sun', 'Water, heat and walks', 'Hot days and where to walk', 'amber')}
      ${calm ? '' : link('fuel/numbers', 'target', 'Your numbers', t.locked ? 'How targets work' : 'Where today\'s target comes from')}
      <button class="item" data-act="modes"><span class="ico gray">${icon('more')}</span><span class="grow"><span class="t fu-block">Not a normal day?</span><span class="s fu-block">${calm ? 'Rough day, sick, traveling' : 'Rough day, ate more, sick, traveling'}</span></span>${icon('right', 'chev')}</button>
    </div></div>
    ${calm ? support(s) : ''}`,
  );
  settle(ctx.root);

  const again = () => ctx.refresh();
  const off = on(ctx.root, 'click', {
    go: (n) => ctx.go(n.dataset.to),
    meal: (n) => ctx.go('fuel/meal/' + n.dataset.id),
    quick: () => quickAdd({ onDone: again }),
    add: (n) => quickLog(itemFrom(n), { qty: Number(n.dataset.q) || 1, slot: n.dataset.slot || null, onDone: again }),
    entry: (n) => {
      const e = dayView(store.state, k).foods.find((x) => x.id === n.dataset.id);
      if (!e) return again();
      const per = N.foodById(store.state, e.ref) || { id: null, name: e.name, s: e.s, ...Object.fromEntries(['kcal', 'p', 'c', 'f', 'fib'].map((key) => [key, (e[key] || 0) / (e.qty || 1)])) };
      amountSheet({ ...per, name: e.name }, { entry: e, onDone: again });
    },
    water: (n) => {
      store.update((st) => N.addWater(st, Number(n.dataset.n), k));
      if (n.dataset.n === '1' && dayView(store.state, k).water === t.water) toast('Water goal reached.');
      again();
    },
    plate: (n) => {
      store.update((st) => {
        const d = dayRec(st, k);
        d.plates = { ...(d.plates || {}), [n.dataset.slot]: !d.plates?.[n.dataset.slot] };
      });
      again();
    },
    kitchen: () => {
      store.update((st) => N.toggleHabit(st, 'kitchen', k));
      toast(dayView(store.state, k).kitchen ? 'Kitchen closed. Good night to snacks.' : 'Open again.');
      again();
    },
    swap: () => snackSheet(again),
    hands: () => handSheet(v),
    plan: (n) => {
      store.update((st) => {
        const d = dayRec(st, k);
        if (n.checked) d.plan = true;
        else delete d.plan;
      });
      again();
    },
    soda: (n) => quickLog(SODA.log[n.dataset.i], { onDone: again }),
    'soda-base': (n) => {
      const base = Number(n.dataset.n);
      store.update((st) => (N.ensureFuel(st).soda = { base, off: base === 0 }));
      toast(base ? 'Good to know. This week you just count.' : 'Nice. Nothing to change there.');
      again();
    },
    modes: () => modeSheet(ctx, k),
    'end-break': () => {
      store.update((st) => N.setBreak(st, null, k));
      again();
    },
    cleared: async () => {
      if (!(await confirmSheet({ title: 'Cleared by your clinician?', text: 'Say yes only if a doctor, nurse or dietitian knows about this plan and agrees with it.', yes: 'Yes, show my targets', no: 'Not yet' }))) return;
      store.update((st) => N.confirmMedical(st));
      again();
    },
    'calm-off': () => calmOff(ctx),
  });

  // the evening moves on by itself
  const tick = () => {
    const x = N.kitchenStatus(store.state);
    if (document.hidden) return;
    if (x.phase !== kit.phase || foodDayChanged(k) || late !== (k !== dayKey())) return again();
    const m = ctx.root.querySelector('.fu-min');
    if (m) m.textContent = x.minsLeft;
  };
  const timer = setInterval(tick, 20000);
  document.addEventListener('visibilitychange', tick);
  return () => {
    off();
    clearInterval(timer);
    document.removeEventListener('visibilitychange', tick);
  };
}
const foodDayChanged = (k) => N.eveningKey(store.state) !== k;

/* ---------------------------------------------------------------- calm mode */

const support = (s) => html`<div class="card mt16"><div class="h3">Support</div><p class="muted sm mt8">${SAFETY.help}</p>
  <div class="row g8 mt12"><a class="btn sm grow fu-hit" href="tel:+18666621235">${icon('phone')} Helpline</a><a class="btn sm grow fu-hit" href="tel:988">${icon('phone')} Call 988</a></div>
  <button class="linkbtn fu-hit mt8" data-act="calm-off">${s.health?.flags?.ed ? 'Update my health answers' : 'Show calorie numbers again'}</button></div>`;

async function calmOff(ctx) {
  if (store.state.health?.flags?.ed) return ctx.go('welcome?edit=health');
  if (!(await confirmSheet({ title: 'Show numbers again?', text: 'Calories, weight checks and targets come back. You can hide them again any time under Your numbers.', yes: 'Show numbers', no: 'Keep them hidden' }))) return;
  store.update((st) => (N.ensureFuel(st).calm = false));
  ctx.refresh();
}
