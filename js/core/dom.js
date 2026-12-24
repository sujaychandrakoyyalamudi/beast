/* Tiny DOM helpers: safe HTML templating + event delegation. */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

class Raw {
  constructor(s) {
    this.s = s;
  }
  toString() {
    return this.s;
  }
}
/** Mark a string as trusted markup (never use with user-typed text). */
export const raw = (s) => new Raw(String(s ?? ''));

function val(v) {
  if (v == null || v === false || v === true) return '';
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(val).join('');
  return esc(v);
}

/** html`<p>${text}</p>` — interpolations are escaped unless they are html`` / raw() values. */
export function html(strings, ...vals) {
  let out = strings[0];
  for (let i = 0; i < vals.length; i++) out += val(vals[i]) + strings[i + 1];
  return new Raw(out);
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function mount(el, content) {
  el.innerHTML = String(content ?? '');
  return el;
}

/** Element from markup. */
export function el(content) {
  const t = document.createElement('template');
  t.innerHTML = String(content).trim();
  return t.content.firstElementChild;
}

/** Delegate events to [data-act] elements: on(root, 'click', { save(target, event) {} }). */
export function on(root, type, handlers) {
  const fn = (e) => {
    const t = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t || !root.contains(t)) return;
    const h = handlers[t.dataset.act];
    if (h) h(t, e);
  };
  root.addEventListener(type, fn);
  return () => root.removeEventListener(type, fn);
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const round = (v, dp = 0) => {
  const m = 10 ** dp;
  return Math.round(v * m) / m;
};

/** 75 -> "1:15" */
export function clock(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

/** 5400 -> "1 h 30 min", 300 -> "5 min" */
export function dur(sec) {
  const m = Math.max(1, Math.round(sec / 60));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
}

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function debounce(fn, ms) {
  let t = 0;
  const run = (a) => {
    t = 0;
    fn(...a);
  };
  const d = (...a) => {
    clearTimeout(t);
    t = setTimeout(run, ms, a);
  };
  d.flush = (...a) => {
    if (!t) return; // nothing is waiting
    clearTimeout(t);
    run(a);
  };
  d.cancel = () => {
    clearTimeout(t);
    t = 0;
  };
  return d;
}
