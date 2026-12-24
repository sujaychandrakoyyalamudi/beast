/* Program engine: progression ladders, program weeks, and building sessions from the templates.
   The rules live in data (js/data/program.js); this file interprets them. */
import { PROGRAM, GUIDE } from '../data/program.js';
import { dayKey, addDays, diffDays, parseKey, weekday } from '../core/dates.js';

const P = PROGRAM;
export const LADDERS = P.ladders;
export const dayNum = (k) => Math.round(parseKey(k).getTime() / 86400000);

/* ============================================================== ladders
   Double progression: reps first, then a harder rung, steered by one effort tap per exercise.
   ladder = one entry of PROGRAM.ladders; st = saved state for that ladder (plain JSON);
   flags = { has_step, table_ok, ... }. */

export const fresh = (rung) => ({ rung, exposures: 0, topStreak: 0, missStreak: 0, lastUp: null, lastSets: null, lastRating: null, bonus: 0, retry: { rung: 0, bonus: 0 }, steppedBack: false });

/** The rung (or its fallback) for this equipment, or null when it is not available. */
export function rungDef(ladder, n, flags) {
  const r = ladder.rungs.find((x) => x.r === n);
  if (ladder === LADDERS.pull_row && n < 5 && flags.table_ok && flags.doorframe_ok === false) return null; // no safe frame: table levels only
  if (!r || (r.skip_if && flags[r.skip_if])) return null;
  if (r.needs && !flags[r.needs]) return r.fallback ? { ...r, ...r.fallback } : null;
  return r;
}

/** Next available rung in that direction, else n. */
export function nextRung(ladder, n, dir, flags) {
  for (let k = n + dir; k >= 1 && k <= ladder.rungs.length; k += dir) if (rungDef(ladder, k, flags)) return k;
  return n;
}

/** Call after an equipment flag changes (for example table_ok turned off). */
export function normalise(ladder, n, flags) {
  if (rungDef(ladder, n, flags)) return n;
  const up = nextRung(ladder, n, 1, flags);
  return up !== n ? up : nextRung(ladder, n, -1, flags);
}

/** [min, top] in reps, seconds, or completed intervals. */
export function range(ladder, st, flags) {
  const r = rungDef(ladder, st.rung, flags);
  if (r.moves) return [r.moves.length - 1, r.moves.length];
  const [min, max] = r.reps || r.hold_s;
  return [min, max + st.bonus];
}

/** Raise the top of a range, never above 20 reps or 90 s. */
export function widen(r, bonus, reps, secs) {
  return r.hold_s ? Math.min(bonus + secs, Math.max(0, 90 - r.hold_s[1])) : Math.min(bonus + reps, Math.max(0, 20 - r.reps[1]));
}

/** The number to beat in set i (0 = first set). */
export function goal(ladder, st, flags, week, i) {
  const [min, top] = range(ladder, st, flags);
  const mid = Math.round((min + top) / 2);
  const hold = !!rungDef(ladder, st.rung, flags).hold_s;
  const last = st.lastSets ? st.lastSets[Math.min(i, st.lastSets.length - 1)] : min;
  // easy days: 2 reps (10 s) less than last time, never above mid-range
  if (week.light || week.reduced) return Math.max(Math.ceil(min / 2), Math.min(mid, last - (hold ? 10 : 2)));
  if (!st.lastSets) return st.steppedBack ? mid : min;
  const add = { easy: hold ? 10 : 3, solid: hold ? 5 : 1, hard: 0 }[st.lastRating];
  return Math.max(min, Math.min(top, last + add));
}

/**
 * log = { sets: [n, n, ...], rating: 'easy'|'solid'|'hard', day: integer day number }. Per-side work: log the weaker side.
 * week = { light, reduced, eventFreeze, phase }. light = light, test or taper week; reduced = readiness, re-entry or Quick 10 session.
 */
export function applyResult(ladder, st, log, flags, week) {
  if (week.light || week.reduced) return st; // these sessions never move a ladder
  const r = rungDef(ladder, st.rung, flags);
  const [min, top] = range(ladder, st, flags);
  const judged = log.sets.slice(0, 3);
  const worst = Math.min(...judged); // a 4th set is bonus work and never blocks a level-up
  const slack = r.moves ? 0 : r.hold_s ? 5 : 2; // later sets may be this far below the top
  const enough = !!r.moves || judged.length >= 2;
  const hitTop = enough && log.rating !== 'hard' && judged[0] >= top && worst >= top - slack;
  const missed = log.rating === 'hard' && worst < min;
  const calibrating = st.exposures < 3; // first 3 exposures of this ladder
  const s = {
    ...st,
    exposures: st.exposures + 1,
    lastSets: log.sets,
    lastRating: log.rating,
    steppedBack: false,
    topStreak: hitTop ? st.topStreak + 1 : 0,
    missStreak: missed ? st.missStreak + 1 : 0,
  };
  // a week between level-ups, except while the first sessions find the level; added weight always waits the week
  const spaced = (calibrating && !r.load) || st.lastUp === null || log.day - st.lastUp >= 7;
  if (hitTop && spaced && !week.eventFreeze && (log.rating === 'easy' || s.topStreak >= 2)) {
    let up = nextRung(ladder, st.rung, 1, flags);
    if (ladder.fast_start && calibrating && log.rating === 'easy') up = nextRung(ladder, up, 1, flags);
    const cap = ladder.max_rung_by_phase ? ladder.max_rung_by_phase[week.phase] : Infinity;
    if (up !== st.rung && up <= cap) return { ...fresh(up), exposures: s.exposures, lastUp: log.day, retry: st.retry };
    if (up === st.rung && !r.moves) return { ...s, topStreak: 0, bonus: widen(r, st.bonus, 2, 10) }; // top of the ladder
    return s;
  }
  if (missed && (calibrating || s.missStreak >= 2)) {
    const down = nextRung(ladder, st.rung, -1, flags);
    const d = rungDef(ladder, down, flags);
    if (down === st.rung) return { ...s, missStreak: 0 }; // already on the lowest rung
    const bonus = d.moves ? 0 : widen(d, st.retry.rung === down ? st.retry.bonus : 0, 3, 10);
    return { ...fresh(down), exposures: s.exposures, lastUp: st.lastUp, bonus, retry: { rung: down, bonus }, steppedBack: true };
  }
  return s;
}

