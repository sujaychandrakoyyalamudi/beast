/* Fuel guides about food: meal ideas, recipes, groceries and eating out. */
import { html, mount, on, plural } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import { openSheet, toast } from '../ui/sheet.js';
import { LOW_MONEY, MEALS, MEAL_TAGS, OUT, SALTY_NOTE, SALT_BP, SAVINGS, SHOP, SHOP_NOTE, STAPLES, WEEK } from '../data/nutrition.js';
import * as N from '../logic/nutrition.js';
import { amountSheet, fmt, line, mealRow, note, pick, slotName, toggleFav, usd } from './fuel-ui.js';

/** Calories or protein of one sample day, summed from its recipes (to the nearest 5 for calories). */
const dayTotal = (d, k) => {
  const sum = d.eat.reduce((a, [, id, n = 1]) => a + (N.foodById(null, id)?.[k] || 0) * n, 0);
  return k === 'kcal' ? Math.round(sum / 5) * 5 : Math.round(sum);
};

/* ---------------------------------------------------------------- meal ideas */

const FILTERS = [
  ['all', 'All'],
  ['breakfast', 'Breakfast'],
  ['lunch', 'Lunch'],
  ['dinner', 'Dinner'],
  ['snack', 'Snacks'],
  ['favs', 'Favorites'],
  ['quick', 'Quick'],
  ['budget', 'Budget'],
  ['batch', 'Batch cook'],
  ['no_cook', 'No cooking'],
  ['tex_mex', 'Tex-Mex'],
  ['packable', 'Packable'],
  ['vegetarian', 'Vegetarian'],
  ['sweet_tooth', 'Sweet tooth'],
  ['high_fiber', 'High fiber'],
];
const inFilter = (m, f, favs) => f === 'all' || m.slot === f || (f === 'favs' ? favs.includes(m.id) : m.tags.includes(f));

export function mealsPage(ctx) {
  const calm = N.isCalm(store.state);
  let f = FILTERS.some((x) => x[0] === ctx.query.slot) ? ctx.query.slot : 'all';
  ctx.setTop({ title: 'Meal ideas', small: true, back: 'fuel' });
  mount(
    ctx.root,
    html`<div class="chips scroll fu-chips">${FILTERS.map(([id, name]) => html`<button class="chip ${id === f ? 'on' : ''}" data-act="filter" data-id="${id}">${name}</button>`)}</div><div id="fu-meals"></div>`,
  );
  const box = ctx.root.querySelector('#fu-meals');
  const draw = () => {
    const favs = N.fuelOf(store.state).favs;
    const list = MEALS.filter((m) => inFilter(m, f, favs));
    const cheap = [...list].sort((a, b) => a.usd - b.usd)[0];
    mount(
      box,
      list.length
        ? html`<p class="muted sm mt12 fu-pad">${plural(list.length, 'meal')}${cheap ? `, from ${usd(cheap.usd)} a serving` : ''}</p>
            ${['breakfast', 'lunch', 'dinner', 'snack'].map((slot) => {
              const some = list.filter((m) => m.slot === slot);
              const head = some.length < list.length ? html`<div class="sec-h fu-head"><span class="eyebrow">${slot === 'snack' ? 'Snacks and desserts' : slotName(slot)}</span></div>` : '';
              return some.length ? html`${head}<div class="list ${head ? '' : 'mt12'}">${some.map((m) => mealRow(m, calm))}</div>` : '';
            })}`
        : html`<div class="empty">Tap the star on a recipe to keep it here.</div>`,
    );
  };
  draw();
  ctx.root.querySelector('.chip.on').scrollIntoView({ inline: 'center', block: 'nearest' });
  return on(ctx.root, 'click', {
    filter: (n) => {
      f = n.dataset.id;
      pick(n);
      draw();
    },
    meal: (n) => ctx.go('fuel/meal/' + n.dataset.id),
    add: (n) => amountSheet(N.foodById(store.state, n.dataset.id), { slot: slotFor(N.mealById(n.dataset.id)) }),
  });
}

/** Breakfast recipes go to breakfast and so on; snacks follow the clock. */
const slotFor = (m) => (m.slot === 'snack' ? (N.slotAt(store.state) === 'evening' ? 'evening' : 'snack') : m.slot);

