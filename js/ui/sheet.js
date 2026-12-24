/* Bottom sheets, confirm dialogs and toasts. */
import { html, raw, el, on } from '../core/dom.js';
import { icon } from '../core/icons.js';

let open = [];

/**
 * openSheet({ title, body, onMount(root, close), onClose, dismiss = true })
 * body: html`` value. Returns { close, root }.
 */
export function openSheet({ title = '', body = '', onMount, onClose, dismiss = true }) {
  const scrim = el('<div class="scrim"></div>');
  const sheet = el(
    html`<div class="sheet" role="dialog" aria-modal="true">
      <div class="grab"></div>
      <div class="sh-head">
        <div class="h2">${title}</div>
        ${dismiss ? html`<button class="iconbtn clear" data-act="sheet-x" aria-label="Close">${icon('x')}</button>` : ''}
      </div>
      <div class="sh-body">${body}</div>
    </div>`,
  );
  document.body.append(scrim, sheet);
  const lockY = window.scrollY;
  document.documentElement.style.overflow = 'hidden';
  let closed = false;
  const close = (result) => {
    if (closed) return;
    closed = true;
    open = open.filter((o) => o.close !== close);
    scrim.classList.remove('in');
    sheet.classList.remove('in');
    if (!open.length) {
      document.documentElement.style.overflow = '';
      window.scrollTo(0, lockY);
    }
    setTimeout(() => {
      scrim.remove();
      sheet.remove();
    }, 330);
    if (onClose) onClose(result);
  };
  if (dismiss) scrim.addEventListener('click', () => close());
  on(sheet, 'click', { 'sheet-x': () => close() });

  // swipe down on the header to dismiss
  if (dismiss) {
    let y0 = null;
    let dy = 0;
    const head = sheet.querySelector('.sh-head');
    const grab = sheet.querySelector('.grab');
    const start = (e) => {
      y0 = e.touches[0].clientY;
      dy = 0;
      sheet.style.transition = 'none';
    };
    const move = (e) => {
      if (y0 == null) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      sheet.style.transform = `translateY(${dy}px)`;
    };
    const end = () => {
      if (y0 == null) return;
      y0 = null;
      sheet.style.transition = '';
      sheet.style.transform = '';
      if (dy > 90) close();
    };
    for (const n of [head, grab]) {
      n.addEventListener('touchstart', start, { passive: true });
      n.addEventListener('touchmove', move, { passive: true });
      n.addEventListener('touchend', end);
      n.addEventListener('touchcancel', end);
    }
  }

  const api = { close, root: sheet, body: sheet.querySelector('.sh-body') };
  open.push(api);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      scrim.classList.add('in');
      sheet.classList.add('in');
    });
  });
  if (onMount) onMount(api.body, close);
  return api;
}

export function closeAllSheets() {
  for (const o of [...open]) o.close();
}

/** Promise<boolean> */
export function confirmSheet({ title, text = '', yes = 'Confirm', no = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    let answered = false;
    openSheet({
      title,
      body: html`${text ? html`<p class="muted">${text}</p>` : ''}
        <div class="col g8 mt20">
          <button class="btn block ${danger ? 'danger' : 'pri'}" data-act="yes">${yes}</button>
          <button class="btn block ghost" data-act="no">${no}</button>
        </div>`,
      onMount(root, close) {
        on(root, 'click', {
          yes: () => {
            answered = true;
            resolve(true);
            close();
          },
          no: () => close(),
        });
      },
      onClose() {
        if (!answered) resolve(false);
      },
    });
  });
}

let toastEl = null;
let toastT = 0;
export function toast(msg, ms = 2200) {
  if (!toastEl) {
    toastEl = el('<div class="toast" role="status" aria-live="polite"></div>');
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = msg;
  // restart the transition
  toastEl.classList.remove('in');
  void toastEl.offsetWidth;
  toastEl.classList.add('in');
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('in'), ms);
}

/** Progress ring markup. pct 0..1 */
export function ring({ size = 64, stroke = 7, pct = 0, color = 'var(--lime)', mid = '' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, pct || 0));
  return html`<div class="ring" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle class="trk" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" />
      <circle class="val" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" style="stroke:${raw(color)}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - p)).toFixed(2)}" />
    </svg>
    <div class="mid">${mid}</div>
  </div>`;
}