/**
 * One bag cannot hold two weights. items = [{ ladder, st }, ...] of one block; bags = 1, or 2 with a second bag.
 * Returns [{ rung, frozen }, ...]. frozen: today do this rung without weight, to the top of its range; its ladder does not move.
 */
export function bagPlan(items, flags, bags) {
  const kg = (ladder, n) => {
    const l = rungDef(ladder, n, flags).load;
    return l && !l.each_hand ? l.kg : 0;
  };
  const always = (x) => x.ladder.rungs.every((r) => r.load); // rows and curls have no rung without weight, so they come first
  const want = items.map((x) => kg(x.ladder, x.st.rung));
  const order = items
    .map((x, i) => i)
    .filter((i) => want[i])
    .sort((a, b) => always(items[b]) - always(items[a]) || want[b] - want[a]);
  const packed = [...new Set(order.map((i) => want[i]))].slice(0, bags);
  return items.map((x, i) => {
    if (!want[i] || always(x) || packed.includes(want[i])) return { rung: x.st.rung, frozen: false };
    let n = x.st.rung;
    while (kg(x.ladder, n)) n = nextRung(x.ladder, n, -1, flags);
    return { rung: n, frozen: true };
  });
}

/** Rung title without the weight ("Backpack row 7 kg" -> "Backpack row"): the UI adds the load in the user's unit. */
export const bareTitle = (r) => (r.load ? r.title.replace(/\s+\d+(\.\d+)?\s*kg$/i, '') : r.title);

/* ================================================================ state */

export function flagsOf(state) {
  const f = state.program.flags || {};
  const eq = state.profile.equipment || {};
  return { has_step: !!eq.step, table_ok: !!f.table_ok, doorframe_ok: !!f.doorframe_ok, second_bag: !!f.second_bag };
}

function mapRung(id, results) {
  const m = P.mapping[id];
  if (!m) return 1;
  if (m.fixed) return m.fixed;
  const v = Number(results[m.from]) || 0;
  let rung = 1;
  for (const [lo, r] of m.steps) if (v >= lo) rung = r;
  return rung;
}

/** Saved ladder state for an id, valid for today's equipment (never null). */
export function ladderState(state, id) {
  const flags = flagsOf(state);
  const saved = state.program.ladders[id];
  let st = saved ? { ...fresh(saved.rung), ...saved } : fresh(mapRung(id, {}));
  // No safe door frame but a checked table: body rows live on the table levels (5 and up). Building a session,
  // finishing it and listing the levels must all see the same level, so the rule sits here.
  if (id === 'pull_row' && !flags.doorframe_ok && flags.table_ok && st.rung < 5) st = { ...fresh(5), exposures: st.exposures, lastUp: st.lastUp };
  const n = normalise(LADDERS[id], st.rung, flags);
  return n === st.rung ? st : { ...fresh(n), exposures: st.exposures, lastUp: st.lastUp };
}

/** False when a ladder cannot be trained with today's equipment (body rows with neither door frame nor table). */
const usableNow = (id, flags) => !(id === 'pull_row' && !flags.doorframe_ok && !flags.table_ok);

/** Turn test results into rungs. A retest can raise a rung, never lower it (unless allowLower: after 4+ weeks off). */
export function applyTest(state, results, { allowLower = false, today = dayKey() } = {}) {
  const p = state.program;
  const flags = flagsOf(state);
  for (const id of Object.keys(LADDERS)) {
    const mapped = normalise(LADDERS[id], mapRung(id, results), flags);
    const cur = p.ladders[id];
    if (!cur) p.ladders[id] = fresh(mapped);
    else if (P.mapping[id]?.fixed || results[P.mapping[id]?.from] == null) continue; // not tested today: keep the level
    else if (mapped > cur.rung || (allowLower && mapped < cur.rung)) p.ladders[id] = { ...fresh(mapped), exposures: cur.exposures || 0, lastUp: dayNum(today) };
  }
}

/** One line per ladder for the UI. */
export function ladderList(state) {
  const flags = flagsOf(state);
  const w = tplWeek(state.program.week || 1);
  return Object.keys(LADDERS).map((id) => {
    const ladder = LADDERS[id];
    const st = ladderState(state, id);
    const r = rungDef(ladder, st.rung, flags);
    const usable = ladder.rungs.filter((x) => rungDef(ladder, x.r, flags)).map((x) => x.r);
    return {
      id,
      name: ladder.name,
      rung: st.rung,
      step: usable.indexOf(st.rung) + 1,
      steps: usable.length,
      title: bareTitle(r),
      ex: r.ex || (r.moves ? r.moves[0] : null),
      unit: r.moves ? 'intervals' : r.hold_s ? 'sec' : 'reps',
      range: range(ladder, st, flags),
      last: st.lastSets,
      tried: st.exposures,
      active: (ladder.first_used_week || 1) <= w && usableNow(id, flags),
      load: r.load || null,
      perSide: !!r.per_side,
    };
  });
}