export function mealPage(ctx, id) {
  const m = N.mealById(id);
  if (!m) return ctx.go('fuel/meals', { replace: true });
  const s = store.state;
  const calm = N.isCalm(s);
  const f = N.fuelOf(s);
  const fav = f.favs.includes(id);
  const evening = m.tags.includes('late_night');
  const stat = (v, name) => html`<div class="center"><div class="num fu-stat">${v}</div><div class="xs muted">${name}</div></div>`;
  ctx.setTop({
    title: m.name,
    small: true,
    back: 'fuel/meals',
    actions: html`<button class="iconbtn clear fu-star ${fav ? 'on' : ''}" data-act="fav" aria-label="Favorite">${icon(fav ? 'starfill' : 'star')}</button>`,
    handlers: {
      fav: () => {
        toggleFav(id);
        ctx.refresh();
      },
    },
  });
  mount(
    ctx.root,
    html`<div class="card hero">
        <p>${calm && /calor/.test(m.why) ? 'Quick, cheap and filling.' : m.why}</p>
        ${calm ? '' : html`<div class="fu-stats mt16">${stat(fmt(m.kcal), 'calories')}${stat(`${m.p} g`, 'protein')}${stat(`${m.c} g`, 'carbs')}${stat(`${m.f} g`, 'fat')}${stat(`${m.fib} g`, 'fiber')}</div>`}
        <div class="chips mt16"><span class="tag lime">${m.min} min</span><span class="tag">${usd(m.usd)} a serving</span><span class="tag">Makes ${m.serves}</span>${m.tags.slice(0, 4).map((t) => html`<span class="tag">${MEAL_TAGS[t]}</span>`)}</div>
      </div>
      ${calm ? '' : html`<button class="btn pri block mt12" data-act="log">${icon('plus')} Log a serving</button>`}
      ${evening && !calm ? html`<button class="btn line block mt8" data-act="tonight">${icon('moon')} ${f.snack === id ? "It is tonight's snack" : "Make it tonight's snack"}</button>` : ''}
      <div class="sec"><div class="sec-h"><div class="h2">Ingredients</div><span class="muted sm">${m.serves > 1 ? `for ${m.serves} servings` : 'for 1'}</span></div><div class="card"><ul class="bul fu-last">${m.ing.map((x) => html`<li>${x}</li>`)}</ul></div></div>
      <div class="sec"><div class="sec-h"><div class="h2">Steps</div></div><div class="card"><ol class="steps fu-last">${m.steps.map((x) => html`<li>${calm ? x.replace(/ ?\([^)]*calor[^)]*\)/, '') : x}</li>`)}</ol></div></div>
      ${m.keep ? html`<div class="mt12">${note(m.keep, 'clock')}</div>` : ''}
      ${m.tags.includes('salty') ? html`<div class="mt12">${note(`${calm ? 'Over 1,000 mg of sodium.' : SALTY_NOTE} ${SALT_BP}`)}</div>` : ''}`,
  );
  return on(ctx.root, 'click', {
    log: () => amountSheet(N.foodById(s, id), { slot: slotFor(m) }),
    tonight: () => {
      store.update((st) => (N.ensureFuel(st).snack = id));
      toast('Planned for tonight.');
      ctx.refresh();
    },
  });
}

/* ---------------------------------------------------------------- groceries */

/** Text with its phone numbers as call links. */
const withCalls = (text) => String(text ?? '').split(/(\b\d{3}-\d{3}-\d{4}\b)/).map((x, i) => (i % 2 ? html`<a class="fu-tel fu-hit" href="tel:+1${x.replace(/-/g, '')}">${x}</a>` : x));

