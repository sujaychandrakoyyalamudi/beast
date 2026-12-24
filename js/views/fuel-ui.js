/* Shared pieces of the Fuel views: number formats, rings, food rows and the amount sheets. */
import { html, on, clamp, round, $ } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import { weightLb } from '../core/units.js';
import { hmToMin, minToHm, fmtTime } from '../core/dates.js';
import { openSheet, toast } from '../ui/sheet.js';
import { SLOTS, SODA, SLEEP } from '../data/nutrition.js';
import * as N from '../logic/nutrition.js';

/* ---------------------------------------------------------------- formats */

export const fmt = (n) => Math.round(n || 0).toLocaleString('en-US');
const PART = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
/** 1.5 -> "1½" */
export function qtyText(q) {
  const whole = Math.floor(q);
  const part = PART[round(q - whole, 2)];
  return part ? `${whole || ''}${part}` : String(round(q, 2));
}
export const usd = (n) => `$${n.toFixed(2)}`;
export const imperial = () => store.state.profile.units === 'imperial';
export const kgText = (kg, dp = 1) => (weightLb() ? `${round(kg * 2.20462, dp)} lb` : `${round(kg, dp)} kg`);
/** Glasses as "48 oz" or "1.5 L" (just the number without the unit when bare). */
export function volume(glasses, bare = false) {
  const ml = glasses * (store.state.settings.glassMl || 250);
  const n = imperial() ? Math.round(ml / 29.5735) : round(ml / 1000, 1);
  return bare ? String(n) : `${n} ${imperial() ? 'oz' : 'L'}`;
}
/** Clock time a number of minutes away from kitchen close or bedtime, as "21:30". */
export function clockFrom(from, at = 0) {
  const base = from === 'bed' ? store.state.profile.bed || '22:30' : N.kitchenStatus(store.state).closesAt;
  return minToHm(hmToMin(base) + at);
}
export const timeFrom = (from, at) => fmtTime(clockFrom(from, at));
export const say = (text, extra = {}) => N.fill(text, { ...N.tokens(store.state), ...extra });
export const slotName = (id) => (SLOTS.find((x) => x.id === id) || SLOTS[0]).short;
/** The day food is logged to: late at night it is still the evening before. */
export const foodDay = () => N.eveningKey(store.state);

/* ---------------------------------------------------------------- rings */

const shown = { a: 0, b: 0 }; // what was drawn last, so a new value moves from there
/** Two rings in one: a = energy (outside), b = protein (inside), both 0..1. Call settle(root) after mounting. */
export function rings(a, b, mid, size = 146) {
  const ringOf = (r, key, pct, cls) => {
    const c = 2 * Math.PI * r;
    const from = clamp(shown[key], 0, 1);
    const to = clamp(pct || 0, 0, 1);
    shown[key] = to;
    return html`<circle class="trk" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="10" />
      <circle class="val ${cls}" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="10" style="${from || to ? '' : 'opacity:0'}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - from)).toFixed(1)}" data-off="${(c * (1 - to)).toFixed(1)}" />`;
  };
  return html`<div class="ring fu-rings" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">${ringOf(size / 2 - 6, 'a', a)}${ringOf(size / 2 - 20, 'b', b, 'fu-b')}</svg>
    <div class="mid">${mid}</div>
  </div>`;
}
/** Let rings and bars glide to their new values. */
export function settle(root) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      for (const n of root.querySelectorAll('[data-off]')) n.style.strokeDashoffset = n.dataset.off;
    }),
  );
}
export const pct = (have, goal) => `${Math.round(100 * clamp(goal ? have / goal : 0, 0, 1))}%`;

/* ---------------------------------------------------------------- rows */

/** " · 25 g protein", or nothing when there is none. */
export const prot = (g, sep = ' · ') => (Math.round(g || 0) ? `${sep}${Math.round(g)} g protein` : '');
/** "300 cal · 25 g protein" */
export const line = (x, q = 1) => `${fmt(x.kcal * q)} cal${prot(x.p * q)}`;

