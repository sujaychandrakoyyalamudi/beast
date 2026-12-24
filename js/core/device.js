/* Platform helpers: install state, file export/import, calendar files, app updates. */

export const isStandalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Hand a text file to the system share sheet ("Save to Files"). Call directly in a tap handler with text that
 * is already built. Resolves 'shared' | 'cancelled' | 'downloaded' | 'manual'.
 * Never uses a download link inside the installed iOS app: that opens a preview with no way back.
 */
export async function exportFile(text, filename, type = 'application/json') {
  let file = null;
  try {
    file = new File([text], filename, { type });
  } catch {
    file = null;
  }
  if (file && (isIOS() || isStandalone()) && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] }); // files only: a title or text would become a second item
      return 'shared';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled';
    }
  }
  if (isIOS() && isStandalone()) return 'manual';
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file || new Blob([text], { type }));
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
    return 'downloaded';
  } catch {
    return 'manual';
  }
}

/** Read the file chosen in an <input type="file">. Returns the text, or null when nothing was chosen. */
export async function readPickedFile(input) {
  const file = input.files?.[0];
  if (!file) return null;
  try {
    return await file.text();
  } finally {
    input.value = ''; // so the same file can be chosen again
  }
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/* ---- calendar files (.ics) ---- */

const icsEscape = (s) =>
  String(s)
    .replace(/[\\;,]/g, (m) => '\\' + m)
    .replace(/\r?\n/g, '\\n');

function icsFold(line) {
  // max 75 octets per line; continuation lines start with a space
  const enc = new TextEncoder();
  let out = '';
  let cur = '';
  let size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 74) {
      out += cur + '\r\n ';
      cur = '';
      size = 1;
    }
    cur += ch;
    size += n;
  }
  return out + cur;
}

const pad = (n) => String(n).padStart(2, '0');

/** reminders: [{ id, title, notes, hour, minute, minutes, days: ['MO','TU',...] }]. Times float (no time zone). */
export function makeICS(reminders, { from = new Date(), url = '' } = {}) {
  const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const local = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BEAST//Reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const r of reminders) {
    const days = r.days?.length ? r.days : DAYS;
    const start = new Date(from.getFullYear(), from.getMonth(), from.getDate(), r.hour, r.minute);
    while (start <= from || !days.includes(DAYS[start.getDay()])) start.setDate(start.getDate() + 1); // DTSTART must match the rule
    lines.push(
      'BEGIN:VEVENT',
      `UID:beast-${r.id}@beast.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${local(start)}`,
      `DURATION:PT${r.minutes || 15}M`,
      days.length === 7 ? 'RRULE:FREQ=DAILY' : `RRULE:FREQ=WEEKLY;BYDAY=${days.join(',')}`,
      `SUMMARY:${icsEscape(r.title)}`,
      ...(r.notes ? [`DESCRIPTION:${icsEscape(r.notes)}`] : []),
      ...(url ? [`URL:${url}`] : []),
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${icsEscape(r.title)}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(icsFold).join('\r\n') + '\r\n';
}

/** From the installed app, hand an https address to real Safari (undocumented scheme: keep a visible fallback). */
export const openInSafari = (httpsUrl) => {
  location.href = httpsUrl.replace(/^https:/, 'x-safari-https:');
};

/* ---- app updates ---- */

/** isBusy() must return true during a workout. onReady(apply) is called when an update waits for a quiet moment. */
export async function startUpdates({ isBusy = () => false, onReady = () => {} } = {}) {
  const sw = navigator.serviceWorker;
  if (!sw) return null;
  let hadController = !!sw.controller; // false on the very first visit
  let reloading = false;
  sw.addEventListener('controllerchange', () => {
    if (!hadController) {
      hadController = true; // first install: no reload, but the next change is an update
      return;
    }
    if (reloading) return;
    reloading = true;
    location.reload();
  });

  let reg;
  try {
    reg = await sw.register('./sw.js', { scope: './', updateViaCache: 'none' });
  } catch {
    reg = null;
  }
  if (!reg) return null; // refused, or offline on the first visit
  const apply = () => reg.waiting?.postMessage('SKIP_WAITING');
  const offer = () => {
    if (!reg.waiting || !sw.controller) return;
    if (isBusy()) onReady(apply);
    else apply();
  };
  const watch = (worker) =>
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed') offer();
    });
  reg.addEventListener('updatefound', () => watch(reg.installing));
  watch(reg.installing);
  offer(); // a version may already be waiting from last time

  let last = 0;
  const check = (minGapMs = 10 * 60e3) => {
    // iOS resumes the app without a navigation, so ask explicitly
    if (document.visibilityState !== 'visible' || Date.now() - last < minGapMs) return;
    last = Date.now();
    reg.update().catch(() => {});
    offer();
  };
  document.addEventListener('visibilitychange', () => check());
  addEventListener('pageshow', () => check());
  addEventListener('online', () => check());
  check(0);
  return { check, apply };
}

/** The running app version (the service worker cache name), or '' when not cached yet. */
export async function appVersion() {
  try {
    const keys = await caches.keys();
    const k = keys.find((x) => x.startsWith('beast-'));
    return k ? k.slice(6) : '';
  } catch {
    return '';
  }
}
