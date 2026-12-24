/* Progress numbers worked out from the log: weeks passed, levels climbed, test changes, body numbers, milestones.
   Pure functions of the state: nothing here writes to it. Weights are kg, lengths cm, days are day keys. */
import { PROGRAM, GUIDE } from '../data/program.js';
import { dayKey, addDays, diffDays, parseKey } from '../core/dates.js';
import { LADDERS, bareTitle, eventInfo, flagsOf, fresh, ladderList, ladderState, nextRung, phaseOf, range, rungDef, stalled, weekDef, weekStatus, widen } from './program.js';
import { trend } from './nutrition.js';

const P = PROGRAM;
const LAST = P.weeks.length;
const sum = (a) => a.reduce((t, x) => t + (Number(x) || 0), 0);
const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* =================================================================== sessions and weeks */

/** True for sessions that count as training (A, B, C, D, test, Quick 10). Stretching and mobility do not. */
export const isCounted = (s) => !!P.credits[s.code];
export const counted = (state) => state.sessions.filter(isCounted);
export const setCount = (s) => sum((s.items || []).map((x) => (x.sets || []).length));

/**
 * The 7-day program windows so far, oldest first, rebuilt from the log with the same pass rules as the engine.
 * { start, week, light, attempt, reentry, gap, list, core, credits, passed, passedOn, current }
 * gap = days without training before this window (0 unless it was 7 or more: then the week restarted on the day back).
 */
export function weekLog(state, today = dayKey()) {
  const p = state.program;
  const list = counted(state);
  if (!p.startDate || !list.length) return [];
  const out = [];
  let cur = { start: p.startDate, gap: 0, list: [] };
  let prev = null;
  const next = (start, gap = 0) => {
    out.push(cur);
    cur = { start, gap, list: [] };
  };
  for (const s of list) {
    const off = prev ? diffDays(prev, s.d) : 0;
    if (off >= 7) next(s.d, off);
    else while (diffDays(cur.start, s.d) >= 7) next(addDays(cur.start, 7));
    cur.list.push(s);
    prev = s.d;
  }
  const off = diffDays(prev, today);
  if (off >= 7) next(today, off);
  else while (diffDays(cur.start, today) >= 7) next(addDays(cur.start, 7));
  out.push(cur);

  const rule = P.pass_week;
  let last = null;
  for (const w of out) {
    w.current = w === cur;
    w.week = w.list.length ? w.list[w.list.length - 1].week || 1 : p.week || 1;
    w.light = weekDef(w.week).type !== 'build';
    w.reentry = w.gap >= 14 && w.gap < 28;
    const same = last && last.week === w.week && !last.light && w.gap < 28; // 28+ days off restarts the phase with a clean slate
    w.attempt = !same ? 1 : last.reentry ? last.attempt : last.attempt + 1; // a comeback week does not use up a try
    w.core = 0;
    w.credits = 0;
    w.passedOn = null;
    let extra = 0;
    for (const s of w.list) {
      if (P.core_sessions.includes(s.code)) w.core++;
      else extra++;
      w.credits = w.core + Math.min(extra, rule.build_week.max_credits_from_D_and_QUICK10);
      const ok = w.light ? w.credits >= rule.light_week.min_credits : w.attempt > 1 ? w.core >= rule.repeated_week.min_core : w.credits >= rule.build_week.min_credits && w.core >= rule.build_week.min_core;
      if (ok && !w.passedOn) w.passedOn = s.d;
    }
    w.passed = !!w.passedOn;
    last = w;
  }
  return out;
}

/** { run, best, total, hits: [day each run length was reached] }. The running week counts once it is passed; 7+ days off end a run. */
export function weekRun(log) {
  let run = 0;
  let best = 0;
  let total = 0;
  const hits = [];
  for (const w of log) {
    if (w.gap) run = 0;
    if (w.passed) {
      run++;
      total++;
      if (run > best) {
        best = run;
        hits[run] = w.passedOn;
      }
    } else if (!w.current) run = 0;
  }
  return { run, best, total, hits };
}

