/* Local-date helpers. A "day key" is the local calendar date as YYYY-MM-DD. */

const pad = (n) => String(n).padStart(2, '0');

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Day key -> Date at local noon (noon avoids DST edge cases when adding days). */
export function parseKey(k) {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(k, n) {
  const d = parseKey(k);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

/** Whole days from a to b (b - a). */
export function diffDays(a, b) {
  return Math.round((parseKey(b) - parseKey(a)) / 86400000);
}

/** 0 = Sunday … 6 = Saturday */
export const weekday = (k) => parseKey(k).getDay();

/** Monday of the week containing k. */
export function weekStart(k) {
  const wd = weekday(k);
  return addDays(k, -((wd + 6) % 7));
}

export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DOW_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "Mon, Mar 3" */
export function fmtDay(k, { year = false, dow = true } = {}) {
  const d = parseKey(k);
  let s = `${MONTHS[d.getMonth()]} ${d.getDate()}`;
  if (dow) s = `${DOW[d.getDay()]}, ${s}`;
  if (year) s += `, ${d.getFullYear()}`;
  return s;
}

export function relDay(k, today = dayKey()) {
  const n = diffDays(today, k);
  if (n === 0) return 'Today';
  if (n === -1) return 'Yesterday';
  if (n === 1) return 'Tomorrow';
  return fmtDay(k);
}

/** "06:30" -> minutes since midnight */
export function hmToMin(hm) {
  if (!hm) return 0;
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + (m || 0);
}

export function minToHm(min) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

/** "18:30" -> "6:30 PM" */
export function fmtTime(hm) {
  if (!hm) return '';
  const [h, m] = hm.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 || 12;
  return `${hh}:${pad(m || 0)} ${ap}`;
}

export function nowMin(d = new Date()) {
  return d.getHours() * 60 + d.getMinutes();
}

export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 5) return 'Up late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/** List of day keys from a to b inclusive. */
export function range(a, b) {
  const out = [];
  for (let k = a; k <= b; k = addDays(k, 1)) out.push(k);
  return out;
}