/** True when a ladder has had 6 counted sessions without a level-up or a higher rep total. */
export function stalled(state, id) {
  const hist = [];
  for (let i = state.sessions.length - 1; i >= 0 && hist.length < 6; i--) {
    const it = (state.sessions[i].items || []).find((x) => x.ladder === id && !x.frozen && !x.swapped && x.sets && x.sets.length);
    if (it && !state.sessions[i].light && !state.sessions[i].reduced) hist.push(it);
  }
  if (hist.length < 6) return false;
  const sum = (x) => x.sets.reduce((a, b) => a + b, 0);
  const oldest = hist[hist.length - 1];
  return hist.every((x) => x.rung === oldest.rung) && hist.slice(0, -1).every((x) => sum(x) <= sum(oldest));
}

/* ================================================================ weeks */

const LAST = P.weeks.length; // 26

/** Template week (1..26) for a program week counter. After the last week: one light week, then weeks 13-20 on repeat. */
export function tplWeek(w) {
  if (w <= LAST) return Math.max(1, w);
  if (w === LAST + 1) return 24;
  return 13 + ((w - LAST - 2) % 8);
}

export function weekDef(w) {
  const def = P.weeks[tplWeek(w) - 1];
  if (w === LAST + 1) return { ...def, order: ['A', 'B'], optional: ['FLEX'], headline: 'Easy week. Two light sessions and walking.' };
  if (w > LAST + 1) return { ...def, headline: def.type === 'light' ? 'Light week, then the test.' : 'Keep building. Beat last time by one rep.' };
  return def;
}

export const phaseOf = (w) => P.phases.find((ph) => ph.id === weekDef(w).phase);

/** Calendar rules around the user's own event date (profile.goalDate), if there is one. */
export function eventInfo(state, today = dayKey()) {
  const d = state.profile.goalDate;
  if (!d) return { days: null, freeze: false, noTest: false, lightOnly: false, isDay: false };
  const days = diffDays(today, d);
  return { days, freeze: days >= 0 && days <= 14, noTest: days >= 0 && days <= 7, lightOnly: days >= 1 && days <= 4, isDay: days === 0 };
}

const counts = (code) => !!P.credits[code];

/** Day key of the most recent session that counts as training. */
export function lastTraining(state) {
  for (let i = state.sessions.length - 1; i >= 0; i--) if (counts(state.sessions[i].code)) return state.sessions[i].d;
  return null;
}

/** Everything the UI needs to know about the current program week. */
export function weekStatus(state, today = dayKey()) {
  const p = state.program;
  const w = p.week || 1;
  const def = weekDef(w);
  const ev = eventInfo(state, today);
  const start = p.startDate ? p.weekStart : null;
  const end = start ? addDays(start, 7) : null;
  const done = start ? state.sessions.filter((s) => s.d >= start && s.d < end) : [];
  let credits = 0;
  let core = 0;
  let extra = 0;
  for (const s of done) {
    if (P.core_sessions.includes(s.code)) {
      core++;
      credits++;
    } else if (s.code === 'D' || s.code === 'QUICK10') {
      if (extra < P.pass_week.build_week.max_credits_from_D_and_QUICK10) credits++;
      extra++;
    }
  }
  const light = def.type !== 'build';
  const repeat = (p.attempt || 1) > 1;
  let order = def.order.slice();
  if ((state.profile.daysPerWeek || 3) < 4 && def.optional.includes('D')) order = order.filter((c) => c !== 'D');
  const didTest = done.some((s) => s.code === 'TEST');
  // week 1 opens with the day-1 test in place of A; when week 1 is repeated, A comes back
  if (order.includes('TEST') && def.type === 'build' && state.tests.length && !didTest && !p.testDue) order = order.map((c) => (c === 'TEST' ? 'A' : c));
  if ((p.testDue || didTest) && !order.includes('TEST')) {
    // a missed test leads the week and takes the place of A
    const i = order.indexOf('A');
    if (i >= 0) order.splice(i, 1);
    order.unshift('TEST');
  }
  if (ev.noTest && !didTest) order = order.filter((c) => c !== 'TEST');
  const need = light ? Math.min(P.pass_week.light_week.min_credits, order.length) : repeat ? P.pass_week.repeated_week.min_core : P.pass_week.build_week.min_credits;
  const passed = light ? credits >= need : repeat ? core >= need : credits >= need && core >= P.pass_week.build_week.min_core;
  const left = done.map((s) => s.code);
  const plan = order.map((code) => {
    const i = left.indexOf(code);
    if (i >= 0) left.splice(i, 1);
    return { code, done: i >= 0 };
  });
  let next = plan.find((x) => !x.done)?.code || null;
  // the day after a full-body session, the shorter 4th session goes first when it is still open this week
  const yesterday = addDays(today, -1);
  if (next && P.core_sessions.includes(next) && plan.some((x) => x.code === 'D' && !x.done) && state.sessions.some((s) => s.d === yesterday && P.core_sessions.includes(s.code))) next = 'D';
  if (next && ev.lightOnly && !['A', 'B'].includes(next)) {
    // last days before the event: only light A or B
    const lastCore = [...state.sessions].reverse().find((s) => s.code === 'A' || s.code === 'B');
    next = lastCore && lastCore.code === 'A' ? 'B' : 'A';
  }
  const dayInWeek = start ? Math.max(0, diffDays(start, today)) : 0;
  return {
    started: !!p.startDate,
    week: w,
    tpl: tplWeek(w),
    looping: w > LAST,
    def,
    phase: phaseOf(w),
    light,
    attempt: p.attempt || 1,
    start,
    done,
    credits: Math.min(repeat && !light ? core : credits, need),
    need,
    core,
    passed,
    plan,
    next,
    extras: left,
    dayInWeek,
    daysLeft: Math.max(1, 7 - dayInWeek),
    event: ev,
    reentry: (p.reentry || 0) > 0 || !!p.reentryWeek,
  };
}