/** Headline numbers for the top of the page. */
export function summary(state, today = dayKey()) {
  const list = counted(state);
  const extra = state.sessions.filter((s) => !isCounted(s));
  const log = weekLog(state, today);
  const st = weekStatus(state, today);
  return {
    started: st.started && list.length > 0,
    status: st,
    week: st.week,
    of: LAST,
    looping: st.looping,
    phase: st.phase,
    sessions: list.length,
    sec: sum(list.map((s) => s.sec)),
    extras: extra.length,
    extraSec: sum(extra.map((s) => s.sec)),
    log,
    ...weekRun(log),
  };
}

/** The next week with a test: { week, away (weeks from now), now (due this week), late (carried over) }. */
export function nextTest(state, today = dayKey()) {
  const st = weekStatus(state, today);
  const open = st.plan.some((x) => x.code === 'TEST' && !x.done);
  if (open) return { week: st.week, away: 0, now: true, late: !!state.program.testDue && !!state.tests.length };
  for (let w = st.week + 1; w < st.week + 16; w++) if (weekDef(w).order.includes('TEST')) return { week: w, away: w - st.week, now: false, late: false };
  return null;
}

/* =================================================================== strength levels */

export const AREAS = [
  { id: 'push', name: 'Push', ladders: ['push_h', 'push_v', 'triceps'] },
  { id: 'pull', name: 'Pull', ladders: ['pull_row', 'pull_load', 'scap', 'biceps'] },
  { id: 'legs', name: 'Legs', ladders: ['squat', 'single_leg', 'glute_ham', 'hinge', 'calves'] },
  { id: 'core', name: 'Core', ladders: ['core_ext', 'core_flex', 'core_lat'] },
  { id: 'engine', name: 'Engine', ladders: ['cond'] },
];

const usableRungs = (ladder, flags) => ladder.rungs.filter((r) => rungDef(ladder, r.r, flags)).map((r) => r.r);
const stepOf = (usable, rung) => Math.max(1, usable.filter((r) => r <= rung).length);

/** The rung each ladder had when it was first trained: { id: rung }. */
export function startRungs(state) {
  const out = {};
  for (const s of state.sessions) {
    for (const x of s.items || []) if (x.ladder && !x.frozen && x.rung && !(x.ladder in out)) out[x.ladder] = x.rung;
    for (const u of s.ups || []) if (!(u.ladder in out)) out[u.ladder] = u.from;
  }
  return out;
}

/** The rung in use today. Without a safe door frame, body rows start at the first table row (as in the sessions). */
function liveState(state, id, st = ladderState(state, id)) {
  const flags = flagsOf(state);
  if (id !== 'pull_row' || flags.doorframe_ok || !flags.table_ok) return st;
  const first = LADDERS[id].rungs.find((r) => r.needs === 'table_ok').r;
  return st.rung >= first ? st : { ...st, rung: first, bonus: 0 };
}

/** Why normal sessions move no level right now: 'back' (easing in after time off), 'light' (light, test or taper week), 'event' (last two weeks before the date) or null. */
export function levelsRest(state, today = dayKey()) {
  const st = weekStatus(state, today);
  return st.reentry ? 'back' : st.light ? 'light' : eventInfo(state, today).freeze ? 'event' : null;
}

/** What it takes to move up: { first, rest, sets, unit, streak, top, cap }. first = first set, rest = the other judged sets. */
export function levelUpNeeds(state, id) {
  const ladder = LADDERS[id];
  const flags = flagsOf(state);
  const st = liveState(state, id);
  const r = rungDef(ladder, st.rung, flags);
  const top = range(ladder, st, flags)[1];
  const up = nextRung(ladder, st.rung, 1, flags);
  const cap = ladder.max_rung_by_phase ? ladder.max_rung_by_phase[phaseOf(state.program.week || 1).id] || 0 : Infinity;
  return {
    first: top,
    rest: r.moves ? top : top - (r.hold_s ? 5 : 2),
    unit: r.moves ? 'intervals' : r.hold_s ? 'sec' : 'reps',
    streak: st.topStreak || 0,
    top: up === st.rung, // nothing harder on this ladder: the range grows instead
    waits: up !== st.rung && up > cap, // the next level opens in a later phase (Engine, one-leg squats, hinges)
  };
}

