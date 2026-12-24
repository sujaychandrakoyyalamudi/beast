/* App state: one JSON document that never leaves the device.
   Every change is written to localStorage at once (it survives the app being killed); a second copy
   plus one snapshot per day (last 7 days) goes to IndexedDB. At startup the newest readable copy wins. */
import { debounce } from './dom.js';
import { dayKey } from './dates.js';

const KEY = 'beast:state'; // prefixed: the origin is shared with other sites of the same host
const DB = 'beast';
const KV = 'kv';
export const VERSION = 1;

export function defaultState() {
  return {
    v: VERSION,
    savedAt: 0,
    createdAt: new Date().toISOString(),
    onboarded: false,
    profile: {
      name: '',
      sex: 'male', // 'male' | 'female'
      age: 30,
      heightCm: 175,
      weightKg: 80, // weight when starting
      goalKg: 75,
      goalDate: '', // optional target date (YYYY-MM-DD)
      goalLabel: '', // optional: what the date is
      units: 'metric', // 'metric' (kg, cm) | 'imperial' (lb, ft/in)
      weightUnit: '', // '' = follow units; 'kg' | 'lb' = weights only (kg with feet and ounces is common)
      activity: 'desk', // 'desk' | 'feet' | 'active'
      level: 'new', // 'new' | 'some' | 'regular'
      daysPerWeek: 3,
      trainDays: [1, 3, 5], // 0 = Sunday
      sessionMin: 30,
      trainTime: '18:00',
      wake: '06:30',
      bed: '22:30',
      kitchenClose: '20:30',
      focus: [],
      equipment: { chair: true, table: true, backpack: true, doorframe: true, towel: true, step: true },
    },
    settings: {
      sound: true,
      loud: false, // true: audible in Silent Mode, but pauses other apps' music
      voice: true,
      haptics: true, // a light tick on button taps (recent iOS only)
      weather: false,
      place: '',
      lat: null,
      lon: null,
      waterGoal: null, // glasses per day; null = worked out from body weight, training and heat
      glassMl: 250,
      pace: 'steady', // fat-loss pace: 'gentle' | 'steady' | 'push'
    },
    program: {
      startDate: null, // day 1 of week 1
      week: 1, // program week counter (see logic/program.js)
      weekStart: null, // first day of the current 7-day window
      attempt: 1, // 2+ = repeating this week
      ladders: {}, // ladderId -> { rung, exposures, topStreak, missStreak, lastUp, lastWorst, lastRating, bonus, steppedBack }
      flags: { table_ok: false, doorframe_ok: false, second_bag: false }, // equipment that passed its safety check
      testDue: false,
      retestLower: false,
      reentry: 0, // reduced sessions left after time off
      q10: 0, // Quick 10 rotation
      lastEngine: null,
    },
    sessions: [], // finished workouts, oldest first
    days: {}, // dayKey -> { water, habits:{}, foods:[], sleepH, energy, steps, walkMin, note }
    weights: [], // { d, kg }
    measures: [], // { d, waist, chest, arm, thigh, hips } in cm
    tests: [], // { d, toe_touch, wall_angel, deep_squat, pushups, chair_squats, door_rows, plank_s, sl_bridge }
    health: { done: false, answers: {}, flags: {}, cleared: null }, // health questions (see views/welcome.js)
    local: null, // optional private pack from a setup code: { place, stores, walks, ... } (never in the code)
    live: null, // workout in progress (survives reloads)
    badges: {}, // id -> dayKey earned
    meta: { lastBackup: null, seen: {}, step: 0 },
  };
}

function merge(base, over) {
  // deep-merge plain objects so fields added in newer versions appear in old saves
  if (over === undefined) return base;
  if (base == null || typeof base !== 'object') return over;
  if (Array.isArray(base)) return Array.isArray(over) ? over.filter((x) => x != null) : base; // a list stays a list, without holes
  if (over == null || typeof over !== 'object' || Array.isArray(over)) return base; // a section stays a section
  const out = { ...base };
  for (const k of Object.keys(over)) out[k] = merge(base[k], over[k]);
  return out;
}

function migrate(s) {
  // future schema changes go here: if (s.v < 2) { ...; s.v = 2; }
  s.v = VERSION;
  if (s.live && !(s.live.session && s.live.logs)) s.live = null;
  if (!(s.program.week >= 1)) s.program.week = 1;
  if (s.profile.goalDate && !/^\d{4}-\d\d-\d\d$/.test(s.profile.goalDate)) s.profile.goalDate = '';
  // a position is kept at two decimals (about 1 km): all the forecast needs
  for (const k of ['lat', 'lon']) s.settings[k] = typeof s.settings[k] === 'number' && Number.isFinite(s.settings[k]) ? Math.round(s.settings[k] * 100) / 100 : null;
  return s;
}

