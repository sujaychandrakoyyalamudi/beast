/* Fuel: the food log page. Search on top, one tap logs, a tap on the name asks for the amount. */
import { html, mount, on, debounce, $ } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { store, dayView } from '../core/store.js';
import { addDays } from '../core/dates.js';
import { openSheet, toast } from '../ui/sheet.js';
import { FOODS, FOOD_CATS, SLOTS } from '../data/nutrition.js';
import * as N from '../logic/nutrition.js';
import { amountSheet, fmt, foodDay, foodRow, itemFrom, pick, quickAdd, quickLog, slotName } from './fuel-ui.js';

export function logPage(ctx) {
  if (N.isCalm(store.state)) return ctx.go('fuel', { replace: true });
  const k = foodDay();
  let slot = SLOTS.some((x) => x.id === ctx.query.slot) ? ctx.query.slot : N.slotAt(store.state);
  let cat = ctx.query.cat || 'you';
  let q = '';

  const top = () => {
    const s = store.state;
    const t = N.targets(s, k);
    const tot = N.dayTotals(s, k);
    const left = t.kcal - tot.kcal;
    ctx.setTop({
      eyebrow: t.kcal ? (left >= 0 ? `${fmt(left)} cal${t.protein > tot.protein ? ` · ${t.protein - tot.protein} g` : ''} left` : `${fmt(tot.kcal)} cal today`) : `${fmt(tot.kcal)} cal logged today`,
      title: 'Log food',
      small: true,
      back: 'fuel',
      actions: html`<button class="btn sm fu-hit" data-act="slot">${slotName(slot)} ${icon('down')}</button>`,
      handlers: { slot: slotSheet },
    });
  };
  const slotSheet = () =>
    openSheet({
      title: 'Which meal?',
      body: html`<div class="list">${SLOTS.map((x) => html`<button class="item" data-act="pick" data-id="${x.id}"><span class="grow t">${x.name}</span>${x.id === slot ? icon('check', 'lime') : ''}</button>`)}</div>`,
      onMount: (root, close) => on(root, 'click', { pick: (n) => ((slot = n.dataset.id), close(), top()) }),
    });

  const group = (title, rows, action = '') => (rows.length ? html`<div class="sec-h fu-head"><span class="eyebrow">${title}</span>${action}</div><div class="list">${rows}</div>` : '');
  const own = (x) => N.foodById(store.state, x.ref) || { id: null, name: x.name, s: x.s, ...Object.fromEntries(['kcal', 'p', 'c', 'f', 'fib'].map((key) => [key, (x[key] || 0) / (x.qty || 1)])) };
  const yesterday = () => dayView(store.state, addDays(k, -1)).foods;

  const results = () => {
    const s = store.state;
    if (q) {
      const hits = N.searchFoods(s, q);
      return html`${hits.length ? html`<div class="list mt12">${hits.map((x) => foodRow(x))}</div>` : html`<div class="empty">Nothing called "${q}" in the list.</div>`}
        <button class="btn block mt12" data-act="quick">${icon('bolt')} Add "${q}" with my own numbers</button>`;
    }
    if (cat === 'you') {
      const favs = N.fuelOf(s).favs.map((id) => N.foodById(s, id)).filter(Boolean);
      const y = yesterday();
      const mine = y.filter((x) => (x.slot || 'snack') === slot);
      const recents = N.recentFoods(s, 24).filter((x) => !favs.includes(x) && !mine.some((m) => m.name === x.name)).slice(0, 12);
      const all = mine.length > 1 ? html`<button class="fu-hit" data-act="again">Log all ${mine.length}</button>` : '';
      if (!favs.length && !recents.length && !y.length) {
        const starter = ['q_egg', 'q_greek_yogurt', 'q_chicken_breast', 'q_rice', 'q_bread', 'q_banana', 'q_coffee_black', 'q_diet_soda', 'hp_palm', 'hp_cupped'].map((id) => N.foodById(s, id)).filter(Boolean);
        return html`<p class="muted sm mt12">Search or pick a group. Foods you log show up here, so tomorrow takes one tap.</p>${group('Common foods', starter.map((x) => foodRow(x)))}`;
      }
      return html`${group(`Yesterday's ${slotName(slot).toLowerCase()}`, mine.map((x) => foodRow(own(x), x.qty || 1)), all)}
        ${group('Favorites', favs.map((x) => foodRow(x)))}
        ${group('Recent', recents.map((x) => foodRow(x)))}`;
    }
    if (cat === 'yesterday') {
      const y = yesterday();
      return y.length ? html`<div class="list mt12">${y.map((x) => foodRow(own(x), x.qty || 1))}</div>` : html`<div class="empty">Nothing logged yesterday.</div>`;
    }
    if (cat === 'mine') return html`<div class="list mt12">${N.fuelOf(s).mine.map((x) => foodRow(x))}</div>`;
    return html`<div class="list mt12">${[...N.localFoods(s), ...FOODS].filter((x) => x.cat === cat).map((x) => foodRow(x))}</div>`;
  };

  const chips = [['you', 'For you', 'starfill'], ['yesterday', 'Yesterday', 'repeat'], ...(N.fuelOf(store.state).mine.length ? [['mine', 'My foods', 'edit']] : []), ...FOOD_CATS.map((c) => [c.id, c.name, c.icon])];
  mount(
    ctx.root,
    html`<div class="fu-search">
        <div class="fu-field">${icon('search')}<input class="input" id="fu-q" type="search" placeholder="Search foods" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="Search foods"><button class="iconbtn clear" data-act="clear" aria-label="Clear" hidden>${icon('x')}</button></div>
        <div class="chips scroll fu-chips mt8" id="fu-cats">${chips.map(([id, name, ic]) => html`<button class="chip ${id === cat ? 'on' : ''}" data-act="cat" data-id="${id}">${icon(ic)}${name}</button>`)}</div>
      </div>
      <div id="fu-list"></div>
      <button class="btn line block mt16" data-act="quick0">${icon('bolt')} Quick add calories and protein</button>`,
  );
  const input = $('#fu-q', ctx.root);
  const list = $('#fu-list', ctx.root);
  const draw = () => {
    mount(list, results());
    $('[data-act="clear"]', ctx.root).hidden = !q;
    $('#fu-cats', ctx.root).hidden = !!q;
  };
  const done = () => {
    top();
    if (!q && (cat === 'you' || cat === 'mine')) draw();
  };
  top();
  draw();
  $('#fu-cats .on', ctx.root)?.scrollIntoView({ inline: 'center', block: 'nearest' });

  const search = debounce(() => {
    q = input.value.trim();
    draw();
  }, 90);
  input.addEventListener('input', search);
  input.addEventListener('keydown', (e) => e.key === 'Enter' && input.blur());

  return on(ctx.root, 'click', {
    clear: () => {
      input.value = '';
      q = '';
      draw();
      input.focus();
    },
    cat: (n) => {
      cat = n.dataset.id;
      pick(n);
      draw();
    },
    add: (n) => {
      quickLog(itemFrom(n) || own(yesterday().find((x) => x.name === n.dataset.name) || {}), { qty: Number(n.dataset.q) || 1, slot, onDone: done });
      n.classList.add('fu-ok');
      n.innerHTML = String(icon('check'));
      setTimeout(() => {
        n.classList.remove('fu-ok');
        n.innerHTML = String(icon('plus'));
      }, 900);
    },
    amount: (n) => amountSheet(itemFrom(n) || own(yesterday().find((x) => x.name === n.dataset.name) || {}), { qty: Number(n.dataset.q) || 1, slot, onDone: done }),
    again: () => {
      const mine = yesterday().filter((x) => (x.slot || 'snack') === slot);
      store.update((s) => mine.forEach((x) => N.logFood(s, own(x), { qty: x.qty || 1, slot }, k)));
      toast(`Logged ${mine.length} foods.`);
      done();
    },
    quick: () => quickAdd({ name: q, slot, onDone: done }),
    quick0: () => quickAdd({ slot, onDone: done }),
  });
}