/** Day 1: the first finished session starts the clock. */
export function startProgram(state, today = dayKey()) {
  const p = state.program;
  p.startDate = today;
  p.weekStart = today;
  p.week = 1;
  p.attempt = 1;
  p.testDue = false;
}

function stepAllDown(state) {
  const p = state.program;
  const flags = flagsOf(state);
  for (const id of Object.keys(p.ladders)) {
    const cur = ladderState(state, id);
    const down = nextRung(LADDERS[id], cur.rung, -1, flags);
    if (down !== cur.rung) p.ladders[id] = { ...fresh(down), exposures: cur.exposures, lastUp: cur.lastUp, steppedBack: true };
  }
}

/**
 * Move the 7-day window forward when it has ended, and apply the time-off rules.
 * Call inside store.update at every start and when the date changes. Returns true when something changed.
 */
export function rollWeek(state, today = dayKey()) {
  const p = state.program;
  if (!p.startDate || !p.weekStart) return false;
  let changed = false;
  for (let guard = 0; diffDays(p.weekStart, today) >= 7 && guard < 600; guard++) {
    const st = weekStatus(state, addDays(p.weekStart, 6));
    const wantedTest = st.plan.some((x) => x.code === 'TEST');
    const didTest = st.done.some((s) => s.code === 'TEST');
    if (p.reentryWeek) p.reentryWeek = false; // a re-entry week never moves the program on
    else if (st.def.type !== 'build' || st.passed) {
      p.week = (p.week || 1) + 1;
      p.attempt = 1;
    } else p.attempt = (p.attempt || 1) + 1;
    if (wantedTest && !didTest) p.testDue = true; // it leads the next week
    p.weekStart = addDays(p.weekStart, 7);
    changed = true;
  }
  const last = lastTraining(state);
  if (last) {
    const off = diffDays(last, today);
    const level = off >= 56 ? 4 : off >= 28 ? 3 : off >= 14 ? 2 : off >= 7 ? 1 : 0;
    if (level) {
      if (p.weekStart !== today) {
        p.weekStart = today; // the week restarts on the day you come back
        changed = true;
      }
      const prev = p.brk && p.brk.last === last ? p.brk.level : 0;
      if (level > prev) {
        if (prev < 1) p.reentry = 2; // 7-13 days: two shorter sessions, ladders frozen
        if (level >= 2 && prev < 2) {
          stepAllDown(state); // 14-27 days: every ladder one rung down, one re-entry week
          p.reentry = 0;
          p.reentryWeek = true;
        }
        if (level >= 3 && prev < 3) {
          p.testDue = true; // 28+ days: a gentle test, one easy week, then the phase starts over
          p.retestLower = true;
          p.reentry = 0;
          p.reentryWeek = true;
          const ph = phaseOf(p.week);
          if (p.week <= LAST) p.week = ph.weeks[0];
          else if (p.week > LAST + 1) p.week -= tplWeek(p.week) - ph.weeks[0];
          p.attempt = 1;
        }
        if (level >= 4 && prev < 4) {
          p.week = 1; // 8+ weeks: the whole program starts over
          p.attempt = 1;
        }
        p.brk = { last, level };
        changed = true;
      }
      if (level >= 2 && !p.reentryWeek) {
        p.reentryWeek = true; // opened earlier in the break without training: the easy week still comes first
        changed = true;
      }
    }
  }
  return changed;
}

/** What to offer today: 'start' | 'done' | 'event' | 'weekdone' | 'rest' | 'train' | 'optional'. */
export function todayPlan(state, today = dayKey()) {
  const st = weekStatus(state, today);
  const trainedOn = (k) => state.sessions.some((s) => s.d === k && counts(s.code));
  const y1 = trainedOn(addDays(today, -1));
  const y2 = trainedOn(addDays(today, -2));
  const remaining = st.plan.filter((x) => !x.done).length;
  const days = state.profile.trainDays || [];
  const isTrainDay = days.includes(weekday(today));
  let daysAfter = 0; // chosen training days still to come in this program week
  for (let i = 1; i < st.daysLeft; i++) if (days.includes(weekday(addDays(today, i)))) daysAfter++;
  // behind: the chosen days that are left cannot hold what is open, so any day is a training day
  const behind = remaining > (isTrainDay ? 1 : 0) + daysAfter;
  // Two full-body sessions on back-to-back days: when the chosen days still to come can hold what is open, rest today.
  const core = (c) => P.core_sessions.includes(c);
  const coreYesterday = state.sessions.some((s) => s.d === addDays(today, -1) && core(s.code));
  const spare = coreYesterday && core(st.next) && daysAfter >= remaining;
  let kind;
  if (!st.started) kind = 'start';
  else if (trainedOn(today)) kind = 'done';
  else if (st.event.isDay) kind = 'event';
  else if (!st.next) kind = 'weekdone';
  else if (y1 && y2) kind = 'rest';
  else if (behind || (isTrainDay && !spare)) kind = 'train';
  else kind = y1 ? 'rest' : 'optional';
  return { kind, status: st, code: st.next, trainedYesterday: y1, twoInARow: y1 && y2, behind, remaining };
}

