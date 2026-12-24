/* BEAST — boot, router, top bar and tab bar. */
import { store, protectStorage } from './core/store.js';
import { html, mount, on, $ } from './core/dom.js';
import { icon } from './core/icons.js';
import { dayKey } from './core/dates.js';
import { isStandalone, isIOS, startUpdates } from './core/device.js';
import { closeAllSheets } from './ui/sheet.js';
import { view as today } from './views/today.js';
import { view as train } from './views/train.js';
import { view as library } from './views/library.js';
import { view as exercise } from './views/exercise.js';
import { view as player } from './views/player.js';
import { view as fuel } from './views/fuel.js';
import { view as progress } from './views/progress.js';
import { view as me } from './views/me.js';
import { view as welcome } from './views/welcome.js';
import { view as install } from './views/install.js';
import { view as guide } from './views/guide.js';
import { rollWeek } from './logic/program.js';
import { ensureFuel } from './logic/nutrition.js';

const ROUTES = { '': today, train, library, ex: exercise, play: player, fuel, progress, me, welcome, install, guide };

const TABS = [
  { id: 'today', path: '', label: 'Today', icon: 'home' },
  { id: 'train', path: 'train', label: 'Train', icon: 'train' },
  { id: 'fuel', path: 'fuel', label: 'Fuel', icon: 'fuel' },
  { id: 'progress', path: 'progress', label: 'Progress', icon: 'progress' },
  { id: 'me', path: 'me', label: 'Me', icon: 'me' },
];

const app = $('#app');
const viewEl = $('#view');
const topEl = $('#topbar');
const tabEl = $('#tabbar');

let cleanup = null;
let current = null; // { key, path, view }
let topHandlers = {};
let topBack = null;
let byGo = false;
let depth = 0;
let renderedDay = dayKey();
let renderedAt = 0;
let pendingUpdate = null;
const scrollMemo = new Map();

const BROWSER_OK = 'beast:browser-ok';
let browserOkNow = false; // set for this visit when storage cannot remember the choice
window.addEventListener('beast:browser-ok', () => {
  browserOkNow = true;
});
const browserOk = () => {
  if (browserOkNow) return true;
  try {
    return localStorage.getItem(BROWSER_OK) === '1';
  } catch {
    return true;
  }
};

/** Bring derived state up to date: the program week (passed, repeated, time off) and the food defaults. */
function sync() {
  try {
    const s = store.state;
    ensureFuel(s);
    if (s.onboarded && !s.live && rollWeek(s, dayKey())) store.save();
  } catch (e) {
    console.error(e); // a damaged save must never keep the app on the start screen
  }
}

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart = ''] = raw.split('?');
  const parts = pathPart.split('/').filter(Boolean).map(decodeURIComponent);
  const query = Object.fromEntries(new URLSearchParams(queryPart));
  return { key: parts[0] || '', params: parts.slice(1), query, path: raw };
}

/** Navigate. go('ex/pushup'), go('') for Today. { replace: true } swaps the current history entry. */
export function go(path, { replace = false } = {}) {
  const target = '#/' + path;
  if (location.hash === target) return render();
  byGo = true;
  if (replace) location.replace(target);
  else {
    depth++;
    location.hash = target;
  }
}

export function back(fallback = '') {
  if (depth > 0) {
    depth--;
    history.back();
  } else go(fallback, { replace: true });
}

/** back: fallback path for the back arrow (null = no arrow). onBack: handle the arrow yourself. */
function setTop({ eyebrow = '', title = '', small = false, back: backTo = null, onBack = null, actions = '', handlers = {} } = {}) {
  topHandlers = handlers;
  topBack = onBack;
  if (onBack && backTo == null) backTo = '';
  mount(
    topEl,
    html`<div class="tb">
      ${backTo != null ? html`<button class="tb-back" data-act="tb-back" data-to="${backTo}" aria-label="Back">${icon('left')}</button>` : ''}
      <div class="tb-main">
        ${eyebrow ? html`<div class="tb-eyebrow">${eyebrow}</div>` : ''}
        <div class="tb-title${small ? ' small' : ''}">${title}</div>
      </div>
      <div class="tb-actions">${actions}</div>
    </div>`,
  );
}