/** One entry per ladder for the levels list: ladderList() plus where it started and how far it climbed. */
export function levels(state) {
  const flags = flagsOf(state);
  const starts = startRungs(state);
  return ladderList(state).map((x) => {
    const ladder = LADDERS[x.id];
    const usable = usableRungs(ladder, flags);
    const st = liveState(state, x.id);
    const r = rungDef(ladder, st.rung, flags);
    const step = stepOf(usable, st.rung);
    const from = x.id in starts ? stepOf(usable, starts[x.id]) : step;
    // body rows need a door frame or a table that passed its check; until then backpack rows take their place
    const blocked = x.id === 'pull_row' && !flags.doorframe_ok && !flags.table_ok;
    return {
      ...x,
      rung: st.rung,
      step,
      steps: usable.length,
      title: bareTitle(r),
      ex: r.ex || (r.moves ? r.moves[0] : null),
      range: range(ladder, st, flags),
      load: r.load || null,
      perSide: !!r.per_side,
      work: r.moves ? { on: r.work_s, easy: r.easy_s } : null,
      from: Math.min(from, usable.length),
      gained: step - from,
      active: x.active && !blocked,
      blocked,
      opens: ladder.first_used_week || 1,
      stuck: x.active && !blocked && stalled(state, x.id),
    };
  });
}

/** Net levels climbed since day 1, over the ladders in use. */
export const levelsGained = (list) => sum(list.filter((x) => x.active).map((x) => x.gained));

/** All level changes, oldest first: { d, ladder, to, title, load, up, wider }. */
export const levelChanges = (state) => state.sessions.flatMap((s) => (s.ups || []).map((u) => ({ d: s.d, ...u })));

/** The ladder that is closest to a level-up: { id, title, last, missing, needs } or null. missing = reps still to add (5 s count as 1). */
export function closest(state, list = levels(state)) {
  let best = null;
  for (const x of list) {
    if (!x.active || !x.last || !x.last.length || x.unit === 'intervals') continue;
    const n = levelUpNeeds(state, x.id);
    if (n.top || n.waits) continue;
    const last = x.last.slice(0, 3);
    if (last.length < 2) continue;
    const per = n.unit === 'sec' ? 5 : 1;
    const missing = sum(last.map((v, i) => Math.ceil(Math.max(0, (i ? n.rest : n.first) - v) / per)));
    if (!best || missing < best.missing) best = { id: x.id, title: x.title, load: x.load, unit: n.unit, last, missing, needs: n };
  }
  return best;
}

/**
 * Every step of a ladder for its detail sheet: { r, title, load, reps, unit, perSide, variant, state, on }.
 * state: 'done' (climbed), 'below' (under the starting level), 'now', 'next', 'locked' (why = 'table_ok'), 'skipped'.
 */
export function rungList(state, id) {
  const ladder = LADDERS[id];
  const flags = flagsOf(state);
  const now = liveState(state, id).rung;
  const start = startRungs(state)[id] ?? now;
  const reached = {};
  for (const u of levelChanges(state)) if (u.ladder === id && u.up && !u.wider) reached[u.to] = u.d;
  return ladder.rungs.map((raw) => {
    const def = rungDef(ladder, raw.r, flags);
    const r = def || raw;
    let mark = raw.r === now ? 'now' : raw.r > now ? 'next' : raw.r < start ? 'below' : 'done';
    if (!def) mark = raw.skip_if ? 'skipped' : 'locked';
    return {
      r: raw.r,
      title: bareTitle(r),
      load: r.load || null,
      reps: r.moves ? null : r.reps || r.hold_s,
      unit: r.moves ? 'intervals' : r.hold_s ? 'sec' : 'reps',
      perSide: !!r.per_side,
      variant: r.moves ? `${r.moves.length} x ${r.work_s} s on, ${r.easy_s} s easy. Effort ${r.rpe}` : (r.variant || '').replace(/\brung\b/g, 'level'),
      ex: r.ex || (r.moves ? r.moves[0] : null),
      state: mark,
      why: def ? null : raw.needs || raw.skip_if,
      on: raw.r === now || mark === 'done' ? reached[raw.r] || null : null,
    };
  });
}