const hydrate = (doc) => migrate(merge(defaultState(), doc));
const looksValid = (s) => !!s && typeof s === 'object' && !!s.profile && Array.isArray(s.sessions);

/* ---- IndexedDB (second copy + daily snapshots) ---- */

let dbPromise = null;
function openDB() {
  return (dbPromise ??= new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no IndexedDB'));
    const timer = setTimeout(() => reject(new Error('IndexedDB open timed out')), 2500);
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(KV);
    req.onsuccess = () => {
      clearTimeout(timer);
      req.result.onclose = () => {
        dbPromise = null;
      };
      resolve(req.result);
    };
    req.onerror = () => {
      clearTimeout(timer);
      reject(req.error);
    };
  }).catch((e) => {
    dbPromise = null;
    throw e;
  }));
}

async function idb(mode, fn) {
  for (let attempt = 0; ; attempt++) {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(KV, mode);
        const out = fn(tx.objectStore(KV));
        tx.oncomplete = () => resolve(out?.result);
        tx.onerror = tx.onabort = () => reject(tx.error);
      });
    } catch (e) {
      dbPromise = null; // reopen once: iOS can hand back a dead connection
      if (attempt) throw e;
    }
  }
}

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);

/** Reload to pick up data that arrived from elsewhere, but never in a tight loop: at most once every `gap` ms per tab.
    Returns 0 after reloading, the ms still to wait when it is too soon, -1 when it cannot keep count (no reload). */
function reloadOnce(why, gap) {
  try {
    const k = 'beast:reload:' + why;
    const age = Date.now() - Number(sessionStorage.getItem(k) || 0);
    if (age >= 0 && age < gap) return gap - age; // a negative age: the clock was set back, so do not wait for hours
    sessionStorage.setItem(k, String(Date.now()));
  } catch {
    return -1;
  }
  location.reload();
  return 0;
}

let missed = null; // the second copy could not be read at launch: { at: savedAt of the copy we started with }

async function mirror() {
  if (missed) {
    // look again before writing over a copy we never saw
    const d = await idb('readonly', (s) => s.get('state'));
    const newer = looksValid(d) && (d.savedAt || 0) > missed.at;
    missed = null;
    if (newer) {
      store.state = hydrate(d);
      store.saveNow();
      if (reloadOnce('adopt', 60000) !== 0) window.dispatchEvent(new Event('hashchange')); // no reload: redraw with the data
      return;
    }
  }
  const copy = JSON.parse(JSON.stringify(store.state));
  const day = dayKey();
  await idb('readwrite', (s) => {
    s.put(copy, 'state');
    s.put(copy, 'snap:' + day);
    const keys = s.getAllKeys();
    keys.onsuccess = () =>
      keys.result
        .filter((k) => String(k).startsWith('snap:'))
        .sort()
        .slice(0, -7)
        .forEach((k) => s.delete(k));
  });
}

const listeners = new Set();
let booted = false; // nothing is written before the saved copy has been read
let mirrorTimer = 0;
let mirrorOk = true;
let localOk = true;

