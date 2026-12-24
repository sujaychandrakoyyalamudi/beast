/* Fuel: the weekly check-in. One page, about a minute: look back, accept or decline one change, pick a focus. */
import { html, mount, on, $ } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import { DOW, fmtDay, weekday } from '../core/dates.js';
import { openSheet } from '../ui/sheet.js';
import { HABITS, HABITS_CALM, IF_THEN, MODES, REVIEW } from '../data/nutrition.js';
import * as N from '../logic/nutrition.js';
import { fmt, note, pick, say } from './fuel-ui.js';

const RATES = [[1, 'Rough'], [2, 'Meh'], [3, 'Okay'], [4, 'Good'], [5, 'Great']];
const WORKED = ['Planned my snack', 'Cooked ahead', 'Walked after meals', 'Trained on schedule', 'Weighed in', 'Drank my water', 'Slept on time'];

export function reviewPage(ctx) {
  const s = store.state;
  const r = N.review(s);
  ctx.setTop({ title: r ? r.title : 'Weekly check-in', small: true, back: 'fuel' });
  if (!r) {
    const last = N.fuelOf(s).reviews.slice(-1)[0];
    mount(ctx.root, html`<div class="empty"><div class="h3">Nothing to check right now</div><p class="mt8 sm">The check-in opens every seventh day in the evening.</p></div>${last ? html`<div class="card"><div class="eyebrow">Last time, ${fmtDay(last.d)}</div><p class="mt8">${last.focus ? N.fill(REVIEW.after, { focus: habitName(last.focus), if: last.if, then: last.then }) : `Good days: ${last.good} of 7.`}</p></div>` : ''}`);
    return undefined;
  }
  const calm = N.isCalm(s);
  const active = N.habitsToday(s).map((h) => h.id);
  const list = HABITS.filter((h) => active.includes(h.id));
  // suggest the habit that is new next week, else the first one that is not done yet
  const a = { rate: null, worked: [], blocked: null, focus: r.next.fresh || list[0]?.id || 'walk', accept: true, choice: null, reset: false };
  const plan = (id) => {
    const h = { ...HABITS.find((x) => x.id === id), ...(calm ? HABITS_CALM[id] || {} : {}) };
    return { if: say(h.if), then: say(h.then) };
  };
  Object.assign(a, plan(a.focus));
  const others = () => {
    const seen = new Set();
    return [plan(a.focus), ...(calm ? [] : IF_THEN.map((x) => ({ if: say(x.if), then: say(x.then) })))].filter((x) => !seen.has(x.if + x.then) && seen.add(x.if + x.then));
  };
  const c = r.change;
  const focusList = r.next.fresh && !active.includes(r.next.fresh) ? [...list, HABITS.find((h) => h.id === r.next.fresh)] : list;

  mount(
    ctx.root,
    html`<div class="card hero">
        <div class="row between"><div class="h3">${fmtDay(r.stats.from, { dow: false })} to ${fmtDay(r.stats.to, { dow: false })}</div><span class="tag lime">${r.stats.good} good days</span></div>
        <div class="fu-week mt16">${r.stats.days.map((x) => html`<div class="${x.good ? 'on' : ''}"><i>${x.good ? icon('check') : ''}</i><span>${DOW[weekday(x.d)].slice(0, 1)}</span></div>`)}</div>
        <ul class="fu-lines mt16">${r.lines.filter((x) => !x.startsWith('Good days')).map((x) => {
          const i = x.indexOf(': ');
          return html`<li><span>${x.slice(0, i)}</span><b>${x.slice(i + 2)}</b></li>`;
        })}</ul>
      </div>
      ${c && c.needWaist ? html`<div class="card mt12"><div class="row"><span class="ico sky">${icon('ruler')}</span><div class="grow"><div class="h3">Measure your waist?</div><div class="muted sm">${REVIEW.waist}</div></div></div><p class="sm muted mt12">${REVIEW.tape}</p><button class="btn sm block mt12 fu-hit" data-act="measure">Measure now</button></div>` : ''}
      ${c ? html`<div class="card ${c.kcalTo === c.kcalFrom ? '' : 'sky fu-card'} mt12"><div class="eyebrow">Two-week weight check</div><p class="mt8">${c.say}</p>
        ${c.judged && (c.kcalTo !== c.kcalFrom || c.steps || c.breakDays) ? html`<div class="row between mt12">${c.kcalTo !== c.kcalFrom && !c.breakDays ? html`<div class="num fu-stat">${fmt(c.kcalFrom)} → <span class="lime">${fmt(c.kcalTo)}</span></div>` : html`<div class="num fu-stat lime">${c.breakDays ? '14 days at maintenance' : `+${fmt(c.steps)} steps`}</div>`}</div>
          <div class="seg fu-seg mt12"><button class="on" data-act="accept" data-v="1">Use the new plan</button><button data-act="accept" data-v="">Keep the old one</button></div>` : ''}</div>` : ''}
      ${r.choices ? html`<div class="card hero mt12"><div class="h3">You are there. What next?</div><div class="col g8 mt12">${r.choices.map((x) => html`<button class="fu-choice" data-act="choice" data-id="${x.id}"><b>${x.name}</b><span>${x.say}</span></button>`)}</div></div>` : ''}
      <div class="sec"><div class="h3">${REVIEW.rate}</div><div class="fu-rates mt12">${RATES.map(([n, name]) => html`<button data-act="rate" data-n="${n}"><b>${n}</b><span>${name}</span></button>`)}</div></div>
      <div class="sec"><div class="h3">${REVIEW.worked}</div><div class="chips fu-chips mt12">${WORKED.filter((x) => !calm || !/Weighed/.test(x)).map((x) => html`<button class="chip" data-act="worked">${x}</button>`)}</div></div>
      <div class="sec"><div class="h3">${REVIEW.blocked}</div><div class="chips fu-chips mt12">${REVIEW.blockers.map((x) => html`<button class="chip" data-act="blocked" data-id="${x.id}">${x.name}</button>`)}</div><div id="fu-tip"></div></div>
      ${r.reset ? html`<div class="card amber fu-card mt20"><div class="row"><span class="ico amber">${icon('refresh')}</span><div class="grow"><div class="h3">Take a reset week?</div><div class="muted sm">${calm ? 'Only two things count for seven days: check in and walk.' : MODES.reset.say}</div></div></div><button class="btn block mt12" data-act="reset" aria-pressed="false">Yes, reset this week</button></div>` : ''}
      <div class="sec"><div class="h3">${REVIEW.focus}</div>${r.next.repeated ? '' : html`<p class="muted sm mt4">${r.next.say}</p>`}<div class="chips fu-chips mt12">${focusList.map((h) => html`<button class="chip ${h.id === a.focus ? 'on' : ''}" data-act="focus" data-id="${h.id}">${icon(h.icon)}${habitName(h.id)}</button>`)}</div>
        <div class="card mt12"><div class="muted sm">${REVIEW.plan}</div><p id="fu-plan" class="mt8"></p><button class="linkbtn fu-hit mt4" data-act="other">Pick another plan</button></div></div>
      <button class="btn pri lg block mt24" data-act="save">Start the new week</button>`,
  );
  const drawPlan = () => mount($('#fu-plan', ctx.root), html`If <b>${a.if}</b>, then <b>${a.then}</b>.`);
  drawPlan();

  return on(ctx.root, 'click', {
    measure: () => ctx.go('progress?measure=1'),
    accept: (n) => ((a.accept = !!n.dataset.v), pick(n)),
    choice: (n) => ((a.choice = n.dataset.id), pick(n)),
    rate: (n) => ((a.rate = Number(n.dataset.n)), pick(n)),
    worked: (n) => {
      n.classList.toggle('on');
      a.worked = [...n.parentElement.querySelectorAll('.on')].map((x) => x.textContent);
    },
    blocked: (n) => {
      a.blocked = n.dataset.id;
      pick(n);
      mount($('#fu-tip', ctx.root), html`<div class="mt12">${note(REVIEW.blockers.find((x) => x.id === a.blocked).tip, 'spark')}</div>`);
    },
    reset: (n) => {
      a.reset = !a.reset;
      n.classList.toggle('pri', a.reset);
      n.textContent = a.reset ? 'Reset week it is' : 'Yes, reset this week';
      n.setAttribute('aria-pressed', String(a.reset));
    },
    focus: (n) => {
      a.focus = n.dataset.id;
      Object.assign(a, plan(a.focus));
      pick(n);
      drawPlan();
    },
    other: () =>
      openSheet({
        title: 'Your if-then plan',
        body: html`<div class="list">${others().map((x, i) => html`<button class="item" data-act="pick" data-i="${i}" data-if="${x.if}" data-then="${x.then}"><span class="grow"><span class="s fu-block">If ${x.if}</span><span class="t fu-block mt4">then ${x.then}</span></span></button>`)}</div>`,
        onMount: (root, close) =>
          on(root, 'click', {
            pick: (n) => {
              a.if = n.dataset.if;
              a.then = n.dataset.then;
              drawPlan();
              close();
            },
          }),
      }),
    save: () => {
      store.update((st) => N.applyReview(st, { ...a, worked: a.worked.join(', ') }));
      const tip = a.blocked && a.blocked !== 'nothing' ? REVIEW.blockers.find((x) => x.id === a.blocked).tip : '';
      ctx.setTop({ title: 'Week set', small: true, back: 'fuel' });
      mount(
        ctx.root,
        html`<div class="fu-end center"><div class="fu-badge pop">${icon('check')}</div><div class="h1 mt8">${a.reset ? 'A lighter week' : 'New week, set.'}</div></div>
          <div class="card hero mt20"><div class="eyebrow">Your focus</div><div class="h2 mt8">${habitName(a.focus)}</div><p class="muted mt8">If ${a.if}, then ${a.then}.</p></div>
          ${tip ? html`<div class="mt12">${note(tip, 'spark')}</div>` : ''}<button class="btn pri block mt20" data-act="done">Done</button>`,
      );
      ctx.root.parentElement.scrollTop = 0;
    },
    done: () => ctx.back('fuel'),
  });
}

const habitName = (id) => (N.isCalm(store.state) && HABITS_CALM[id]?.name) || HABITS.find((h) => h.id === id)?.name || '';