/** The level below today's, or null: already on the lowest one this equipment allows, or not in use yet. Used for the pain rule "one level lower". */
export function levelBelow(state, id) {
  const saved = state.program.ladders[id];
  const st = ladderState(state, id);
  if (!saved || liveState(state, id).rung !== st.rung) return null;
  const flags = flagsOf(state);
  const down = nextRung(LADDERS[id], st.rung, -1, flags);
  if (down === st.rung || liveState(state, id, { ...st, rung: down }).rung !== down) return null;
  const r = rungDef(LADDERS[id], down, flags);
  return { r: down, title: bareTitle(r), load: r.load || null };
}

/** Go one level down by hand, with the same bookkeeping as the automatic step back. Call inside store.update. */
export function stepDown(state, id) {
  const to = levelBelow(state, id);
  if (!to) return;
  const st = ladderState(state, id);
  const r = rungDef(LADDERS[id], to.r, flagsOf(state));
  const bonus = r.moves ? 0 : widen(r, st.retry.rung === to.r ? st.retry.bonus : 0, 3, 10);
  state.program.ladders[id] = { ...fresh(to.r), exposures: st.exposures, lastUp: st.lastUp, bonus, retry: { rung: to.r, bonus }, steppedBack: true };
}

/** The last n logged sessions of a ladder, newest first: { d, sets, rating, light, rung }. */
export function ladderHistory(state, id, n = 6) {
  const out = [];
  for (let i = state.sessions.length - 1; i >= 0 && out.length < n; i--) {
    const s = state.sessions[i];
    if (LADDERS[id].rungs[0].moves) {
      if (s.engine && s.engine.sets && s.engine.sets.length) out.push({ d: s.d, sets: s.engine.sets, rating: s.engine.rating || null, light: false, rung: null });
      continue;
    }
    const x = (s.items || []).find((y) => y.ladder === id && !y.frozen && !y.swapped && y.sets && y.sets.length);
    if (x) out.push({ d: s.d, sets: x.sets, rating: x.rating || null, light: !!(s.light || s.reduced), rung: x.rung });
  }
  return out;
}

/* =================================================================== fitness tests */

const TESTS = P.test.tests;
/** 'reps' | 'sec' | 'score' for a test id, and the highest score of the scored ones. */
export const testKind = (id) => (id === 'plank_s' || id === 'deep_squat' ? 'sec' : id === 'toe_touch' || id === 'wall_angel' ? 'score' : 'reps');
export const testMax = (id) => {
  const t = TESTS.find((x) => x.id === id);
  if (t.log && t.log.category) return Math.max(...Object.keys(t.log.category).map(Number));
  if (t.log && t.log.seconds) return t.log.seconds[1];
  return typeof t.cap === 'object' ? t.cap.later : t.cap;
};
export const STRENGTH_TESTS = ['pushups', 'chair_squats', 'door_rows', 'plank_s', 'sl_bridge'];
export const MOBILITY_TESTS = ['toe_touch', 'deep_squat', 'wall_angel'];

/** Program week of a stored test result (from the session logged that day), or null. */
export const testWeek = (state, t) => (state.sessions.find((s) => s.code === 'TEST' && s.d === t.d) || {}).week || null;

const CHECKPOINTS = Object.keys(GUIDE.good_progress.weeks)
  .map(Number)
  .sort((a, b) => a - b);

/** The checkpoint week (4, 8 ... 24) to compare the latest test with. After day 1 it is the next one to aim at. */
export function checkpoint(state) {
  const t = state.tests;
  const wk = t.length ? testWeek(state, t[t.length - 1]) || 1 : 1;
  const past = CHECKPOINTS.filter((c) => c <= wk);
  return t.length < 2 || !past.length ? { week: CHECKPOINTS.find((c) => c >= wk) || CHECKPOINTS[0], ahead: true } : { week: past[past.length - 1], ahead: false };
}

/** Typical result at a checkpoint for someone who started at `first`: { lo, hi } | { cap } | null. */
export function typical(id, week, first) {
  const g = (GUIDE.good_progress.weeks[week] || {})[id];
  if (!g || first == null) return null;
  const max = testMax(id);
  if (g === 'cap' || first + g[0] >= max) return { cap: max };
  return { lo: first + g[0], hi: Math.min(max, first + g[1]) };
}