export const store = {
  state: defaultState(),
  /** false when NOTHING could be saved (show a warning). */
  get healthy() {
    return localOk || mirrorOk;
  },

  /** Load the newest readable copy. Returns { found, source }. */
  async boot() {
    let doc = null;
    let source = null;
    try {
      const t = localStorage.getItem(KEY);
      if (t) {
        const d = JSON.parse(t);
        if (looksValid(d)) {
          doc = d;
          source = 'local';
        }
      }
    } catch {
      localOk = false;
    }
    try {
      // never let a slow IndexedDB hold up the launch when we already have a copy
      const d = await withTimeout(
        idb('readonly', (s) => s.get('state')),
        doc ? 800 : 5000,
      );
      if (looksValid(d) && (!doc || (d.savedAt || 0) > (doc.savedAt || 0))) {
        doc = d;
        source = 'idb';
      }
    } catch {
      mirrorOk = false;
      missed = { at: doc?.savedAt || 0 };
    }
    this.state = doc ? hydrate(doc) : defaultState();
    booted = true;
    if (source === 'idb') this.saveNow();
    if (missed) mirrorTimer = setTimeout(() => store.mirrorNow(), 3000); // look once more soon
    return { found: !!doc, source };
  },

  /** Mutate state, persist, notify. */
  update(fn, { silent = false } = {}) {
    fn(this.state);
    this.save();
    if (!silent) this.emit();
  },

  save: debounce(() => store.saveNow(), 150),

  saveNow() {
    if (!booted) return;
    const s = store.state;
    s.savedAt = Date.now();
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
      localOk = true;
    } catch {
      localOk = false;
    }
    clearTimeout(mirrorTimer);
    mirrorTimer = setTimeout(() => store.mirrorNow(), 1200);
  },

  async mirrorNow() {
    clearTimeout(mirrorTimer);
    if (!booted) return;
    const was = store.healthy;
    try {
      await mirror();
      mirrorOk = true;
    } catch {
      mirrorOk = false;
    }
    if (was !== store.healthy) store.emit();
  },

  on(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  emit() {
    for (const fn of [...listeners]) fn(this.state);
  },

  exportText() {
    return JSON.stringify({ app: 'beast', schema: VERSION, exportedAt: new Date().toISOString(), state: this.state });
  },

  /** Replace everything with a backup (text or parsed object). Throws on invalid input. */
  importText(input) {
    const obj = typeof input === 'string' ? JSON.parse(input) : input;
    const s = obj && obj.app === 'beast' ? obj.state : obj;
    if (!looksValid(s)) throw new Error('Not a BEAST backup');
    this.state = hydrate(s);
    this.saveNow();
    this.emit();
  },

  async snapshotDays() {
    try {
      const keys = await idb('readonly', (s) => s.getAllKeys());
      return keys
        .filter((k) => String(k).startsWith('snap:'))
        .map((k) => String(k).slice(5))
        .sort();
    } catch {
      return [];
    }
  },

  async loadSnapshot(day) {
    return idb('readonly', (s) => s.get('snap:' + day));
  },

  async reset() {
    // Blank the state first and drop queued writes, so nothing can write the old data back while the mirror is cleared.
    this.save.cancel();
    clearTimeout(mirrorTimer);
    this.state = defaultState();
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem('beast:wx'); // the cached forecast holds the position
    } catch {
      /* ignore */
    }
    try {
      await idb('readwrite', (s) => s.clear());
    } catch {
      /* ignore */
    }
    this.emit();
  },
};

/** Ask the browser to protect this site's data from eviction. Call on every start. */
export async function protectStorage() {
  try {
    return (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false;
  } catch {
    return false;
  }
}

/** Day record for a key, created on demand (call inside store.update). */
export function dayRec(state, k = dayKey()) {
  let d = state.days[k];
  if (!d) d = state.days[k] = { water: 0, habits: {}, foods: [] };
  if (!d.habits) d.habits = {};
  if (!d.foods) d.foods = [];
  return d;
}

const EMPTY_DAY = Object.freeze({ water: 0, habits: Object.freeze({}), foods: Object.freeze([]) });
/** Read-only view of a day (no creation). */
export function dayView(state, k = dayKey()) {
  const d = state.days[k];
  if (!d) return EMPTY_DAY;
  return { water: 0, habits: {}, foods: [], ...d };
}

/* ---- setup codes: a profile packed into a short string, so personal details never live in the code ---- */

const b64e = (s) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const b64d = (s) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

export function makeSetupCode(data) {
  return 'BEAST1.' + b64e(JSON.stringify(data));
}

/** Returns { profile, settings, local } or null. */
export function readSetupCode(code) {
  try {
    // tolerate line breaks and spaces picked up while copying a long code
    const m = String(code || '').replace(/\s+/g, '').match(/BEAST1\.([A-Za-z0-9_-]+)/);
    if (!m) return null;
    const obj = JSON.parse(b64d(m[1]));
    return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : null;
  } catch {
    return null;
  }
}

/* Flush pending writes when the app is backgrounded (iOS may kill the page without warning). */
if (typeof document !== 'undefined') {
  const flush = () => {
    store.save.flush();
    store.mirrorNow();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush();
  });
  window.addEventListener('pagehide', flush);
  // another tab saved: take its data over instead of writing ours on top later
  let tabTimer = 0;
  /** This tab's player runs the workout, and no other tab has saved it as finished. (Every tab holds a copy of state.live.) */
  const playing = () => {
    if (!store.state.live || !location.hash.startsWith('#/play')) return false;
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      return !!d.live || d.sessions.length <= store.state.sessions.length;
    } catch {
      return true;
    }
  };
  const takeOver = () => {
    clearTimeout(tabTimer);
    if (playing()) return;
    store.save.cancel(); // this copy is the older one now: a waiting save must not go on top while the page unloads
    const wait = reloadOnce('tab', 3000);
    if (wait > 0) tabTimer = setTimeout(takeOver, wait + 50); // just reloaded: take the newer copy in a moment
  };
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    if (e.newValue) return takeOver();
    store.save.cancel(); // erased in another tab: forget it here too, or this tab writes it all back
    store.state = defaultState();
    location.reload();
  });
}