/* ====================================================== session building */

const routineOf = (id) => {
  const r = P.routines[id];
  return { id, name: r ? r.name : '', gap: r ? (r.gap_s ?? 5) : 5, steps: r ? r.steps || [] : [] };
};

const lightWeekOf = (phase) => {
  const ws = P.weeks.filter((w) => w.phase === phase.id && w.type === 'light');
  return ws.length ? ws[0].w : phase.weeks[1];
};

function roundsFor(tpl, tw) {
  if (tpl.rounds[tw]) return tpl.rounds[tw];
  const keys = Object.keys(tpl.rounds)
    .map(Number)
    .sort((a, b) => a - b);
  const lower = keys.filter((k) => k <= tw);
  return tpl.rounds[lower.length ? lower[lower.length - 1] : keys[0]];
}

/** Which ladder fills a slot today (rows move to the backpack when there is no safe door frame). */
function slotFor(state, id) {
  const flags = flagsOf(state);
  if (!usableNow(id, flags)) return { id: 'pull_load', st: ladderState(state, 'pull_load') }; // the backpack row stands in
  return { id, st: ladderState(state, id) };
}

function ladderItem(key, slot, st, frozen, week, sets, leave, flags) {
  const ladder = LADDERS[slot.id];
  const r = rungDef(ladder, st.rung, flags);
  const rg = range(ladder, st, flags);
  const easyDay = week.light || week.reduced;
  return {
    key,
    ladder: slot.id,
    name: ladder.name,
    frozen,
    ex: r.ex,
    title: bareTitle(r),
    variant: r.variant || '',
    unit: r.hold_s ? 'sec' : 'reps',
    range: rg,
    goals: Array.from({ length: sets }, (_, i) => (frozen && !easyDay ? rg[1] : goal(ladder, st, flags, week, i))),
    perSide: !!r.per_side,
    tempo: r.tempo || null,
    secPerRep: r.sec_per_rep || null,
    load: r.load || null,
    last: frozen ? null : st.lastSets,
    rung: st.rung,
    rungs: ladder.rungs.length,
    leave: Math.max(leave, P.leave_floor[slot.id] || 0),
  };
}

function fixedItem(it, key, sets, leave) {
  const sec = it.hold_s ?? it.s;
  const isReps = it.reps != null;
  const n = isReps ? it.reps : sec;
  return {
    key,
    ladder: null,
    name: '',
    frozen: true,
    ex: it.ex,
    title: '',
    variant: it.note || '',
    unit: isReps ? 'reps' : 'sec',
    range: [n, n],
    goals: Array(sets).fill(n),
    perSide: !!it.per_side,
    tempo: it.tempo || null,
    secPerRep: it.sec_per_rep || null,
    load: it.load || null,
    last: null,
    leave,
  };
}

function resolveItems(state, items, week, sets, leave, bi) {
  const flags = flagsOf(state);
  const slots = items.map((it) => (typeof it === 'string' ? slotFor(state, it) : null));
  const lad = slots.filter(Boolean);
  const plan = bagPlan(
    lad.map((s) => ({ ladder: LADDERS[s.id], st: s.st })),
    flags,
    flags.second_bag ? 2 : 1,
  );
  let j = 0;
  return items.map((it, i) => {
    const key = `b${bi}i${i}`;
    if (!slots[i]) return fixedItem(it, key, sets, leave);
    const pl = plan[j++];
    return ladderItem(key, slots[i], pl.frozen ? fresh(pl.rung) : slots[i].st, pl.frozen, week, sets, leave, flags);
  });
}

const repSeconds = (it) => it.secPerRep || (it.tempo ? it.tempo.reduce((a, b) => a + b, 0) : 3);

/** Seconds one set takes at its goal. */
export function setSeconds(it, n) {
  const sides = it.perSide ? 2 : 1;
  return (it.unit === 'sec' ? n : n * repSeconds(it)) * sides + (it.perSide ? 5 : 0);
}

const routineSeconds = (r) => r.steps.reduce((t, s) => t + (s.s + r.gap) * (s.per_side ? 2 : 1) * (s.sets || 1), 0);

/** Estimated minutes for a built session. */
export function estimateMin(s) {
  let t = 0;
  if (s.warmup) t += routineSeconds(s.warmup);
  for (const b of s.blocks || []) {
    for (let r = 0; r < b.rounds; r++) {
      b.items.forEach((it, i) => {
        t += setSeconds(it, it.goals[Math.min(r, it.goals.length - 1)]);
        if (i < b.items.length - 1) t += b.restBetween;
      });
      if (r < b.rounds - 1) t += b.restAfter;
    }
    t += 30;
  }
  if (s.finisher) t += s.finisher.sets * s.finisher.moves.length * (s.finisher.work + s.finisher.easy) + (s.finisher.sets - 1) * s.finisher.restBetweenSets + 30;
  if (s.tests) for (const x of s.tests) t += (x.budget_s || 45) + (x.rest_s || 0) + 20;
  if (s.cooldown) t += routineSeconds(s.cooldown);
  return Math.max(1, Math.round(t / 60));
}