/** A meal idea: tap for the recipe, + to log it. */
export function mealRow(m, calm = false) {
  const meta = calm ? `${m.min} min · ${usd(m.usd)}` : `${line(m)} · ${m.min} min`;
  return html`<div class="item fu-row">
    <button class="fu-main" data-act="meal" data-id="${m.id}"><span class="grow"><span class="t">${m.name}</span><span class="s">${meta}</span></span></button>
    ${calm ? icon('right', 'chev') : html`<button class="iconbtn fu-plus" data-act="add" data-id="${m.id}" aria-label="Log ${m.name}">${icon('plus')}</button>`}
  </div>`;
}
/** A food: tap for the amount, + to log one. */
export const foodRow = (x, qty = 1) => html`<div class="item fu-row">
  <button class="fu-main" data-act="amount" data-id="${x.id || ''}" data-name="${x.name}" data-q="${qty}"><span class="grow"><span class="t">${x.name}</span><span class="s">${qty !== 1 ? `${qtyText(qty)} × ` : ''}${x.s || '1 serving'}${prot(x.p * qty)}</span></span><span class="v num">${fmt(x.kcal * qty)}</span></button>
  <button class="iconbtn fu-plus" data-act="add" data-id="${x.id || ''}" data-name="${x.name}" data-q="${qty}" aria-label="Log ${x.name}">${icon('plus')}</button>
</div>`;
export const note = (text, name = 'info') => html`<div class="note">${icon(name)}<span>${text}</span></div>`;
export const link = (to, name, title, sub, color = '') => html`<button class="item" data-act="go" data-to="${to}"><span class="ico ${color}">${icon(name)}</span><span class="grow"><span class="t fu-block">${title}</span><span class="s fu-block">${sub}</span></span>${icon('right', 'chev')}</button>`;
export const slotChips = (sel) => html`<div class="seg fu-seg fu-slots">${SLOTS.map((x) => html`<button class="${x.id === sel ? 'on' : ''}" data-act="slot" data-slot="${x.id}">${x.short}</button>`)}</div>`;
/** Move the "on" class inside a chip row or segment to the tapped button. */
export function pick(target) {
  for (const n of target.parentElement.children) n.classList.toggle('on', n === target);
}

/* ---------------------------------------------------------------- logging */

/** An item from a tapped row: a known id, or one of the user's recents by name. */
export function itemFrom(target) {
  const { id, name } = target.dataset;
  const s = store.state;
  return (id && N.foodById(s, id)) || N.recentFoods(s, 40).find((x) => x.name === name) || null;
}

/** What to say after logging. */
function logged(item) {
  const s = store.state;
  const t = N.targets(s, foodDay());
  if (item.soda) {
    const c = N.sodaStatus(s, foodDay());
    if (c.over) return SODA.over;
    if (c.limit != null) return `Logged. ${c.used} of ${c.limit} regular sodas this week.`;
  }
  if (N.isLateCaffeine(s, item)) return say(SLEEP.late);
  if (!t.kcal) return 'Logged.';
  const left = t.kcal - N.dayTotals(s, foodDay()).kcal;
  return left >= 0 ? `Logged. ${fmt(left)} cal left.` : 'Logged. Next meal is normal.';
}

/** Log an item at once. After the kitchen has closed the amount sheet asks when it was eaten. */
export function quickLog(item, { qty = 1, slot = null, onDone = () => {} } = {}) {
  if (!item) return;
  if (N.kitchenStatus(store.state).closed && item.kcal * qty > 20) return amountSheet(item, { qty, slot, onDone });
  store.update((s) => N.logFood(s, item, { qty, slot }, foodDay()));
  toast(logged(item));
  onDone();
}

const STEPS = [0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 8, 10];
const nudge = (q, dir) => (dir > 0 ? STEPS.find((x) => x > q + 0.01) || q : [...STEPS].reverse().find((x) => x < q - 0.01) || q);

/** Choose an amount and a meal. With entry = an existing log entry it edits (or deletes) that one. */
export function amountSheet(item, { qty = 1, slot = null, entry = null, onDone = () => {} } = {}) {
  const s = store.state;
  const day = foodDay();
  let q = entry ? entry.qty || 1 : qty;
  let sl = entry ? entry.slot : slot || N.slotAt(s);
  let late = false;
  const id = item.id || null;
  const ask = !entry && N.kitchenStatus(s).closed && item.kcal > 20;
  const isFav = () => N.fuelOf(store.state).favs.includes(id);
  openSheet({
    title: item.name,
    body: html`<div class="row between"><span class="muted sm">${item.s ? `1 = ${item.s}` : 'Servings'}</span>${id ? html`<button class="iconbtn clear fu-star ${isFav() ? 'on' : ''}" data-act="fav" aria-label="Favorite">${icon(isFav() ? 'starfill' : 'star')}</button>` : ''}</div>
      <div class="stepper mt4"><button data-act="less" aria-label="Less">${icon('minus')}</button><div class="v" id="fu-qty"></div><button data-act="more" aria-label="More">${icon('plus')}</button></div>
      <p class="center mt8 b" id="fu-sum"></p>
      <p class="center dim sm" id="fu-mac"></p>
      <div class="mt16">${slotChips(sl)}</div>
      ${ask ? html`<div class="label fu-head">When did you have it?</div><div class="seg fu-seg"><button class="on" data-act="when" data-late="">Earlier today</button><button data-act="when" data-late="1">Just now</button></div>` : ''}
      ${!entry && N.isLateCaffeine(s, item) ? html`<div class="mt16">${note(say(SLEEP.late), 'moon')}</div>` : ''}
      <button class="btn pri block mt20" data-act="ok">${entry ? 'Save' : 'Log it'}</button>
      ${entry ? html`<button class="btn ghost block danger mt4" data-act="del">${icon('trash')} Delete</button>` : ''}`,
    onMount(root, close) {
      const draw = () => {
        $('#fu-qty', root).textContent = qtyText(q);
        $('#fu-sum', root).textContent = line(item, q);
        $('#fu-mac', root).textContent = `Carbs ${Math.round((item.c || 0) * q)} g · Fat ${Math.round((item.f || 0) * q)} g · Fiber ${Math.round((item.fib || 0) * q)} g`;
      };
      draw();
      on(root, 'click', {
        less: () => ((q = nudge(q, -1)), draw()),
        more: () => ((q = nudge(q, 1)), draw()),
        slot: (n) => ((sl = n.dataset.slot), pick(n)),
        when: (n) => ((late = !!n.dataset.late), pick(n)),
        fav: (n) => {
          toggleFav(id);
          n.classList.toggle('on', isFav());
          n.innerHTML = String(icon(isFav() ? 'starfill' : 'star'));
        },
        ok: () => {
          if (entry) store.update((st) => N.editFood(st, entry.id, { qty: q, slot: sl }, day));
          else {
            store.update((st) => N.logFood(st, item, { qty: q, slot: sl, late }, day));
            toast(logged(item));
          }
          close();
          onDone();
        },
        del: () => {
          store.update((st) => N.removeFood(st, entry.id, day));
          toast('Deleted.');
          close();
          onDone();
        },
      });
    },
  });
}