export function shopPage(ctx) {
  const near = store.state.local?.stores || [];
  const calm = N.isCalm(store.state);
  const TABS = [['list', 'List'], ['prices', 'Prices'], ['week', 'Week'], ['save', 'Save'], ...(near.length ? [['near', 'Near you']] : [])];
  let tab = TABS.some((x) => x[0] === ctx.query.tab) ? ctx.query.tab : 'list';
  const total = (f) => SHOP.filter(f).flatMap((g) => g.items).reduce((a, x) => a + x.usd, 0);
  ctx.setTop({ title: 'Grocery guide', small: true, back: 'fuel' });
  mount(ctx.root, html`<div class="seg fu-seg">${TABS.map(([id, name]) => html`<button class="${id === tab ? 'on' : ''}" data-act="tab" data-id="${id}">${name}</button>`)}</div><div id="fu-shop"></div>`);
  const box = ctx.root.querySelector('#fu-shop');

  const lists = {
    list() {
      const got = N.fuelOf(store.state).shop;
      const all = SHOP.flatMap((g) => g.items.map((x, i) => [`${g.id}-${i}`, x]));
      const left = all.filter(([key]) => !got[key]);
      const cost = left.reduce((a, [, x]) => a + x.usd, 0);
      return html`<div class="card hero mt12"><div class="row between"><div><div class="h3">One week for one person</div><p class="muted sm mt4">${N.fill(SHOP_NOTE, { week: Math.round(total((g) => g.id !== 'pantry')), pantry: Math.round(total((g) => g.id === 'pantry')) })}</p></div></div>
          <div class="row between mt12"><span class="sm"><b>${all.length - left.length}</b> of ${all.length} in the cart</span><span class="sm muted">${left.length ? `about $${Math.round(cost)} to go` : 'All done'}</span></div>
          <div class="bar mt8"><i style="width:${Math.round((100 * (all.length - left.length)) / all.length)}%"></i></div></div>
        ${SHOP.map((g) => html`<div class="sec-h fu-head"><span class="eyebrow">${g.name}</span></div><div class="list">${g.items.map((x, i) => {
          const key = `${g.id}-${i}`;
          return html`<button class="item fu-check ${got[key] ? 'on' : ''}" data-act="tick" data-id="${key}" aria-pressed="${got[key] ? 'true' : 'false'}"><i>${icon('check')}</i><span class="grow"><span class="t">${x.n}</span></span><span class="muted sm nowrap">${x.buy !== '1' ? `${x.buy} · ` : ''}${x.e ? '~' : ''}${usd(x.usd)}</span></button>`;
        })}</div>`)}
        <p class="dim xs mt12 fu-pad">~ means an estimate. The rest are store-brand prices seen online in December 2026.</p>
        ${left.length < all.length ? html`<button class="btn line block mt12" data-act="reset">${icon('refresh')} Start a new list</button>` : ''}`;
    },
    prices: () => html`<p class="muted sm mt12 fu-pad">Cheap staples that carry the plan, with what they usually cost.</p>
      ${STAPLES.map((g) => html`<div class="sec-h fu-head"><span class="eyebrow">${g.name}</span></div><div class="list">${g.items.map((x) => html`<div class="item"><span class="grow"><span class="t fu-block">${x.n}</span><span class="s fu-block">${calm && x.x ? '' : x.why}</span>${x.pd && !calm ? html`<span class="tag lime mt4">${x.pd} g protein per $1</span>` : ''}</span><span class="v">${x.e ? '~' : ''}${usd(x.usd)}</span></div>`)}</div>`)}`,
    week: () => html`<div class="card mt12"><div class="h3">Cook three times, eat all week</div><ol class="steps fu-last mt12">${WEEK.cook.map((x) => html`<li><b>${x.when}.</b> ${x.make}. ${x.meals.map((id) => html`<button class="fu-inline fu-hit" data-act="meal" data-id="${id}">Recipe${x.meals.length > 1 ? `: ${N.mealById(id).name}` : ''}</button> `)}</li>`)}</ol></div>
      ${calm ? '' : html`<p class="muted sm mt12 fu-pad">${WEEK.about}</p>`}
      ${WEEK.days.map((d) => html`<div class="sec-h fu-head"><span class="eyebrow">${d.d}</span>${calm ? '' : html`<span class="xs muted">${fmt(dayTotal(d, 'kcal'))} cal · ${dayTotal(d, 'p')} g protein</span>`}</div><div class="list">${d.eat.map(([slot, id, n], i) => {
        const x = N.foodById(null, id);
        const recipe = N.mealById(id);
        return html`<${recipe ? 'button' : 'div'} class="item fu-day" ${recipe ? html`data-act="meal" data-id="${id}"` : ''}><span class="fu-slot">${d.eat[i - 1]?.[0] === slot ? '' : slotName(slot)}</span><span class="grow t">${n > 1 ? `${n} × ` : ''}${x.name}</span>${recipe ? icon('right', 'chev') : ''}</${recipe ? 'button' : 'div'}>`;
      })}</div>${d.note ? html`<p class="xs dim mt4 fu-pad">${d.note}</p>` : ''}`)}
      <ul class="bul mt16 fu-pad muted sm">${WEEK.notes.filter((x) => !calm || !/calor/.test(x)).map((x) => html`<li>${x}</li>`)}</ul>`,
    save: () => html`<div class="card mt12"><ol class="steps fu-last">${SAVINGS.map((x) => html`<li>${x}</li>`)}</ol></div><div class="mt12">${note(LOW_MONEY, 'heart')}</div>`,
    near: () => html`<p class="muted sm mt12 fu-pad">From your private setup${store.state.local?.place ? `: ${store.state.local.place}` : ''}. This list is only on your phone.</p><div class="list mt8">${near.map((x) => html`<div class="item"><span class="ico mint">${icon('store')}</span><span class="grow"><span class="t fu-block">${x.n}</span><span class="s fu-block">${withCalls(x.t)}</span></span></div>`)}</div>`,
  };
  const draw = () => mount(box, lists[tab]());
  draw();
  return on(ctx.root, 'click', {
    tab: (n) => {
      tab = n.dataset.id;
      pick(n);
      draw();
    },
    tick: (n) => {
      store.update((s) => {
        const f = N.ensureFuel(s);
        if (f.shop[n.dataset.id]) delete f.shop[n.dataset.id];
        else f.shop[n.dataset.id] = 1;
      });
      draw();
    },
    reset: () => {
      store.update((s) => (N.ensureFuel(s).shop = {}));
      draw();
    },
    meal: (n) => ctx.go('fuel/meal/' + n.dataset.id),
  });
}