const sessionTitle = (phaseId, code) => (P.sessions[phaseId][code] || P.sessions[phaseId].A).title;

/** Short label for a session code in the current phase. */
export function codeName(state, code) {
  if (code === 'TEST') return state.tests.length ? 'Test day' : 'Day 1: find your level';
  if (code === 'FLEX') return P.routines.flex_long.name;
  if (code === 'PRIMER') return 'Event-day primer';
  if (code === 'QUICK10') return 'Quick 10';
  if (code === 'RESET10') return 'Reset 10';
  if (code === 'ACTIVE_RECOVERY') return P.routines.active_recovery.name;
  const ph = phaseOf(state.program.week || 1);
  return P.sessions[ph.id][code] ? sessionTitle(ph.id, code) : code;
}

/**
 * Build a strength session (A, B, C or D) for the current program week.
 * opts.mode: 'full' | 'easier' (readiness: one round less, one more rep left) | 'comeback' (after illness: half the rounds).
 */
export function buildSession(state, code, opts = {}) {
  const p = state.program;
  const today = opts.today || dayKey();
  const st = weekStatus(state, today);
  const { def, phase, event: ev } = st;
  const flags = flagsOf(state);
  const tplSet = P.sessions[phase.id];
  const real = tplSet[code] ? code : 'A';
  const tpl = tplSet[real];
  const mode = opts.mode || 'full';
  const short2 = (p.reentry || 0) > 0; // 7-13 days off
  const backWeek = !!p.reentryWeek; // 14 or more days off
  const lightDay = st.light || ev.lightOnly;
  const reduced = mode !== 'full' || short2 || backWeek;
  const tw = ev.lightOnly && !st.light ? lightWeekOf(phase) : st.tpl;
  let rounds = roundsFor(tpl, tw).slice();
  if (mode === 'comeback') rounds = rounds.map((n) => Math.max(1, Math.ceil(n / 2)));
  else if (mode === 'easier' || short2) rounds = rounds.map((n) => Math.max(1, n - 1));
  if (backWeek) rounds = rounds.map((n) => Math.min(n, 2));
  let leave = def.leave + (mode === 'easier' ? 1 : 0);
  if (mode === 'comeback' || backWeek) leave = Math.max(leave, 4);
  const week = { light: lightDay, reduced, eventFreeze: ev.freeze, phase: phase.id };
  const blocks = tpl.blocks.map((b, bi) => {
    const n = rounds[bi] ?? rounds[rounds.length - 1] ?? 2;
    return { type: b.type, rounds: n, restBetween: b.rest_between_s, restAfter: b.rest_after_s, items: resolveItems(state, b.items, week, n, leave, bi) };
  });
  const notes = [];
  let finisher = null;
  const f = tpl.finisher;
  if (f && f.weeks.includes(tw) && !lightDay && !reduced) {
    const gapOk = !p.lastEngine || (opts.now || Date.now()) - p.lastEngine >= P.spacing.engine_gap_h * 3600e3;
    if (gapOk) {
      const cst = ladderState(state, f.slot);
      const r = rungDef(LADDERS[f.slot], cst.rung, flags);
      finisher = { ladder: f.slot, title: r.title, sets: f.sets, restBetweenSets: f.rest_between_sets_s || 90, work: r.work_s, easy: r.easy_s, moves: r.moves, rpe: r.rpe, rung: cst.rung };
    } else notes.push('No Engine set today: the last one was less than 40 hours ago. Add an easy 15-minute walk instead.');
  }
  if (lightDay) notes.push('Light day: fewer sets and 2 reps less than last time. Levels do not change today.');
  else if (mode === 'easier') notes.push('Easier version: one round less and one more rep left in the tank. Full credit, levels stay as they are.');
  else if (mode === 'comeback') notes.push('Comeback session: half the rounds, stop with 4 reps left, no Engine.');
  else if (backWeek) notes.push('Re-entry week: at most 2 rounds per block, stop with 4 reps left, no Engine.');
  else if (short2) notes.push('Welcome back: one round less today. Levels stay as they are.');
  if (ev.freeze && !lightDay) notes.push('Your event is close: no level-ups and nothing new from here.');
  // rehearsal: the first block's first two moves, one rung easier when they are bodyweight moves
  const rehearsal = (blocks[0] ? blocks[0].items.slice(0, 2) : []).map((it) => {
    let ex = it.ex;
    let title = it.title;
    if (it.ladder && !it.load) {
      const ladder = LADDERS[it.ladder];
      const d = rungDef(ladder, nextRung(ladder, it.rung, -1, flags), flags);
      if (d && d.ex) {
        ex = d.ex;
        title = bareTitle(d);
      }
    }
    return { ex, title, perSide: it.perSide, load: it.load };
  });
  const bags = [];
  blocks.forEach((b, bi) => {
    const loads = b.items.filter((it) => it.load).map((it) => ({ title: it.title || it.ex, kg: it.load.kg, lb: it.load.lb, eachHand: !!it.load.each_hand }));
    if (loads.length) bags.push({ block: bi + 1, loads });
  });
  const session = {
    kind: 'strength',
    code: real,
    title: tpl.title,
    week: p.week || 1,
    tpl: tw,
    phase: phase.id,
    light: lightDay,
    reduced,
    mode,
    freeze: ev.freeze,
    leave,
    notes,
    bags,
    warmup: routineOf(tpl.warmup),
    rehearsal,
    blocks,
    finisher,
    cooldown: routineOf(tpl.cooldown),
  };
  session.estMin = estimateMin(session);
  return session;
}