/** First against latest result of every test: { id, first, last, prev, change, n, max, typical }. Tests never done are left out. */
export function testRows(state, ids = [...STRENGTH_TESTS, ...MOBILITY_TESTS]) {
  const cp = checkpoint(state).week;
  return ids
    .map((id) => {
      const have = state.tests.filter((t) => t[id] != null);
      if (!have.length) return null;
      const first = Number(have[0][id]);
      const last = Number(have[have.length - 1][id]);
      return { id, first, last, prev: have.length > 1 ? Number(have[have.length - 2][id]) : null, change: last - first, n: have.length, max: testMax(id), typical: typical(id, cp, first) };
    })
    .filter(Boolean);
}

/** The one test change worth a headline: push-ups first, else the first strength test that went up. */
export function headlineTest(state) {
  const rows = testRows(state, STRENGTH_TESTS);
  if (!rows.length) return null;
  const moved = rows.filter((r) => r.n > 1);
  if (!moved.length) return rows[0];
  return (moved[0].id === 'pushups' && moved[0].change > 0 && moved[0]) || moved.find((r) => r.change > 0) || moved[0];
}

/* =================================================================== body weight and tape */

/**
 * Weight figures. value = 7-day average (or the last weigh-in while there are too few: isAvg false), change = against the first weigh-in,
 * perWeek = pace, way = 'lose' | 'gain' | 'hold' (from the goal), toGo, fast = true when the loss guard applies, why = 'pace' | 'strength' (downs = exercises that stepped back in the last 14 days).
 */
export function weightStats(state, today = dayKey()) {
  const t = trend(state, today);
  const n = t.points.length;
  const first = n ? t.points[0] : null;
  const last = n ? t.points[n - 1] : null;
  const value = t.avg7 ?? (last ? last.kg : null);
  const goal = state.profile.goalKg || null;
  const from = first ? first.kg : state.profile.weightKg;
  const way = !goal || Math.abs(goal - from) < 1 ? 'hold' : goal < from ? 'lose' : 'gain';
  const before = trend(state, addDays(today, -7));
  const drop = (a, b) => (a != null && b != null ? a - b : null);
  const d1 = drop(t.avg7, before.avg7);
  const d2 = drop(before.avg7, before.prevAvg7);
  const limit = 0.01 * (value ?? from); // losing more than 1% of body weight a week costs muscle, whatever the body size
  const pace = d1 != null && d2 != null && d1 < -limit && d2 < -limit;
  const downs = new Set();
  for (const s of state.sessions) if (s.d <= today && diffDays(s.d, today) < 14) for (const u of s.ups || []) if (u.up === false) downs.add(u.ladder);
  const strength = downs.size >= 2 && t.perWeek != null && t.perWeek < -0.15;
  return {
    n,
    points: t.points,
    value,
    isAvg: t.avg7 != null,
    first,
    last,
    change: n > 1 ? value - first.kg : null,
    perWeek: t.perWeek,
    goal,
    way,
    toGo: goal != null && value != null ? value - goal : null,
    limit,
    fast: pace || strength,
    why: pace ? 'pace' : strength ? 'strength' : null,
    downs: downs.size,
  };
}

/** Typical weight and waist change by now (kg, cm; negative = down), from the checkpoint that has been reached. Null before week 4. */
export function typicalBody(state, today = dayKey()) {
  const from = state.program.startDate || (state.weights[0] || {}).d;
  if (!from) return null;
  const wk = Math.floor(diffDays(from, today) / 7);
  const past = CHECKPOINTS.filter((c) => c <= wk);
  if (!past.length) return null;
  const week = past[past.length - 1];
  const g = GUIDE.good_progress.weeks[week];
  return { week, kg: typicalKg(state, g.weight_kg), cm: g.waist_cm };
}

/** The table's weight range (written for an 80 kg start) for this person: scaled by start weight, never past the goal. */
export function typicalKg(state, pair) {
  const start = (state.weights[0] || {}).kg || state.profile.weightKg || 80;
  const k = Math.min(1.8, Math.max(0.6, start / 80));
  const goal = state.profile.goalKg;
  const room = goal && goal < start ? start - goal : Infinity;
  return pair.map((v) => -Math.round(Math.min(room, Math.abs(v) * k) * 2) / 2);
}