/* ---------------------------------------------------------------- eating out */

export function outPage(ctx) {
  const calm = N.isCalm(store.state);
  ctx.setTop({ title: 'Eating out', small: true, back: 'fuel' });
  mount(
    ctx.root,
    html`<div class="card"><ol class="steps fu-last">${OUT.rules.filter((x) => typeof x === 'string' || !calm).map((x) => html`<li>${x.s || x}</li>`)}</ol></div>
      <div class="sec"><div class="sec-h"><div class="h2">Order this</div></div><div class="list">${N.outPlaces(store.state).map((x) => html`<button class="item" data-act="place" data-id="${x.id}"><span class="grow"><span class="t fu-block">${x.name}</span><span class="s fu-block">${x.order}</span></span>${calm ? icon('right', 'chev') : html`<span class="v nowrap"><span class="num">${fmt(x.kcal)}</span> cal</span>`}</button>`)}</div></div>`,
  );
  return on(ctx.root, 'click', {
    place: (n) => {
      const x = N.outPlaces(store.state).find((y) => y.id === n.dataset.id);
      openSheet({
        title: x.name,
        body: html`<p class="b">${x.order}</p>
          ${calm ? '' : html`<p class="lime b mt8">${line(x)}</p>
            <div class="mt16"><div><span class="xs muted">This order</span><div class="bar mt4"><i style="width:${Math.round((100 * x.kcal) / x.usualKcal)}%"></i></div></div><div class="mt12"><span class="xs muted">${x.usual}: ${fmt(x.usualKcal)}</span><div class="bar mt4 fu-gray"><i style="width:100%"></i></div></div></div>
            <div class="mt16">${note(x.tip, 'spark')}</div>
            <button class="btn pri block mt16" data-act="log">${icon('plus')} Log this order</button>`}`,
        onMount(root, close) {
          on(root, 'click', {
            log: () => {
              store.update((s) => {
                for (const l of x.log) {
                  const [item, qty] = Array.isArray(l) ? [N.foodById(s, l[0]), l[1]] : [{ id: null, s: '1 order', ...l }, 1];
                  N.logFood(s, item, { qty }, N.eveningKey(s));
                }
              });
              toast(`Logged. ${line(x)}`);
              close();
            },
          });
        },
      });
    },
  });
}