/** The day-1 test and the retests. */
export function buildTest(state) {
  const t = P.test;
  const flags = flagsOf(state);
  const first = !state.tests.length;
  const session = {
    kind: 'test',
    code: 'TEST',
    title: first ? 'Day 1: find your level' : 'Test day',
    week: state.program.week || 1,
    phase: phaseOf(state.program.week || 1).id,
    first,
    light: true,
    before: t.before,
    howHard: first || state.program.retestLower ? 'Stop each test with 1-2 clean reps left.' : 'Go to your last clean rep, never past it.',
    stopIf: t.stop_all_tests_if,
    warmup: routineOf(t.warmup),
    rehearsal: (t.rehearsal || []).map((x) => ({ ex: x.ex, title: x.note || '', reps: x.reps })),
    tests: t.tests
      .filter((x) => x.id !== 'door_rows' || flags.doorframe_ok)
      .map((x) => ({ ...x, cap: x.cap && typeof x.cap === 'object' ? (first || state.program.retestLower ? x.cap.day_1 : x.cap.later) : x.cap })),
    cooldown: routineOf(t.cooldown),
  };
  session.estMin = estimateMin(session);
  return session;
}

const ROUTINE_CODES = { flex_long: 'FLEX', active_recovery: 'ACTIVE_RECOVERY', kegel_set: 'KEGEL' };

/** A routine (desk reset, mobility flow, wind-down ...) as a session. */
export function buildRoutine(state, id) {
  const r = P.routines[id];
  const session = { kind: 'routine', code: ROUTINE_CODES[id] || id.toUpperCase(), routine: id, title: r.name, group: r.kind, gap: r.gap_s ?? 5, steps: r.steps || [] };
  if (id === 'kegel_set') {
    const ph = phaseOf(state.program.week || 1).id;
    session.kegel = r.by_phase[ph] || r.by_phase.P3_onward;
    session.dose = r.dose;
    session.estMin = Math.max(1, Math.round((session.kegel.slow * (session.kegel.hold_s + session.kegel.relax_s) + session.kegel.quick * 2 + 10) / 60));
  } else session.estMin = Math.max(1, Math.round(routineSeconds({ steps: session.steps, gap: session.gap }) / 60));
  return session;
}

/** The indoor swap for a brisk walk (heat, rain, dark): marching rounds at home. */
export function buildIndoorWalk() {
  const sw = GUIDE.indoor_swap;
  const steps = [];
  for (let i = 0; i < sw.rounds; i++) steps.push(...sw.steps);
  return { kind: 'routine', code: 'INDOOR_WALK', routine: 'indoor_walk', title: 'Indoor walk', group: 'walk', gap: 5, steps, estMin: sw.counts_as_brisk_min, briskMin: sw.counts_as_brisk_min };
}

/** Routines the user can start on their own, in display order. */
export const ROUTINES = ['morning_flow', 'desk_neck', 'desk_hips', 'desk_energy', 'evening_winddown', 'flex_long', 'active_recovery', 'kegel_set'];
export const Q10_IDS = P.quick10.rules.rotation;

/** Next Quick 10 in the rotation. */
export const nextQuick = (state) => Q10_IDS[(state.program.q10 || 0) % Q10_IDS.length];

/** A Quick 10 session (an id from Q10_IDS, or 'q10_reset'). */
export function buildQuick(state, id) {
  const q = P.quick10[id];
  const flags = flagsOf(state);
  const stations = (q.stations || []).map((s) => {
    if (s.ex === 'doorframe-row' && !flags.doorframe_ok) return { ex: 'backpack-row', title: '', note: 'light bag, 15 s each side' }; // no checked frame
    if (!s.slot) return { ex: s.ex, title: '', note: s.note || '' };
    const slot = slotFor(state, s.slot);
    const ladder = LADDERS[slot.id];
    let n = slot.st.rung;
    for (let i = 0; i < Math.abs(s.rung_offset || 0); i++) n = nextRung(ladder, n, Math.sign(s.rung_offset), flags);
    const r = rungDef(ladder, n, flags);
    return { ex: r.ex, title: bareTitle(r), note: r.variant || '', load: r.load || null };
  });
  return {
    kind: 'quick',
    code: id === 'q10_reset' ? 'RESET10' : 'QUICK10',
    quick: id,
    title: q.name,
    note: q.note || '',
    estMin: 10,
    gap: q.gap_s ?? 5,
    warmup: q.warmup || [],
    rounds: q.rounds || 0,
    work: q.work_s || 30,
    change: q.change_s || 10,
    stations,
    steps: q.steps || [],
    cooldown: q.cooldown || [],
  };
}