export const TAPE = [
  { id: 'waist', name: 'Waist' },
  { id: 'chest', name: 'Chest' },
  { id: 'arm', name: 'Upper arm' },
  { id: 'thigh', name: 'Thigh' },
  { id: 'hips', name: 'Hips' },
];

/** Latest value of every tape measure that was taken: { id, name, first, last, change, n, d }. */
export function tapeRows(state) {
  return TAPE.map((m) => {
    const have = state.measures.filter((x) => x[m.id] > 0);
    if (!have.length) return null;
    const first = have[0];
    const last = have[have.length - 1];
    return { ...m, first: first[m.id], last: last[m.id], change: have.length > 1 ? last[m.id] - first[m.id] : null, n: have.length, d: last.d, since: first.d };
  }).filter(Boolean);
}

/** Save tape values (cm) for a day. values = { waist: 94, chest: null, ... }; an empty day is removed. Call inside store.update. */
export function saveTape(state, k, values) {
  const list = state.measures.filter((x) => x.d !== k);
  const row = { d: k };
  for (const m of TAPE) if (values[m.id] > 0) row[m.id] = Math.round(values[m.id] * 10) / 10;
  if (Object.keys(row).length > 1) list.push(row);
  state.measures = list.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
}

/* =================================================================== chart scales */

/** Round axis ticks inside [lo, hi]: the coarsest step that still gives 3 of them, so 3 to 6 for any span of 1.5 or more. */
export function ticks(lo, hi) {
  let out = [];
  for (const step of [100, 50, 25, 20, 10, 5, 4, 2, 1, 0.5]) {
    const a = Math.ceil(lo / step - 1e-9);
    const b = Math.floor(hi / step + 1e-9);
    out = Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => (a + i) * step);
    if (out.length > 2) break;
  }
  return out;
}

/**
 * Value range for the weight chart, in display units. The goal is included when it is near enough to keep the trend readable;
 * otherwise goalSide says where it lies ('below' | 'above').
 */
export function weightDomain(values, goal, minSpan) {
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  const span = hi - lo;
  const near = Math.max(minSpan, 1.25 * span);
  let goalSide = null;
  if (goal != null) {
    if (goal < lo) goal >= lo - near ? (lo = goal) : (goalSide = 'below');
    else if (goal > hi) goal <= hi + near ? (hi = goal) : (goalSide = 'above');
  }
  const pad = Math.max((hi - lo) * 0.08, (minSpan - (hi - lo)) / 2, minSpan * 0.08);
  return { lo: lo - pad, hi: hi + pad, goalSide };
}

/** Date labels under a chart: month starts for long spans, else a few evenly spaced days. Returns [{ d, month }]. */
export function dateTicks(from, to, max = 6) {
  const days = diffDays(from, to);
  if (days <= 0) return [{ d: from, month: false }];
  if (days < 50) {
    const n = days < 10 ? [3, 2, 1].find((x) => days % x === 0) : 3; // short spans: only evenly spaced days
    return Array.from({ length: n + 1 }, (_, i) => ({ d: addDays(from, Math.round((days * i) / n)), month: false }));
  }
  const out = [];
  const start = parseKey(from);
  for (let i = 1; i < 600; i++) {
    const k = dayKey(new Date(start.getFullYear(), start.getMonth() + i, 1, 12));
    if (k > to) break;
    out.push({ d: k, month: true });
  }
  const every = Math.ceil(out.length / max);
  return out.filter((_, i) => i % every === 0);
}

/* =================================================================== calendar */

/** Weeks of a month as rows of 7 day keys (Sunday first); days outside the month are null. month = 'YYYY-MM'. */
export function monthGrid(month) {
  const first = `${month}-01`;
  const lead = parseKey(first).getDay();
  const [y, m] = month.split('-').map(Number);
  const n = new Date(y, m, 0, 12).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => addDays(first, i))];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}
export const shiftMonth = (month, n) => {
  const [y, m] = month.split('-').map(Number);
  return dayKey(new Date(y, m - 1 + n, 1, 12)).slice(0, 7);
};

/** 'test' | 'train' | 'quick' | 'easy' for a session. */
export const markOf = (s) => (s.code === 'TEST' ? 'test' : s.code === 'QUICK10' ? 'quick' : isCounted(s) ? 'train' : 'easy');