export function toggleFav(id) {
  store.update((s) => {
    const f = N.ensureFuel(s);
    f.favs = f.favs.includes(id) ? f.favs.filter((x) => x !== id) : [id, ...f.favs].slice(0, 60);
  });
}

/** Calories and protein only. A name is optional; with one, the food can be found again by search. */
export function quickAdd({ name = '', slot = null, onDone = () => {} } = {}) {
  let kcal = 300;
  let p = 20;
  let sl = slot || N.slotAt(store.state);
  const chips = (act, list, unit) => html`<div class="chips scroll fu-chips mt8 fu-insheet">${list.map((n) => html`<button class="chip" data-act="${act}" data-n="${n}">${n}${unit}</button>`)}</div>`;
  const step = (act, label) => html`<div class="row between mt16"><span class="b">${label}</span><div class="stepper fu-step"><button data-act="${act}" data-d="-1" aria-label="Less">${icon('minus')}</button><div class="v" id="fu-${act}"></div><button data-act="${act}" data-d="1" aria-label="More">${icon('plus')}</button></div></div>`;
  openSheet({
    title: 'Quick add',
    body: html`<input class="input" id="fu-name" maxlength="40" placeholder="Name (optional)" value="${name}" autocomplete="off" autocapitalize="sentences" enterkeyhint="done">
      ${step('kc', 'Calories')}${chips('kset', [100, 200, 300, 400, 500, 600, 800, 1000], '')}
      ${step('pr', 'Protein (g)')}${chips('pset', [0, 10, 20, 30, 40, 50, 60], ' g')}
      <div class="mt16">${slotChips(sl)}</div>
      <button class="btn pri block mt20" data-act="ok">Log it</button>`,
    onMount(root, close) {
      const input = $('#fu-name', root);
      input.addEventListener('keydown', (e) => e.key === 'Enter' && input.blur());
      const draw = () => {
        $('#fu-kc', root).textContent = fmt(kcal);
        $('#fu-pr', root).textContent = p;
      };
      draw();
      on(root, 'click', {
        kc: (n) => ((kcal = clamp(kcal + 10 * n.dataset.d, 0, 4000)), draw()),
        pr: (n) => ((p = clamp(p + Number(n.dataset.d), 0, 300)), draw()),
        kset: (n) => ((kcal = Number(n.dataset.n)), draw()),
        pset: (n) => ((p = Number(n.dataset.n)), draw()),
        slot: (n) => ((sl = n.dataset.slot), pick(n)),
        ok: () => {
          const own = input.value.trim();
          store.update((s) => {
            const f = N.ensureFuel(s);
            const item = { id: null, name: own || 'Quick add', s: '1 serving', kcal, p, c: 0, f: 0, fib: 0 };
            if (own) {
              const old = f.mine.find((x) => x.name.toLowerCase() === own.toLowerCase());
              item.id = old ? old.id : 'my_' + Date.now().toString(36);
              f.mine = [item, ...f.mine.filter((x) => x !== old)].slice(0, 80);
            }
            N.logFood(s, item, { slot: sl, remember: !!own }, foodDay());
          });
          toast(logged({}));
          close();
          onDone();
        },
      });
    },
  });
}