/** Event-day primer: three easy rounds, nothing counted. */
export function buildPrimer(state) {
  const pr = P.primer;
  const flags = flagsOf(state);
  const items = pr.items.map((it, i) => {
    const key = `b0i${i}`;
    if (!it.slot) return fixedItem(it, key, pr.rounds, 5);
    const slot = slotFor(state, it.slot);
    const ladder = LADDERS[slot.id];
    let n = slot.st.rung;
    for (let k = 0; k < Math.abs(it.rung_offset || 0); k++) n = nextRung(ladder, n, Math.sign(it.rung_offset), flags);
    const x = ladderItem(key, slot, fresh(n), true, { light: true }, pr.rounds, 5, flags);
    return { ...x, range: [it.reps, it.reps], goals: Array(pr.rounds).fill(it.reps), leave: 5 };
  });
  const session = {
    kind: 'strength',
    code: 'PRIMER',
    title: 'Event-day primer',
    week: state.program.week || 1,
    tpl: tplWeek(state.program.week || 1),
    phase: phaseOf(state.program.week || 1).id,
    light: true,
    reduced: true,
    mode: 'full',
    freeze: true,
    leave: 5,
    notes: [pr.note],
    bags: [],
    warmup: routineOf(pr.warmup),
    rehearsal: [],
    blocks: [{ type: 'circuit', rounds: pr.rounds, restBetween: pr.rest_between_s, restAfter: pr.rest_after_s, items }],
    finisher: null,
    cooldown: routineOf('cd_front'),
  };
  session.estMin = estimateMin(session);
  return session;
}

/* ====================================================== readiness check */

/** answers: { sleep (hours), energy (1-5), soreness (0-10), sick (bool), pain (0-10) } -> 'go' | 'easier' | 'short' | 'spare' | 'ill' | 'pain' */
export function readiness(a) {
  if (a.sick) return 'ill';
  if (a.pain >= 4) return 'pain';
  if (a.sleep < 5 || a.energy <= 1) return 'short';
  if (a.soreness >= 7) return 'spare';
  if (a.sleep < 6 || a.energy === 2 || a.soreness >= 5) return 'easier';
  return 'go';
}

/* =================================================== finishing a session */

/**
 * Record a finished session and move the ladders. Call inside store.update.
 * result = { session, items: [{ key, sets: [n...], rating, swapped }], engine: { sets: [intervals...], rating } | null,
 *            test: { ...results } | null, sec, feel }
 */
export function finishSession(state, result, today = dayKey(), now = Date.now()) {
  const p = state.program;
  const s = result.session;
  const flags = flagsOf(state);
  const day = dayNum(today);
  const ups = [];
  if (!p.startDate && counts(s.code)) startProgram(state, today);
  const move = (id, log, week) => {
    const ladder = LADDERS[id];
    const before = ladderState(state, id);
    const after = applyResult(ladder, before, log, flags, week);
    p.ladders[id] = after;
    if (after.rung !== before.rung) {
      const r = rungDef(ladder, after.rung, flags);
      ups.push({ ladder: id, name: ladder.name, from: before.rung, to: after.rung, title: r ? bareTitle(r) : '', load: (r && r.load) || undefined, up: after.rung > before.rung });
    } else if (after.bonus > before.bonus) ups.push({ ladder: id, name: ladder.name, from: before.rung, to: after.rung, title: `Range now up to ${range(ladder, after, flags)[1]}`, up: true, wider: true });
  };
  const saved = [];
  if (s.kind === 'strength') {
    const week = { light: s.light, reduced: s.reduced, eventFreeze: s.freeze, phase: s.phase };
    const seen = new Set();
    for (const b of s.blocks) {
      for (const it of b.items) {
        const log = (result.items || []).find((x) => x.key === it.key);
        if (!log || !log.sets || !log.sets.length) continue;
        saved.push({ ladder: it.ladder, rung: it.rung, ex: log.swapped || it.ex, title: it.title, unit: it.unit, sets: log.sets, rating: log.rating || null, load: it.load || undefined, frozen: it.frozen || undefined, swapped: log.swapped ? true : undefined });
        if (!it.ladder || it.frozen || log.swapped || seen.has(it.ladder) || s.code === 'PRIMER') continue;
        seen.add(it.ladder);
        move(it.ladder, { sets: log.sets, rating: log.rating || 'solid', day }, week);
      }
    }
    if (result.engine && s.finisher && result.engine.sets && result.engine.sets.length) {
      move(s.finisher.ladder, { sets: result.engine.sets, rating: result.engine.rating || 'solid', day }, week);
      p.lastEngine = now;
    }
    if (s.code !== 'PRIMER' && (p.reentry || 0) > 0) p.reentry--;
  }
  if (s.kind === 'test' && result.test) {
    const res = result.test;
    const first = !state.tests.length;
    const before = Object.fromEntries(Object.keys(LADDERS).map((id) => [id, p.ladders[id] ? p.ladders[id].rung : 0]));
    applyTest(state, res, { allowLower: !!p.retestLower, today });
    if (!first) {
      for (const id of Object.keys(LADDERS)) {
        const after = p.ladders[id].rung;
        const r = rungDef(LADDERS[id], after, flags);
        if (before[id] && after !== before[id] && r) ups.push({ ladder: id, name: LADDERS[id].name, from: before[id], to: after, title: bareTitle(r), load: r.load || undefined, up: after > before[id] });
      }
    }
    state.tests.push({ d: today, ...res });
    p.testDue = false;
    p.retestLower = false;
  }
  if (s.kind === 'quick' && s.code === 'QUICK10') p.q10 = (p.q10 || 0) + 1;
  const entry = {
    id: now.toString(36),
    d: today,
    at: new Date(now).toISOString(),
    code: s.code,
    kind: s.kind,
    title: s.title,
    week: p.week || 1,
    phase: s.phase || phaseOf(p.week || 1).id,
    sec: Math.round(result.sec || 0),
    light: s.light || undefined,
    reduced: s.reduced || undefined,
    feel: result.feel || undefined,
    items: saved.length ? saved : undefined,
    engine: result.engine || undefined,
    ups: ups.length ? ups : undefined,
  };
  state.sessions.push(entry);
  return { entry, ups };
}