/** Sessions by day: { dayKey: { list, mark, easy } }. mark = the main thing done that day, easy = there was also a stretch or mobility routine. */
export function byDay(state) {
  const out = {};
  const rank = { test: 3, train: 2, quick: 1, easy: 0 };
  for (const s of state.sessions) {
    const o = (out[s.d] = out[s.d] || { list: [], mark: 'easy', easy: false });
    const m = markOf(s);
    o.list.push(s);
    if (rank[m] > rank[o.mark]) o.mark = m;
    if (m === 'easy') o.easy = true;
  }
  return out;
}

/* =================================================================== milestones */

const nth = (list, n) => (list.length >= n ? list[n - 1].d : null);

/** All milestones: { id, icon, name, how, d (day earned or null), have, need }. None of them is about body weight, on purpose. */
export function milestones(state, today = dayKey()) {
  const list = counted(state);
  const log = weekLog(state, today);
  const { best, hits } = weekRun(log);
  const ups = levelChanges(state).filter((u) => u.up && !u.wider);
  const firstOn = (test) => (state.sessions.find(test) || {}).d || null;
  const out = [];
  const add = (id, icon, name, how, d, have, need) => out.push({ id, icon, name, how, d: state.badges[id] || d || null, have: Math.min(have, need), need });

  for (const n of [1, 5, 10, 25, 50, 100]) add(`s${n}`, n === 1 ? 'play' : 'check', n === 1 ? 'Day 1' : `${n} sessions`, n === 1 ? 'Finish your first session.' : `Finish ${n} training sessions.`, nth(list, n), list.length, n);
  for (const n of [1, 10]) add(`up${n}`, 'up', n === 1 ? 'First level-up' : `${n} level-ups`, n === 1 ? 'Move any exercise up one level.' : `Move up ${n} times in total.`, nth(ups, n), ups.length, n);
  const floor = LADDERS.push_h.rungs.find((r) => r.ex === 'pushup').r;
  const onFloor = firstOn((s) => (s.items || []).some((x) => x.ladder === 'push_h' && x.rung >= floor && !x.swapped && x.sets.some((v) => v > 0)));
  add('floor', 'bolt', 'Floor push-ups', 'Do a set of push-ups on the floor in a session.', onFloor, onFloor ? floor : Math.min(floor - 1, ladderState(state, 'push_h').rung), floor);
  for (const n of [1, 4, 12]) add(`w${n}`, 'flame', n === 1 ? 'First week passed' : `${n} weeks in a row`, n === 1 ? 'Do 3 sessions in one training week.' : `Pass ${n} training weeks in a row.`, hits[n], best, n);
  const better = (t) => STRENGTH_TESTS.some((id) => t[id] != null && t[id] > (state.tests.find((x) => x[id] != null) || {})[id]);
  const win = state.tests.find(better);
  add('test', 'target', 'Stronger than day 1', 'Beat one of your day-1 test results.', win && win.d, win ? 1 : 0, 1);
  const back = log.find((w) => w.gap && w.list.length);
  add('back', 'shield', 'Comeback', 'Train again after a week or more off. That counts too.', back && back.start, back ? 1 : 0, 1);
  const week = state.program.week || 1;
  for (const ph of P.phases) {
    const end = ph.weeks[1];
    const j = list.findIndex((s) => (s.week || 1) > end);
    const done = j > 0 ? list[j - 1].d : j < 0 && week > end && list.length ? list[list.length - 1].d : null;
    add(ph.id, 'trophy', `${ph.name} done`, `Finish weeks ${ph.weeks[0]}-${end}.`, done, clampN(week - ph.weeks[0], 0, end - ph.weeks[0] + 1), end - ph.weeks[0] + 1);
  }
  return out;
}

/** Milestones earned but not stored yet: { id: day }. Store them in state.badges. */
export function newBadges(list, state) {
  const out = {};
  for (const b of list) if (b.d && !state.badges[b.id]) out[b.id] = b.d;
  return out;
}

/** The next milestones that can be counted towards, closest first. */
export const upcoming = (list, n = 2) =>
  list
    .filter((b) => !b.d && b.need > 1 && b.have > 0)
    .sort((a, b) => b.have / b.need - a.have / a.need)
    .slice(0, n);