topEl.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  if (t.dataset.act === 'tb-back') return topBack ? topBack() : back(t.dataset.to || '');
  const h = topHandlers[t.dataset.act];
  if (h) h(t, e);
});

function renderTabs(active) {
  mount(
    tabEl,
    html`${TABS.map(
      (t) => html`<a class="tab${t.id === active ? ' on' : ''}" href="#/${t.path}" data-tab="${t.id}" ${t.id === active ? html`aria-current="page"` : ''}>${icon(t.icon)}<span>${t.label}</span></a>`,
    )}`,
  );
}

// Tapping the active tab scrolls to the top (like a native tab bar).
tabEl.addEventListener('click', (e) => {
  const a = e.target.closest('.tab');
  if (a && a.classList.contains('on')) {
    e.preventDefault();
    viewEl.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

function gate(route) {
  const s = store.state;
  if (isIOS() && !isStandalone() && !browserOk()) return 'install';
  if (!s.onboarded) return 'welcome';
  if (route.key === 'welcome' && !route.query.edit) return '';
  if (route.key === 'install') return route.key;
  return route.key;
}

function render({ keepScroll = false } = {}) {
  const route = parseHash();
  let key = gate(route);
  if (key !== 'play') sync();
  if (!(key in ROUTES)) key = '';
  const view = ROUTES[key];
  const restore = keepScroll ? viewEl.scrollTop : !byGo && scrollMemo.has(route.path) ? scrollMemo.get(route.path) : 0;
  byGo = false;

  if (cleanup) {
    try {
      cleanup();
    } catch (e) {
      console.error(e);
    }
    cleanup = null;
  }
  if (!keepScroll) closeAllSheets();

  app.classList.toggle('bare', !view.tab);
  renderTabs(view.tab);
  const page = document.createElement('div');
  page.className = 'page' + (keepScroll ? '' : ' view-in');
  viewEl.replaceChildren(page);
  if (!store.healthy) {
    page.insertAdjacentHTML('beforebegin', '<div class="page"><div class="banner">Storage is not working on this device right now. Changes may not be saved - export a backup from Me.</div></div>');
  }
  current = { key, path: route.path, view };
  renderedDay = dayKey();
  renderedAt = Date.now();
  const ctx = {
    root: page,
    params: route.params,
    query: route.query,
    setTop,
    go,
    back,
    refresh: () => render({ keepScroll: true }),
  };
  try {
    cleanup = view.render(ctx) || null;
  } catch (e) {
    console.error(e);
    setTop({ title: 'BEAST' });
    mount(page, html`<div class="card mt16"><div class="h3">Something went wrong</div><p class="muted mt8 sm">${String(e && e.message ? e.message : e)}</p><button class="btn pri block mt16" data-act="home">Back to Today</button></div>`);
    on(page, 'click', { home: () => go('') });
  }
  viewEl.scrollTop = restore;

  if (pendingUpdate && !isBusy()) {
    const apply = pendingUpdate;
    pendingUpdate = null;
    apply();
  }
}

/** True while a sheet is open or a field has the cursor: a redraw or reload would lose what was typed. */
const typing = () => !!document.querySelector('.sheet') || !!document.activeElement?.matches?.('input, textarea, select');
const isBusy = () => !!store.state.live || !current || current.key === 'play' || current.key === 'welcome' || typing();

window.addEventListener('hashchange', () => {
  if (current) scrollMemo.set(current.path, viewEl.scrollTop);
  render();
});

document.addEventListener('visibilitychange', () => {
  // the app can stay open for days: redraw when the date has changed
  if (document.hidden || !current || current.key === 'play' || current.key === 'welcome') return;
  if (dayKey() !== renderedDay || (Date.now() - renderedAt > 15 * 60e3 && !typing())) render({ keepScroll: true });
});

async function boot() {
  await store.boot();
  protectStorage();
  sync();
  render();
  startUpdates({
    isBusy,
    onReady: (apply) => {
      pendingUpdate = apply;
    },
  });
}

boot();
