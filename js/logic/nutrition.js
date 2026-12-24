/* Fuel logic: targets, weight trend, habits, streaks, weekly check-ins and meal suggestions.
   Almost everything is derived from the log, so it stays right after edits and restores. state.fuel only stores
   decisions (see ensureFuel). Body weight is always kg, energy kcal, food grams, water glasses. */
import { dayKey, addDays, diffDays, weekday, hmToMin, minToHm, fmtTime, nowMin, range } from '../core/dates.js';
import { dayRec, dayView } from '../core/store.js';
import { clamp, round, uid } from '../core/dom.js';
import { weekDef } from './program.js';
import { healthDone, walkingOnHold } from './health.js';
import { ADJUST, AT_GOAL, FOODS, HABITS, HABITS_CALM, MEALS, OUT, PHASE, ROLLOUT, ROLLOUT_REPEAT, SAFETY, SLOTS, SODA, STREAK, TIPS, WALK_MIN } from '../data/nutrition.js';

const roundTo = (x, n) => Math.round(x / n) * n;
const ceilTo = (x, n) => Math.ceil(x / n) * n;
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sum = (a) => a.reduce((s, x) => s + (Number(x) || 0), 0);

/* =================================================================== the maths of the targets */
/* Pure functions. p = { sex, heightCm, age, goalKg, activity, pace, programStart, goalDate, maintenanceWeeks? } */

const FACTOR = { desk: 1.4, feet: 1.55, active: 1.7 }; // on purpose a little low: real burn is learned from the scale
const PACE = { gentle: 0.0035, steady: 0.005, push: 0.007 }; // share of body weight per week, when there is no date
const MAX_DEFICIT = 550;
const TRAINING_GLASSES_ML = 475;

export const programDay = (p, d) => Math.max(1, diffDays(p.programStart, d) + 1); // day 1 = program start
export const programWeek = (p, d) => Math.ceil(programDay(p, d) / 7);

/** Every 8th week is eaten at maintenance, but not in the last weeks before the date. */
export function rechargeWeeks(p) {
  if (p.maintenanceWeeks) return p.maintenanceWeeks;
  const last = p.goalDate ? programWeek(p, p.goalDate) - 4 : 104;
  const out = [];
  for (let w = 8; w <= last; w += 8) out.push(w);
  return out;
}
const isRechargeWeek = (p, n) => rechargeWeeks(p).includes(n);
const inEventWindow = (p, d) => !!p.goalDate && diffDays(d, p.goalDate) < 3;
export const isMaintenance = (p, d) => isRechargeWeek(p, programWeek(p, d)) || inEventWindow(p, d);

function rechargeDaysLeft(p, d) {
  const today = programDay(p, d);
  return sum(rechargeWeeks(p).map((w) => clamp(w * 7 - today + 1, 0, 7)));
}

/** Resting energy (Mifflin-St Jeor). */
export const bmr = (p, kg) => 10 * kg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'female' ? -161 : 5);
export const tdee = (p, kg, offset = 0) => bmr(p, kg) * (FACTOR[p.activity] || 1.4) + offset; // offset is learned by evaluate()
export const kcalFloor = (p, kg) => Math.max(p.sex === 'female' ? 1500 : 1800, ceilTo(bmr(p, kg), 50));
export const maintenanceKcal = (p, kg, offset = 0) => roundTo(tdee(p, kg, offset), 50);

/** Planned loss in kg per week. */
export function plannedRate(p, kg, d) {
  if (kg <= p.goalKg) return 0;
  if (!p.goalDate) return kg * (PACE[p.pace] || PACE.steady);
  if (p.pace === 'push') return 0.007 * kg;
  const weeks = Math.max(1, (diffDays(d, p.goalDate) - rechargeDaysLeft(p, d)) / 7);
  return clamp((kg - p.goalKg) / weeks, 0.0025 * kg, (p.pace === 'gentle' ? 0.005 : 0.007) * kg);
}

export function deficitKcal(p, kg, d, offset = 0) {
  const t = tdee(p, kg, offset);
  const deficit = Math.min(plannedRate(p, kg, d) * 1100, MAX_DEFICIT, 0.25 * t); // 1100 = 7700 kcal per kg / 7 days
  return roundTo(Math.max(t - deficit, kcalFloor(p, kg)), 50);
}

/** 2 g per kg of goal weight. For very heavy bodies the goal is capped at a BMI of 27: muscle needs the protein, extra fat does not. */
export const proteinGrams = (p) => clamp(roundTo(2 * Math.min(p.goalKg, 27 * (p.heightCm / 100) ** 2), 5), 80, 220);
export function macros(p, kcal) {
  const male = p.sex !== 'female';
  const protein = proteinGrams(p);
  const fat = Math.max(male ? 55 : 45, roundTo((0.28 * kcal) / 9, 5));
  return {
    kcal,
    protein,
    fat,
    carbs: Math.max(0, roundTo((kcal - 4 * protein - 9 * fat) / 4, 5)),
    fiber: Math.max(male ? 30 : 25, roundTo((14 * kcal) / 1000, 5)),
  };
}

/** Water in ml. heat = extra ml for a hot day. */
export function waterMl(p, kg, { training = false, heat = 0 } = {}) {
  const base = clamp(28 * kg, p.sex === 'female' ? 1600 : 1900, 3800);
  return Math.min(3800, base + (training ? TRAINING_GLASSES_ML : 0) + heat);
}

/* The two-week weight check. Week n is compared with the week two diet weeks earlier; a maintenance week and the
   week right after one are never judged (water comes and goes). */
export const referenceWeek = (p, n) => (isRechargeWeek(p, n - 2) ? n - 3 : n - 2);
export function canEvaluate(p, n, lastEvaluated = 2) {
  const lastUseful = p.goalDate ? programWeek(p, p.goalDate) - 2 : Infinity; // later changes cannot matter before the date
  if (n < 4 || n > lastUseful || isRechargeWeek(p, n) || isRechargeWeek(p, n - 1)) return false;
  let dietWeeks = 0;
  for (let w = lastEvaluated + 1; w <= n; w++) if (!isRechargeWeek(p, w)) dietWeeks++;
  return dietWeeks >= 2;
}

/**
 * s: nowKg, refKg (weekly averages), nowCount, refCount (weigh-ins), planned (kg a week), adherence (0-1),
 * waistDeltaCm (now minus 4 weeks ago, or null), paused (sick, travel, reset week or new creatine in the last 14 days),
 * strengthDown (2+ exercise ladders stepped back in the last 14 days), stepTarget, slowBefore, atFloor
 */
export function evaluate(s) {
  const out = (rule, o = {}) => ({ rule, offset: 0, steps: 0, ...o });
  if (s.nowCount < 3 || s.refCount < 3) return out('need_data'); // the app asks for three weigh-ins a week
  if (s.paused) return out('paused');
  const loss = (s.refKg - s.nowKg) / 2;
  const pct = (100 * loss) / s.nowKg;
  if (pct > 1.0) return out('too_fast', { offset: 200 });
  if (pct > 0.75) return out('slightly_fast', { offset: 100 });
  if (s.strengthDown) return out('strength_dropping', { offset: loss >= 0.6 * s.planned ? 100 : 0 });
  if (loss >= 0.6 * s.planned) return out('on_track');
  if (s.adherence < 0.8) return out('fix_habit_first');
  if (s.waistDeltaCm != null && s.waistDeltaCm <= -1) return out('recomposition');
  if (pct < 0.2 && s.slowBefore && s.atFloor) return out('maintenance_break');
  if (s.stepTarget < 10000) return out('add_steps', { steps: Math.min(1000, 10000 - s.stepTarget) });
  if (s.atFloor) return out('accept_slower');
  return out('trim_food', { offset: pct < 0.2 && s.slowBefore ? -150 : -100 });
}
export const nextOffset = (offset, change) => clamp(offset + change, -400, 400);
export const nextKcal = (oldKcal, newKcal) => clamp(newKcal, oldKcal - 200, oldKcal + 200);

/* =================================================================== state.fuel */

const defaults = () => ({
  v: 1,
  target: null, // { kcal, offset, setOn, sig } after the first weight check; null = worked out from the profile
  steps: 0, // extra daily steps added by weight checks
  lastEval: null, // last day of the plan week that was judged last
  lastRule: '', // and what came out
  slow: false, // that check showed less than 0.2% a week
  mode: 'cut', // 'cut' | 'hold' | 'build'
  modeOn: null, // { d, kcal, goal } where holding or building started
  breaks: [], // { kind: 'sick' | 'travel' | 'reset' | 'recharge', from, to } (to = null while it lasts)
  reviews: [], // weekly check-ins: { w, end, d, rate, worked, blocked, focus, if, then, good, rule, kcalFrom, kcalTo, taken }
  soda: { base: null, off: false }, // regular sodas a day at the start (null = not asked yet)
  snack: null, // planned evening snack (meal id)
  favs: [], // food and meal ids
  recents: [], // { ref, n, at, item } newest first
  mine: [], // foods the user typed in: { id, name, s, kcal, p, c, f, fib }
  shop: {}, // ticked shopping-list lines
  sos: [], // craving log: { at, type, why, before, after, act, end }
  live: null, // craving timer in progress
  hidden: [], // habits taken off the daily list
  creatine: null, // day key when started
  medicalOk: null, // { d, for }: a clinician's OK, and the health answers it was given for
  calm: false, // hide calorie and weight numbers by choice
});

/** state.fuel, created or completed on demand. Call inside store.update when you are going to change it. */
export function ensureFuel(state) {
  const base = defaults();
  const f = state.fuel && typeof state.fuel === 'object' ? state.fuel : (state.fuel = {});
  for (const key of Object.keys(base)) if (f[key] === undefined) f[key] = base[key];
  return f;
}
/** Read-only view: never writes to the state. */
export const fuelOf = (state) => ({ ...defaults(), ...(state.fuel || {}) });

/** True when calorie and weight numbers must stay hidden. */
export const isCalm = (state) => !!(state.health?.flags?.ed || state.fuel?.calm);

/* =================================================================== days, weeks, weigh-ins */

const TRAINING = new Set(['A', 'B', 'C', 'D', 'TEST', 'QUICK10']);
const sessionsOn = (state, k) => (state.sessions || []).filter((s) => s.d === k);

const hasData = (d) => !!d && (d.water > 0 || d.foods?.length > 0 || d.plan || d.plates || d.steps > 0 || d.walkMin > 0 || Object.keys(d.habits || {}).length > 0);

function firstLog(state) {
  const keys = Object.keys(state.days || {}).filter((k) => hasData(state.days[k]));
  if (state.weights?.length) keys.push(state.weights[0].d);
  if (state.sessions?.length) keys.push(state.sessions[0].d);
  return keys.length ? keys.reduce((a, b) => (a < b ? a : b)) : null;
}

/** Day 1 of the plan: the program start, else the first thing ever logged, else today. */
export const startKey = (state, today = dayKey()) => state.program?.startDate || firstLog(state) || today;

function planOf(state, today = dayKey()) {
  const pr = state.profile;
  const lowest = 20 * (pr.heightCm / 100) ** 2; // never plan below a BMI of 20
  return {
    sex: pr.sex,
    age: pr.age,
    heightCm: pr.heightCm,
    goalKg: Math.max(pr.goalKg || pr.weightKg, lowest),
    activity: pr.activity,
    pace: state.settings?.pace || 'steady',
    goalDate: pr.goalDate || '',
    get programStart() {
      return startKey(state, today);
    },
  };
}

/** Calendar week of the plan (1, 2, 3 ...). Unlike the training week it never repeats. */
export const weekNo = (state, k = dayKey()) => programWeek({ programStart: startKey(state, k) }, k);
/** First and last day of plan week n. */
export function weekRange(state, n, today = dayKey()) {
  const from = addDays(startKey(state, today), (n - 1) * 7);
  return [from, addDays(from, 6)];
}

/** Weigh-ins from day a to day b (state.weights is kept oldest first). */
function weighIns(state, a, b) {
  const w = state.weights || [];
  let lo = 0;
  let hi = w.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (w[mid].d < a) lo = mid + 1;
    else hi = mid;
  }
  const out = [];
  for (; lo < w.length && w[lo].d <= b; lo++) if (w[lo].kg > 0) out.push(w[lo]);
  return out;
}
const avgOf = (list) => (list.length ? mean(list.map((w) => w.kg)) : null);

/** Best estimate of the current body weight: the 7-day average when there is one. */
export function currentKg(state, k = dayKey()) {
  const last7 = weighIns(state, addDays(k, -6), k);
  if (last7.length >= 3) return avgOf(last7);
  const older = weighIns(state, addDays(k, -27), k).slice(-5);
  if (older.length) return avgOf(older);
  const all = weighIns(state, '0000', k).slice(-3);
  return all.length ? avgOf(all) : state.profile.weightKg;
}

/** Weight trend for charts and summaries. perWeek is in kg, negative = losing. */
export function trend(state, k = dayKey()) {
  const now = weighIns(state, addDays(k, -6), k);
  const prev = weighIns(state, addDays(k, -13), addDays(k, -7));
  const before = weighIns(state, addDays(k, -20), addDays(k, -14));
  const all = weighIns(state, '0000', k);
  const avg7 = now.length >= 3 ? avgOf(now) : null;
  const prevAvg7 = prev.length >= 3 ? avgOf(prev) : null;
  let perWeek = null;
  if (avg7 != null && before.length >= 3) perWeek = (avg7 - avgOf(before)) / 2;
  else if (avg7 != null && prevAvg7 != null) perWeek = avg7 - prevAvg7;
  return {
    avg7,
    prevAvg7,
    perWeek,
    points: all.map((w) => ({ d: w.d, kg: w.kg, avg: avgOf(weighIns(state, addDays(w.d, -6), w.d)) })),
    enough: avg7 != null,
  };
}

/** A gentle question for a weigh-in that looks like a typo, else ''. */
export function weighCheck(state, kg, k = dayKey()) {
  const near = weighIns(state, addDays(k, -13), k);
  if (near.length < 2 || Math.abs(kg - avgOf(near)) <= 2.5) return '';
  return 'That is a big jump from your average. Is it right?';
}

export const isTrainingDay = (state, k = dayKey(), today = dayKey()) =>
  sessionsOn(state, k).some((s) => TRAINING.has(s.code)) || (k >= today && (state.profile.trainDays || []).includes(weekday(k)));

/** 'sick' | 'travel' | 'reset' | 'recharge' | null */
export function breakOn(state, k = dayKey()) {
  const b = (state.fuel?.breaks || []).filter((x) => x.from <= k && (!x.to || x.to >= k)).pop();
  return b ? b.kind : null;
}
/** Start or end a break (call inside store.update). kind = null ends the current one. */
export function setBreak(state, kind, k = dayKey(), days = 0) {
  const f = ensureFuel(state);
  for (const b of f.breaks) if (b.from <= k && (!b.to || b.to >= k)) b.to = addDays(k, -1);
  f.breaks = f.breaks.filter((b) => !b.to || b.to >= b.from);
  if (kind) f.breaks.push({ kind, from: k, to: days ? addDays(k, days - 1) : null });
}

/* =================================================================== targets */

const sigOf = (state, today) => {
  const p = planOf(state, today);
  return [p.sex, p.age, p.heightCm, state.profile.weightKg, p.goalKg, p.goalDate, p.activity, p.pace, p.programStart].join('|');
};

/** The everyday calorie target. It is fixed between weight checks, so it never wobbles from day to day. */
function baseKcal(state, k) {
  const p = planOf(state, k);
  const t = state.fuel?.target;
  if (!t) return deficitKcal(p, state.profile.weightKg, p.programStart, 0);
  if (t.sig === sigOf(state, k)) return t.kcal;
  const [from] = weekRange(state, weekNo(state, k), k); // the profile changed: work it out again, steady within the week
  return deficitKcal(p, currentKg(state, from), from, t.offset || 0);
}

const goalSig = (state) => `${state.profile.goalKg}|${state.profile.goalDate || ''}`;
/** 'cut' | 'hold' | 'build'. A new goal or date in the profile starts a new cut. */
const modeOf = (state) => {
  const f = fuelOf(state);
  return f.mode !== 'cut' && f.modeOn?.goal === goalSig(state) ? f.mode : 'cut';
};

/** What the plan is doing today: 'cut' | 'recharge' | 'event' | 'goal' | 'passed' | 'hold' | 'build' | 'sick' | 'reset'. */
export function phaseOn(state, k = dayKey()) {
  const p = planOf(state, k);
  const brk = breakOn(state, k);
  if (brk === 'sick' || brk === 'reset' || brk === 'recharge') return brk;
  if (state.health?.flags?.preg) return 'hold'; // never a calorie cut in pregnancy, while breastfeeding or soon after a birth
  const mode = modeOf(state);
  if (mode !== 'cut') return mode;
  if (p.goalDate && k > p.goalDate) return 'passed';
  const [from] = weekRange(state, weekNo(state, k), k); // judged once a week so it cannot flip from day to day
  const kg = currentKg(state, from);
  if (maintenanceKcal(p, kg, fuelOf(state).target?.offset || 0) <= kcalFloor(p, kg)) return 'hold'; // nothing to cut: the body uses no more than the floor
  if (p.goalKg > state.profile.weightKg + 1 && kg < p.goalKg - 0.5) return 'build';
  if (kg <= p.goalKg) return 'goal';
  if (inEventWindow(p, k)) return 'event';
  if (isRechargeWeek(p, programWeek(p, k))) return 'recharge';
  return 'cut';
}

export function waterGoal(state, k = dayKey(), today = dayKey()) {
  const glass = state.settings?.glassMl || 250;
  const hot = dayView(state, k).hot || 0;
  if (state.settings?.waterGoal) return state.settings.waterGoal + hot;
  const p = planOf(state, k);
  const ml = waterMl(p, currentKg(state, k), { training: isTrainingDay(state, k, today), heat: hot * glass });
  return Math.round(ml / glass);
}

/** The health questions answered with yes, as text. */
const yesList = (state) => {
  const h = state.health || {};
  const a = Object.keys(h.answers || {}).length ? h.answers : h.flags || {};
  return Object.keys(a)
    .filter((x) => a[x] === true)
    .sort()
    .join();
};
/** Note that a clinician agrees with the food targets (call inside store.update). New health answers ask again. */
export function confirmMedical(state, k = dayKey()) {
  ensureFuel(state).medicalOk = { d: k, for: yesList(state) };
}

function lockOf(state) {
  if (isCalm(state)) return { locked: 'ed', reason: null };
  if (!healthDone(state)) return { locked: 'health', reason: 'todo' };
  if (state.health.flags?.medical && state.fuel?.medicalOk?.for !== yesList(state)) return { locked: 'health', reason: 'medical' };
  return { locked: null, reason: null };
}

/**
 * Today's numbers. locked: null, 'health' (health questions open, or reason 'medical': waiting for a clinician's OK),
 * or 'ed' (numbers hidden). While locked only water, trainingDay and note are filled in.
 */
export function targets(state, k = dayKey()) {
  const out = { ...lockOf(state), kcal: null, protein: null, fat: null, carbs: null, fiber: null, water: waterGoal(state, k), trainingDay: isTrainingDay(state, k), phase: null, maintenance: null, note: '' };
  if (out.locked) return { ...out, note: out.locked === 'ed' ? SAFETY.calm : SAFETY[out.reason] };

  const f = fuelOf(state);
  const p = planOf(state, k);
  const [from] = weekRange(state, weekNo(state, k), k);
  const maint = maintenanceKcal(p, currentKg(state, from), f.target?.offset || 0);
  const phase = phaseOn(state, k);
  let kcal = maint;
  let note = PHASE[phase] || '';
  if (phase === 'cut') {
    kcal = Math.min(baseKcal(state, k), maint);
    const day = programDay(p, k);
    if (state.program?.startDate && (day === 3 || day === 4)) note = PHASE.day3;
    else if (state.program?.startDate && (day === 10 || day === 11)) note = PHASE.day10;
  } else if (phase === 'build') kcal = maint + 200;
  else if (phase === 'hold' && f.modeOn?.kcal) {
    const up = f.modeOn.kcal + 150 * (Math.floor(Math.max(0, diffDays(f.modeOn.d, k)) / 7) + 1); // back up slowly
    if (up < maint) {
      kcal = up;
      note = PHASE.ramp;
    }
  } else if (phase === 'recharge' && breakOn(state, k) == null && programDay(p, k) % 7 === 0) note = PHASE.rechargeEnd;
  return { ...out, ...macros(p, kcal), phase, maintenance: maint, note };
}

/** How the number was made, for the "Your numbers" page. */
export function breakdown(state, k = dayKey()) {
  const p = planOf(state, k);
  const [from] = weekRange(state, weekNo(state, k), k);
  const kg = currentKg(state, from);
  const f = fuelOf(state);
  const offset = f.target?.offset || 0;
  return {
    kg,
    goalKg: p.goalKg,
    rest: roundTo(bmr(p, kg), 50),
    maintenance: maintenanceKcal(p, kg, offset),
    learned: offset,
    floor: kcalFloor(p, kg),
    rate: plannedRate(p, kg, k),
    week: programWeek(p, k),
    nextRecharge: rechargeWeeks(p).find((w) => w >= programWeek(p, k)) || null,
    nextCheck: nextCheckWeek(state, k),
  };
}

/** Plan week of the last weight check (2 = none yet: the first two weeks are never judged). */
const lastCheck = (state, p) => {
  const end = state.fuel?.lastEval;
  return end && end >= p.programStart ? Math.max(2, programWeek(p, end)) : 2;
};

function nextCheckWeek(state, k) {
  const p = planOf(state, k);
  const last = lastCheck(state, p);
  const w0 = programWeek(p, k);
  for (let w = w0; w < w0 + 8; w++) if (canEvaluate(p, w, last)) return w;
  return null;
}

/** The goal that applied on that day: saved with the walk, because the goal grows with the program. */
const walkGoalOn = (state, k) => dayView(state, k).walkGoal || walkTarget(state);
/** Brisk minutes from indoor walks finished in the player. */
const indoorMin = (state, k) => sum(sessionsOn(state, k).filter((x) => x.code === 'INDOOR_WALK').map((x) => Math.round((x.sec || 0) / 60)));

/** Daily walking goal: the training week's steps plus anything a weight check added. */
export function walkTarget(state) {
  const w = state.program?.week || 1;
  const steps = Math.min(10000, (weekDef(w)?.steps || 5000) + (state.fuel?.steps || 0));
  const minutes = WALK_MIN.filter((x) => w >= x.from).pop().min;
  return { steps, minutes };
}

/* =================================================================== food log */

const byId = new Map([...FOODS.map((x) => [x.id, x]), ...MEALS.map((m) => [m.id, { ...m, cat: 'meals', s: '1 serving' }]), ...SODA.log.map((x) => [x.id, x])]);
/** A food, a meal idea or one of the user's own foods by id. */
export const foodById = (state, id) => byId.get(id) || (state?.fuel?.mine || []).find((x) => x.id === id) || localFoods(state).find((x) => x.id === id) || null;
/** Extra foods from the private setup code (local places). They live only on the phone, never in this repository. */
export const localFoods = (state) => (Array.isArray(state?.local?.foods) ? state.local.foods.filter((x) => x && x.id && x.name) : []);
/** Eating-out picks: the user's local places first, then the built-in ones. */
export const outPlaces = (state) => [...(Array.isArray(state?.local?.out) ? state.local.out.filter((x) => x && x.id && x.name && x.order) : []), ...OUT.places];
export const mealById = (id) => MEALS.find((m) => m.id === id) || null;
/** The planned evening snack: the user's choice, else the default. */
export const plannedSnack = (state) => mealById(fuelOf(state).snack) || mealById('sn_choc_yogurt_pudding');
export const eveningSnacks = MEALS.filter((m) => m.tags.includes('late_night'));

export function dayTotals(state, k = dayKey()) {
  const foods = dayView(state, k).foods;
  return {
    kcal: Math.round(sum(foods.map((x) => x.kcal))),
    protein: Math.round(sum(foods.map((x) => x.p))),
    fat: Math.round(sum(foods.map((x) => x.f))),
    carbs: Math.round(sum(foods.map((x) => x.c))),
    fiber: Math.round(sum(foods.map((x) => x.fib))),
    count: foods.length,
  };
}

const scaled = (item, qty) => {
  const o = {};
  for (const key of ['kcal', 'p', 'c', 'f', 'fib', 'soda', 'caf']) if (item[key]) o[key] = round(item[key] * qty, key === 'soda' ? 2 : 0);
  return { kcal: 0, p: 0, c: 0, f: 0, fib: 0, ...o };
};

/**
 * Add a food (call inside store.update). item: { id?, name, s?, kcal, p, c?, f?, fib?, soda?, caf? } per serving.
 * Stored numbers are totals for the quantity. Returns the entry.
 */
export function logFood(state, item, { qty = 1, slot = null, at = Date.now(), late = false, remember = true } = {}, k = dayKey()) {
  const entry = { id: uid(), ref: item.id || null, name: item.name, s: item.s || '', qty, ...scaled(item, qty), slot: slot || slotAt(state), at };
  if (late) entry.late = true;
  dayRec(state, k).foods.push(entry);
  const f = ensureFuel(state);
  if (!remember) return entry;
  const key = item.id || item.name;
  const old = f.recents.find((r) => r.ref === key);
  const snap = byId.has(item.id) ? undefined : { id: item.id || null, name: item.name, s: item.s || '', kcal: item.kcal || 0, p: item.p || 0, c: item.c || 0, f: item.f || 0, fib: item.fib || 0 };
  f.recents = [{ ref: key, n: (old?.n || 0) + 1, at, qty, item: snap }, ...f.recents.filter((r) => r !== old)].slice(0, 40);
  return entry;
}

/** Change the quantity or meal of an entry; numbers follow the quantity. */
export function editFood(state, id, { qty, slot } = {}, k = dayKey()) {
  const e = dayRec(state, k).foods.find((x) => x.id === id);
  if (!e) return null;
  if (qty && qty !== e.qty) {
    const src = foodById(state, e.ref);
    const per = src || { ...e, ...Object.fromEntries(['kcal', 'p', 'c', 'f', 'fib', 'soda', 'caf'].map((key) => [key, (e[key] || 0) / (e.qty || 1)])) };
    Object.assign(e, scaled(per, qty), { qty });
  }
  if (slot) e.slot = slot;
  return e;
}

export function removeFood(state, id, k = dayKey()) {
  const d = dayRec(state, k);
  const e = d.foods.find((x) => x.id === id) || null;
  d.foods = d.foods.filter((x) => x.id !== id);
  return e;
}

const words = (s) => String(s).toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim().split(' ').filter(Boolean);
const singular = (w) => (w.length < 4 || w.endsWith('ss') ? w : w.replace(/(oe|che|she|xe)s$/, (m) => m.slice(0, -2)).replace(/s$/, ''));
/** Search foods, meal ideas and the user's own foods. Favourites and recents rank first. */
export function searchFoods(state, query, limit = 40) {
  const qs = words(query).map(singular);
  if (!qs.length) return [];
  const f = fuelOf(state);
  const pool = [...f.mine, ...localFoods(state), ...FOODS, ...MEALS.map((m) => byId.get(m.id))];
  const hits = [];
  for (const it of pool) {
    const name = words(it.name);
    const extra = words(`${it.k || ''} ${it.cat || ''} ${it.slot || ''}`);
    let score = 0;
    let ok = true;
    for (const q of qs) {
      if (name[0]?.startsWith(q)) score += 5;
      else if (name.some((w) => w.startsWith(q))) score += 4;
      else if (extra.some((w) => w.startsWith(q))) score += 3;
      else if (q.length > 2 && it.name.toLowerCase().includes(q)) score += 1;
      else {
        ok = false;
        break;
      }
      if (name.some((w) => singular(w) === q)) score += 1; // whole word: "chips" is not Chipotle
    }
    if (!ok) continue;
    if (f.favs.includes(it.id)) score += 2;
    const r = f.recents.find((x) => x.ref === it.id);
    if (r) score += 1 + Math.min(2, r.n / 5);
    hits.push([score, it]);
  }
  return hits
    .sort((a, b) => b[0] - a[0]) // equal scores keep the list order: own foods, plain foods, restaurants, meal ideas
    .slice(0, limit)
    .map((h) => h[1]);
}

/** Foods used lately, newest first, as loggable items. */
export function recentFoods(state, limit = 20) {
  return fuelOf(state)
    .recents.map((r) => r.item || foodById(state, r.ref))
    .filter(Boolean)
    .slice(0, limit);
}

/** One-tap suggestions: what was eaten yesterday around now, then the usual foods. */
export function againFoods(state, k = dayKey(), now = new Date(), limit = 8) {
  const slot = slotAt(state, now);
  const have = new Set(dayView(state, k).foods.map((x) => x.ref || x.name));
  const out = [];
  const add = (item, qty = 1) => {
    if (!item || have.has(item.id || item.name)) return;
    have.add(item.id || item.name);
    out.push({ item, qty });
  };
  const y = dayView(state, addDays(k, -1)).foods;
  const asItem = (x) => foodById(state, x.ref) || { id: null, name: x.name, s: x.s, ...Object.fromEntries(['kcal', 'p', 'c', 'f', 'fib', 'soda', 'caf'].map((key) => [key, round((x[key] || 0) / (x.qty || 1), 1)])) };
  for (const x of y.filter((e) => e.slot === slot)) add(asItem(x), x.qty);
  const usual = [...fuelOf(state).recents].sort((a, b) => b.n - a.n || b.at - a.at);
  for (const r of usual) add(r.item || foodById(state, r.ref), r.qty || 1);
  for (const x of y) add(asItem(x), x.qty);
  return out.slice(0, limit);
}

export function addWater(state, n = 1, k = dayKey()) {
  const d = dayRec(state, k);
  d.water = clamp(Math.round((d.water || 0) + n), 0, 40);
  return d.water;
}

/* =================================================================== the clock: meals, kitchen, caffeine */

/** Minutes since the "food day" began, two hours before the usual wake time. */
const foodClock = (state, min) => {
  const open = hmToMin(state.profile.wake || '06:30') - 120;
  return (min - open + 2880) % 1440;
};
/** Minutes from now until a clock time of the same food day (negative = already past). */
export const minsUntil = (state, hm, now = new Date()) => foodClock(state, hmToMin(hm)) - foodClock(state, nowMin(now));
/** The calendar day an evening belongs to: just after midnight it is still yesterday's evening. */
export function eveningKey(state, now = new Date()) {
  const open = (hmToMin(state.profile.wake || '06:30') - 120 + 1440) % 1440;
  return nowMin(now) < open && open < 720 ? addDays(dayKey(now), -1) : dayKey(now);
}

function closeMin(state, k) {
  const close = hmToMin(state.profile.kitchenClose || '20:30');
  // trained late: dinner comes after, so the kitchen closes an hour before lights-out instead
  const late = sessionsOn(state, k).some((s) => {
    if (!TRAINING.has(s.code) || !s.at) return false;
    const t = new Date(s.at);
    return foodClock(state, nowMin(t)) >= foodClock(state, close) - 60;
  });
  if (!late) return close;
  const alt = hmToMin(state.profile.bed || '22:30') - 60;
  return foodClock(state, alt) > foodClock(state, close) ? alt : close;
}

/** phase: 'day' | 'soon' (two hours before) | 'snack' | 'last' | 'closed' */
export function kitchenStatus(state, now = new Date()) {
  const close = closeMin(state, eveningKey(state, now));
  const left = foodClock(state, close) - foodClock(state, nowMin(now));
  const closed = left <= 0;
  const phase = closed ? 'closed' : left <= 15 ? 'last' : left <= 60 ? 'snack' : left <= 120 ? 'soon' : 'day';
  return { closesAt: minToHm(close), closed, minsLeft: Math.max(0, left), snackWindow: phase === 'snack' || phase === 'last', snackFrom: minToHm(close - 60), lastCall: minToHm(close - 15), phase };
}

/** The meal a new entry belongs to at this time of day. */
export function slotAt(state, now = new Date()) {
  const t = foodClock(state, nowMin(now)) - 120; // minutes since the usual wake time
  const close = foodClock(state, hmToMin(state.profile.kitchenClose || '20:30')) - 120;
  if (t < 240) return 'breakfast';
  if (t < 480) return 'lunch';
  if (t < Math.min(630, close - 150)) return 'snack';
  if (t < close - 60) return 'dinner';
  return 'evening';
}

/** Last normal coffee: nine hours before bed. */
export const caffeineCutoff = (state) => minToHm(hmToMin(state.profile.bed || '22:30') - 540);
export const caffeineToday = (state, k = dayKey()) => Math.round(sum(dayView(state, k).foods.map((x) => x.caf)));
export function isLateCaffeine(state, item, now = new Date()) {
  return (item.caf || 0) >= 30 && foodClock(state, nowMin(now)) > foodClock(state, hmToMin(caffeineCutoff(state)));
}

/** Values for {tokens} in the copy. */
export function tokens(state, k = dayKey()) {
  const t = targets(state, k);
  const bed = hmToMin(state.profile.bed || '22:30');
  return {
    protein: t.protein || '',
    fiber: t.fiber || 30,
    kcal: t.kcal ? t.kcal.toLocaleString('en-US') : '',
    close: fmtTime(kitchenStatus(state).closesAt),
    bed: fmtTime(state.profile.bed || '22:30'),
    screens: fmtTime(minToHm(bed - 30)),
    caffeine: fmtTime(caffeineCutoff(state)),
  };
}
export const fill = (text, vars) => String(text ?? '').replace(/\{(\w+)\}/g, (m, key) => (vars[key] === undefined ? m : String(vars[key])));

/** Hand portions for the day that match the target. */
export function handPlan(kcal, protein) {
  const palm = Math.max(3, Math.round(protein / 30));
  const fist = kcal < 1700 ? 4 : 5;
  const thumb = clamp(Math.round(kcal / 500 - 0.5), 2, 8);
  const cupped = Math.max(2, Math.round((kcal - 140 - palm * 145 - fist * 25 - thumb * 100) / 120));
  return { palm, fist, cupped, thumb };
}

/** Small stable number from text, for daily variety without Math.random. */
const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
};

/** Breakfast ideas for tomorrow, so one can be set out tonight. */
function tomorrowBreakfast(state, k) {
  const favs = fuelOf(state).favs;
  const today = new Set(dayView(state, k).foods.map((x) => x.ref));
  const wd = weekday(addDays(k, 1));
  const score = (m) => (favs.includes(m.id) ? 0.3 : 0) + (m.min <= 10 || m.tags.includes('batch') ? 0.4 : 0) + ((wd === 0 || wd === 6) === m.tags.includes('weekend') ? 0.2 : 0) - (today.has(m.id) ? 0.2 : 0) + 0.5 * hash(k + m.id);
  return MEALS.filter((m) => m.slot === 'breakfast')
    .sort((a, b) => score(b) - score(a))
    .slice(0, 3);
}

/**
 * What to eat next: { slot, name, kcal, protein, left, meals: [2-3 meals], tomorrow }.
 * kcal and protein are the share of today's remaining budget that belongs to this meal (null while targets are locked).
 * Once the kitchen has closed it looks at tomorrow's breakfast instead (tomorrow: true).
 */
export function eatNext(state, now = new Date(), k = dayKey(now)) {
  if (!isCalm(state) && (kitchenStatus(state, now).closed || dayView(state, k).kitchen)) return { slot: 'breakfast', name: 'Breakfast', kcal: null, protein: null, left: null, meals: tomorrowBreakfast(state, k), tomorrow: true };
  const t = targets(state, k);
  const tot = dayTotals(state, k);
  const foods = dayView(state, k).foods;
  const order = SLOTS.map((s) => s.id);
  let i = order.indexOf(slotAt(state, now));
  const eaten = (id) => sum(foods.filter((x) => x.slot === id).map((x) => x.kcal));
  const day = t.kcal || 2000;
  while (i < order.length - 1 && eaten(order[i]) >= 0.55 * SLOTS[i].share * day) i++; // already had it: look at the next one
  const slot = SLOTS[i];
  const rest = SLOTS.slice(i);
  const share = slot.share / (sum(rest.map((s) => s.share)) + 0.05);
  const pShare = slot.protein / (sum(rest.map((s) => s.protein)) + 0.03);
  const left = t.kcal ? t.kcal - tot.kcal : null;
  const kcal = t.kcal ? Math.max(0, left * share) : slot.share * day;
  const protein = t.protein ? Math.max(0, (t.protein - tot.protein) * pShare) : 25;
  const yesterday = new Set(dayView(state, addDays(k, -1)).foods.map((x) => x.ref));
  const today = new Set(foods.map((x) => x.ref));
  const favs = fuelOf(state).favs;
  const workday = weekday(k) >= 1 && weekday(k) <= 5;
  const kind = slot.id === 'evening' ? 'snack' : slot.id;
  const pool = MEALS.filter((m) => m.slot === kind && !today.has(m.id) && (slot.id !== 'evening' || m.tags.includes('late_night')) && (slot.id !== 'snack' || m.tags.includes('packable') || !workday));
  const budget = Math.max(kcal, 0.75 * slot.share * day);
  const ranked = pool
    .filter((m) => left == null || m.kcal <= Math.min(left + 50, budget * 1.4 + 40))
    .map((m) => {
      let score = 1 - Math.abs(m.kcal - budget) / Math.max(120, budget);
      score += 0.8 * Math.min(1, m.p / Math.max(8, protein));
      if (favs.includes(m.id)) score += 0.25;
      if (workday && m.min <= 15) score += 0.12;
      if (!workday && m.tags.includes('weekend')) score += 0.2;
      if (t.trainingDay && (slot.id === 'snack' ? m.tags.includes('pre_workout') : m.tags.includes('post_workout'))) score += 0.2;
      if (yesterday.has(m.id)) score -= 0.25;
      score += 0.5 * hash(k + m.id);
      return [score, m];
    })
    .sort((a, b) => b[0] - a[0])
    .slice(0, 3)
    .map((x) => x[1]);
  if (!ranked.length && left > 120) ranked.push(...MEALS.filter((m) => m.kcal <= left + 50 && !today.has(m.id)).sort((a, b) => b.p - a.p || a.kcal - b.kcal).slice(0, 3));
  return { slot: slot.id, name: slot.name, kcal: t.kcal ? roundTo(Math.min(budget, Math.max(0, left)), 10) : null, protein: t.protein ? roundTo(protein, 5) : null, left, meals: ranked };
}

/* =================================================================== soda taper */

function sodaBase(state, today) {
  const s = fuelOf(state).soda;
  if (s.base != null) return s.base;
  const [a, b] = weekRange(state, 1, today); // not asked: use what was logged in week 1
  const units = sum(range(a, b).flatMap((d) => dayView(state, d).foods.map((x) => x.soda)));
  return units ? Math.max(0.5, units / 7) : null;
}
/** Regular sodas allowed per week in taper week `roll`, or null for no limit. */
export const sodaLimit = (base, roll) => {
  const wk = SODA.weeks[clamp(roll, 1, SODA.weeks.length) - 1];
  return wk.share == null ? null : Math.max(1, Math.ceil(base * 7 * wk.share - 1e-9));
};
const sodaUnits = (state, k) => sum(dayView(state, k).foods.map((x) => x.soda));

/** { on, ask, week (1-5), title, say, limit (null = no limit), used, left, over } for the current plan week. */
export function sodaStatus(state, k = dayKey(), roll = timeline(state, k).roll) {
  if (isCalm(state)) return { on: false, ask: false };
  const f = fuelOf(state);
  const recent = range(addDays(k, -13), k).some((d) => sodaUnits(state, d) > 0);
  const quit = f.soda.off || f.soda.base === 0;
  const base = quit ? 0 : sodaBase(state, k);
  const week = quit ? SODA.weeks.length : clamp(roll, 1, SODA.weeks.length);
  const { title, say } = SODA.weeks[week - 1];
  const c = sodaCount(state, k, week, base);
  return { on: quit ? recent : base != null || recent, ask: f.soda.base == null && !quit, week, title, say, base, ...c, left: c.limit == null ? null : Math.max(0, c.limit - c.used) };
}
/** Regular sodas in this plan week up to day k, against the limit of taper week `week`. */
function sodaCount(state, k, week, base) {
  const [from] = weekRange(state, weekNo(state, k), k);
  const used = round(sum(range(from, k).map((d) => sodaUnits(state, d))), 1);
  const limit = base == null ? null : sodaLimit(base, week);
  return { used, limit, over: limit != null && used > limit };
}

/* =================================================================== habits, roll-out, streak */

const SICK_HABITS = ['water', 'lights_out'];
const TRAVEL_HABITS = ['walk', 'water', 'protein'];
const RESET_HABITS = ['log', 'walk'];

/** Habit ids that count on day k when the roll-out has reached week `roll`. */
function activeHabits(state, roll, k) {
  const brk = breakOn(state, k);
  const noWalk = walkingOnHold(state); // chest pain, fainting or breathlessness: no walking goals until a doctor agrees
  const drop = (ids) => (noWalk ? ids.filter((id) => id !== 'walk') : ids);
  if (brk === 'sick') return SICK_HABITS;
  if (brk === 'travel') return drop(TRAVEL_HABITS);
  if (brk === 'reset') return drop(RESET_HABITS);
  const f = fuelOf(state);
  const calm = isCalm(state);
  const soda = !calm && !f.soda.off && f.soda.base !== 0 && (f.soda.base != null || sodaBase(state, k) != null);
  const list = HABITS.filter((h) => h.week <= roll && (h.id !== 'soda' || soda) && !(calm && h.id === 'kitchen') && !(noWalk && h.id === 'walk')).map((h) => h.id);
  const shown = list.filter((id) => !f.hidden.includes(id));
  return shown.length >= Math.min(3, list.length) ? shown : list;
}

const weighed = (state, k) => weighIns(state, k, k).length > 0;
const enoughWeighIns = (state, k) => weighIns(state, addDays(k, -6), k).length >= 3;
const lateKcal = (state, k) => sum(dayView(state, k).foods.filter((x) => x.late).map((x) => x.kcal));

/** One habit on one day: { done, auto, progress, hint() }. over = the day is finished (past days, or after kitchen close). */
function judge(state, id, k, { roll, over }) {
  const d = dayView(state, k);
  const ticked = !!d.habits[id];
  const calm = isCalm(state);
  if (id === 'log') {
    if (calm) {
      const n = Object.values(d.plates || {}).filter(Boolean).length + (d.foods.length ? 1 : 0);
      return { done: n > 0, auto: true, progress: null, hint: () => (n ? `${n} ticked today` : HABITS_CALM.log.done) };
    }
    const scale = weighed(state, k) || enoughWeighIns(state, addDays(k, -1));
    const n = Math.min(3, d.foods.length);
    const done = scale && (!!d.plan || n >= 3);
    const hint = () => (done ? 'Done for today' : [scale ? '' : 'Weigh in', d.plan ? 'ate to plan' : `${n} of 3 food entries`].filter(Boolean).join(' · '));
    return { done, auto: true, progress: ((scale ? 1 : 0) + (d.plan ? 3 : n)) / 4, hint };
  }
  if (id === 'walk') {
    const t = walkGoalOn(state, k);
    const walked = (d.walkMin || 0) + indoorMin(state, k);
    const pct = Math.max((d.steps || 0) / t.steps, walked / t.minutes);
    const hint = () => {
      const goal = `${t.steps.toLocaleString('en-US')} steps or ${t.minutes} min`;
      const got = [d.steps ? `${d.steps.toLocaleString('en-US')} steps` : '', walked ? `${walked} min` : ''].filter(Boolean).join(' · ');
      return got ? `${got} (goal ${goal})` : goal;
    };
    return { done: ticked || pct >= 1, auto: pct >= 1, progress: pct > 0 ? Math.min(1, pct) : null, hint };
  }
  if (id === 'water') {
    const goal = waterGoal(state, k);
    const have = d.water || 0;
    return { done: have >= goal, auto: true, progress: Math.min(1, have / goal), hint: () => `${have} of ${goal} glasses` };
  }
  if (id === 'soda') {
    const s = sodaCount(state, k, clamp(roll, 1, SODA.weeks.length), sodaBase(state, k));
    const count = s.limit == null ? `${s.used} so far this week` : `${s.used} of ${s.limit} this week`;
    if (sodaUnits(state, k) > 0) return { done: !s.over, auto: true, progress: null, hint: () => (s.over ? `${count}. Noted, nothing lost` : count) };
    const auto = over && d.foods.length > 0; // the day is over, food was logged, and no soda in it
    return { done: ticked || auto, auto, progress: null, hint: () => (ticked || auto ? 'No regular soda today' : `No regular soda today (${count})`) };
  }
  if (id === 'protein') {
    const goal = lockOf(state).locked ? null : proteinGrams(planOf(state, k));
    if (!goal || d.plan || !d.foods.length) return { done: ticked || !!d.plan, auto: !!d.plan, progress: null, hint: () => (goal ? `Goal ${goal} g` : HABITS_CALM.protein.done) };
    const p = dayTotals(state, k).protein;
    const auto = p >= goal - 10;
    return { done: ticked || auto, auto, progress: Math.min(1, p / goal), hint: () => `${p} of ${goal} g` };
  }
  if (id === 'kitchen') {
    const late = lateKcal(state, k) > 150;
    const hint = () => {
      if (late) return 'Late snack logged. Honest counts';
      return d.kitchen ? `Closed at ${fmtTime(minToHm(nowMin(new Date(d.kitchen))))}` : `Closes at ${fmtTime(minToHm(closeMin(state, k)))}`;
    };
    return { done: (ticked || !!d.kitchen) && !late, auto: late, progress: null, hint };
  }
  return { done: ticked, auto: false, progress: null, hint: () => `Last night, by about ${fmtTime(state.profile.bed || '22:30')}` };
}

const movedEnough = (state, k) => {
  const d = dayView(state, k);
  const t = walkGoalOn(state, k);
  return !!d.moved || !!d.habits.walk || (d.walkMin || 0) >= 10 || (d.steps || 0) >= t.steps || sessionsOn(state, k).some((s) => (s.sec || 0) >= 480);
};
const loggedAny = (state, k) => {
  const d = dayView(state, k);
  return d.foods.length > 0 || !!d.plan || weighed(state, k) || Object.values(d.plates || {}).some(Boolean);
};
/** The minimum that still makes a good day: 10 minutes of movement plus one log entry. */
export const minimumDay = (state, k = dayKey()) => ({ moved: movedEnough(state, k), logged: loggedAny(state, k) });

function goodDay(state, k, roll, over = true) {
  const ids = activeHabits(state, roll, k);
  const done = ids.filter((id) => judge(state, id, k, { roll, over }).done).length;
  if (done >= Math.ceil(0.6 * ids.length)) return true;
  return movedEnough(state, k) && loggedAny(state, k);
}

/** Every day from the first log to k with the roll-out week it belonged to. */
function timeline(state, k = dayKey()) {
  const start = startKey(state, k);
  const first = firstLog(state) || k;
  const from = first < start ? first : start;
  const days = [];
  let roll = 1;
  let repeated = false;
  let away = false;
  const eve = addDays(start, -1);
  if (from < start) for (const d of range(from, eve < k ? eve : k)) days.push({ d, roll: 1, good: goodDay(state, d, 1), frozen: breakOn(state, d) === 'sick' });
  for (let a = start; a <= k; a = addDays(a, 7)) {
    const b = addDays(a, 6);
    let good = 0;
    let active = false;
    for (const d of range(a, b < k ? b : k)) {
      const g = goodDay(state, d, roll, d < k);
      days.push({ d, roll, good: g, frozen: breakOn(state, d) === 'sick' });
      if (g) good++;
      if (hasData(state.days[d]) || sessionsOn(state, d).length || weighed(state, d)) active = true;
    }
    if (b >= k) break; // the current week is still open
    repeated = good < 4;
    if (!repeated) roll++;
    else if (!active && !away) roll = Math.max(1, roll - 1); // away for a whole week: pick up one step earlier
    away = !active;
  }
  return { days, roll, repeated };
}

/** Roll-out position: { week, title, say, repeated, fresh: habit id that is new this week or null }. */
export function rollout(state, k = dayKey()) {
  const { roll, repeated } = timeline(state, k);
  const info = ROLLOUT[clamp(roll, 1, ROLLOUT.length) - 1];
  const ids = activeHabits(state, roll, k);
  const added = roll > 1 ? HABITS.find((h) => h.week === roll && ids.includes(h.id)) : null;
  const { title, say } = roll > 1 && !added ? ROLLOUT[ROLLOUT.length - 1] : info; // nothing new for this person: settle in
  if (repeated) return { week: roll, title, say: ROLLOUT_REPEAT, repeated, fresh: null };
  let text = fill(say, tokens(state, k));
  if (isCalm(state) && roll === 1) text = 'Three small things this week: check in when you eat, walk, and drink your water.';
  if (added?.id === 'protein' && !targets(state, k).protein) text = 'New this week: some protein at every main meal.';
  return { week: roll, title, say: text, repeated, fresh: added?.id || null };
}

/** Today's habits, only those the roll-out has unlocked. auto = decided by the log, so not tappable. */
export function habitsToday(state, k = dayKey(), now = new Date()) {
  const { roll } = timeline(state, k);
  const calm = isCalm(state);
  const over = k < dayKey(now) || kitchenStatus(state, now).closed;
  return activeHabits(state, roll, k).map((id) => {
    const h = { ...HABITS.find((x) => x.id === id), ...(calm ? HABITS_CALM[id] || {} : {}) };
    const j = judge(state, id, k, { roll, over });
    return { id, name: h.name, hint: j.hint(), icon: h.icon, done: j.done, auto: j.auto, progress: j.progress };
  });
}

/** Tick or untick a habit by hand (call inside store.update). Habits decided by the log ignore it. */
export function toggleHabit(state, id, k = dayKey()) {
  if (id === 'log' || id === 'water') return;
  const d = dayRec(state, k);
  if (id === 'kitchen') {
    if (d.kitchen || d.habits.kitchen) {
      delete d.kitchen;
      delete d.habits.kitchen;
    } else {
      d.kitchen = Date.now();
      d.habits.kitchen = true;
    }
    return;
  }
  if (d.habits[id]) delete d.habits[id];
  else d.habits[id] = true;
}

/** A forgiving streak: two shields a week, then a pause that two good days can repair. Today never counts against it. */
export function streak(state, k = dayKey()) {
  const { days } = timeline(state, k);
  let run = 0;
  let best = 0;
  let shields = STREAK.shieldsPerWeek;
  let paused = null; // { days, seen, good }
  let ended = -1; // index of the day a paused run was closed
  let note = '';
  days.forEach((x, i) => {
    const today = i === days.length - 1;
    if (weekday(x.d) === 1) shields = STREAK.shieldsPerWeek;
    note = '';
    if (x.frozen) {
      note = STREAK.frozen;
      return;
    }
    if (paused) {
      paused.seen++;
      if (x.good) paused.good++;
      if (paused.good >= 2) {
        run = paused.days + paused.good;
        paused = null;
      } else if (paused.seen >= 3 && !today) {
        run = x.good ? 1 : 0;
        paused = null;
        ended = i;
      } else note = fill(STREAK.paused, { n: paused.days });
    } else if (x.good) run++;
    else if (!today) {
      if (run === 0) note = days.slice(0, i).some((y) => y.good) ? STREAK.never : '';
      else if (shields > 0) {
        shields--;
        note = STREAK.shield;
      } else {
        paused = { days: run, seen: 0, good: 0 };
        note = fill(STREAK.paused, { n: run });
      }
    } else if (i > 0) {
      // today is still open: keep yesterday's message
      const y = days[i - 1];
      if (ended === i - 1) note = fill(STREAK.fresh, { n: best });
      else if (!y.good && !y.frozen) note = run > 0 ? STREAK.shield : days.slice(0, i).some((z) => z.good) ? STREAK.never : '';
    }
    if (!paused) best = Math.max(best, run);
  });
  const n = paused ? paused.days : run;
  return { days: n, shieldsLeft: shields, best: Math.max(best, n), note, paused: !!paused, total: days.filter((x) => x.good).length };
}

/** Good or not, for each day of a range (weekly strip, check-in). */
export function goodDays(state, a, b, k = dayKey()) {
  const map = new Map(timeline(state, k).days.map((x) => [x.d, x.good]));
  return range(a, b).map((d) => ({ d, good: !!map.get(d), known: map.has(d) }));
}

/* =================================================================== tip of the day */

export function tipOfDay(state, k = dayKey()) {
  const calm = isCalm(state);
  const wd = weekday(k);
  const { days, roll } = timeline(state, k);
  const y = days[days.length - 2];
  const on = {
    sunday: wd === 0,
    monday: wd === 1,
    friday: wd === 5,
    week_2: roll === 2 && sodaStatus(state, k, roll).on,
    week_3: roll === 3,
    training_day: isTrainingDay(state, k),
    hot_day: (dayView(state, k).hot || 0) > 0,
    after_missed_day: !!y && !y.good && !y.frozen && days.some((x) => x.good),
  };
  const pool = TIPS.filter((t) => !(calm && t.x));
  const n = Math.round(diffDays('2024-01-01', k));
  const now = pool.filter((t) => t.when && on[t.when]);
  const urgent = now.filter((t) => t.when === 'after_missed_day' || t.when === 'hot_day');
  const general = pool.filter((t) => !t.when);
  let t;
  if (urgent.length && n % 2 === 0) t = urgent[n % urgent.length];
  else if (now.length && n % 3 === 0) t = now[Math.floor(n / 3) % now.length];
  else {
    let step = 17; // walk through the list in a scattered order, without repeats
    while (gcd(step, general.length) !== 1) step++;
    t = general[(n * step) % general.length];
  }
  return { id: t.id, text: fill(t.text, tokens(state, k)), tag: t.tag };
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/* =================================================================== weekly check-in */

const weightLb = (p) => (p.weightUnit === 'kg' || p.weightUnit === 'lb' ? p.weightUnit === 'lb' : p.units === 'imperial');
const kgText = (state, kg, dp = 1) => (weightLb(state.profile) ? `${round(kg * 2.20462, dp)} lb` : `${round(kg, dp)} kg`);

/** Share of the last 14 days that were logged and landed near the target ("Ate to plan" counts). */
function adherence(state, to) {
  const all = range(addDays(to, -13), to);
  const ok = all.filter((d) => {
    const v = dayView(state, d);
    if (v.plan) return true;
    if (v.foods.length < 3) return false;
    const goal = targets(state, d).kcal;
    const got = dayTotals(state, d).kcal;
    return !goal || (got >= goal - 300 && got <= goal + 200);
  });
  return ok.length / all.length;
}

/** Waist now against about a month ago. fresh = measured in the last two weeks; delta in cm, null without both. */
function waist(state, k) {
  const w = (state.measures || []).filter((m) => m.waist > 0 && m.d <= k);
  const now = w.filter((m) => diffDays(m.d, k) < 14).pop();
  const then = w.filter((m) => diffDays(m.d, k) >= 24 && diffDays(m.d, k) <= 40).pop();
  return { fresh: !!now, delta: now && then ? now.waist - then.waist : null };
}

function strengthDown(state, to) {
  const ids = new Set();
  for (const s of state.sessions || []) if (s.d <= to && diffDays(s.d, to) < 14) for (const u of s.ups || []) if (u.up === false) ids.add(u.ladder);
  return ids.size >= 2;
}

/** The weight check at the end of plan week n, or null when this week has none. */
function weightCheck(state, n, k) {
  const f = fuelOf(state);
  const p = planOf(state, k);
  const t = targets(state, k);
  if (t.locked || modeOf(state) !== 'cut' || !canEvaluate(p, n, lastCheck(state, p))) return null;
  const [from, to] = weekRange(state, n, k);
  const [ra, rb] = weekRange(state, referenceWeek(p, n), k);
  const now = weighIns(state, from, to);
  const ref = weighIns(state, ra, rb);
  const nowKg = avgOf(now);
  const old = baseKcal(state, k);
  const offset = f.target?.offset || 0;
  if (nowKg != null && nowKg <= p.goalKg) return null; // at the goal: the at-goal choices apply instead
  const kg = nowKg ?? currentKg(state, to);
  const paused = (f.breaks || []).some((b) => b.from <= to && (!b.to || b.to >= addDays(to, -13))) || (!!f.creatine && diffDays(f.creatine, to) >= 0 && diffDays(f.creatine, to) < 14);
  const steps = walkTarget(state).steps;
  const tape = waist(state, k);
  const e = evaluate({
    nowKg: kg,
    refKg: avgOf(ref) ?? kg,
    nowCount: now.length,
    refCount: ref.length,
    planned: plannedRate(p, kg, to),
    adherence: adherence(state, to),
    waistDeltaCm: tape.delta,
    paused,
    strengthDown: strengthDown(state, to),
    stepTarget: steps,
    slowBefore: f.slow,
    atFloor: old <= kcalFloor(p, kg),
  });
  let say = ADJUST[e.rule];
  let breakDays = 0;
  if (e.rule === 'strength_dropping' && !e.offset) say = ADJUST.strength_dropping_hold;
  if (e.rule === 'too_fast' && f.lastRule === 'too_fast') {
    say = ADJUST.too_fast_again;
    breakDays = 14;
  }
  if (e.rule === 'maintenance_break') breakDays = 14;
  const judged = e.rule !== 'need_data' && e.rule !== 'paused';
  const newOffset = nextOffset(offset, e.offset);
  const kcalTo = judged ? nextKcal(old, deficitKcal(p, kg, addDays(to, 1), newOffset)) : old;
  say = fill(say, { n: Math.abs(e.offset), steps: e.steps.toLocaleString('en-US') });
  if (judged && !breakDays && !e.offset && kcalTo !== old) say += ` Your daily number moves a little because you weigh ${kcalTo < old ? 'less' : 'more'} than at the last check.`;
  const loss = ref.length >= 3 && nowKg != null ? (avgOf(ref) - nowKg) / 2 : null;
  return { rule: e.rule, say, judged, offset: newOffset, kcalFrom: old, kcalTo, steps: e.steps, breakDays, slow: judged && loss != null && (100 * loss) / kg < 0.2, perWeek: loss == null ? null : -loss, needWaist: !tape.fresh };
}

/** The numbers of plan week n. */
export function weekStats(state, n, k = dayKey()) {
  const [from, to] = weekRange(state, n, k);
  const list = range(from, to);
  const days = goodDays(state, from, to, k);
  const now = weighIns(state, from, to);
  const prev = n > 1 ? weighIns(state, addDays(from, -7), addDays(from, -1)) : [];
  const logged = list.filter((d) => dayView(state, d).foods.length >= 3);
  const walked = list.filter((d) => dayView(state, d).steps > 0);
  const { roll } = timeline(state, to);
  const soda = sodaStatus(state, to, roll);
  return {
    from,
    to,
    days,
    good: days.filter((x) => x.good).length,
    workouts: (state.sessions || []).filter((s) => s.d >= from && s.d <= to && TRAINING.has(s.code)).length,
    kg: now.length >= 2 ? avgOf(now) : null,
    kgChange: now.length >= 2 && prev.length >= 2 ? avgOf(now) - avgOf(prev) : null,
    weighIns: now.length,
    protein: logged.length ? Math.round(mean(logged.map((d) => dayTotals(state, d).protein))) : null,
    loggedDays: logged.length,
    steps: walked.length ? roundTo(mean(walked.map((d) => dayView(state, d).steps)), 100) : null,
    walkMin: sum(list.map((d) => dayView(state, d).walkMin)) || null,
    soda: soda.on ? { used: soda.used, limit: soda.limit } : null,
    kitchen: roll >= 4 && !isCalm(state) ? list.filter((d) => judge(state, 'kitchen', d, { roll, over: true }).done).length : null,
    cravings: list.filter((d) => dayView(state, d).sos > 0).length,
    active: list.some((d) => hasData(state.days[d]) || sessionsOn(state, d).length || weighed(state, d)),
  };
}

/**
 * The weekly check-in when one is due (from 5 pm on the last day of a plan week until the next one), else null.
 * { due, week, title, lines: [text], stats, change: null | { rule, say, kcalFrom, kcalTo, steps, breakDays, needWaist },
 *   choices: null | at-goal options, reset: true when a reset week is worth offering, next: roll-out info for the new week }
 */
export function review(state, k = dayKey(), now = new Date()) {
  if (!state.program?.startDate && !firstLog(state)) return null;
  const start = startKey(state, k);
  const day = diffDays(start, k) + 1;
  if (day < 7) return null;
  let n = Math.floor(day / 7);
  if (day % 7 === 0 && k === dayKey(now) && now.getHours() < 17) n--;
  if (n < 1) return null;
  const end = addDays(start, n * 7 - 1);
  if (fuelOf(state).reviews.some((r) => r.end >= end)) return null;
  if (breakOn(state, k) === 'sick') return null;
  const s = weekStats(state, n, k);
  if (!s.active) return null;
  const calm = isCalm(state);
  const t = targets(state, k);
  const change = weightCheck(state, n, k);
  const atGoal = !t.locked && (t.phase === 'goal' || t.phase === 'passed');
  const lines = [];
  if (!calm && s.kg != null) lines.push(`Weight: ${kgText(state, s.kg)} average${s.kgChange == null ? '' : `, ${s.kgChange <= 0 ? 'down' : 'up'} ${kgText(state, Math.abs(s.kgChange))}`}`);
  lines.push(`Good days: ${s.good} of 7`);
  lines.push(`Workouts: ${s.workouts}`);
  if (!calm && s.protein != null) lines.push(`Protein: ${s.protein} g a day on ${s.loggedDays} logged ${s.loggedDays === 1 ? 'day' : 'days'}`);
  if (s.steps != null) lines.push(`Steps: ${s.steps.toLocaleString('en-US')} a day`);
  if (s.soda) lines.push(`Regular soda: ${s.soda.used}${s.soda.limit == null ? '' : ` (limit ${s.soda.limit})`}`);
  if (s.kitchen != null) lines.push(`Kitchen closed on time: ${s.kitchen} ${s.kitchen === 1 ? 'night' : 'nights'}`);
  return {
    due: true,
    week: n,
    title: `Week ${n} check-in`,
    lines,
    stats: s,
    change,
    choices: atGoal ? AT_GOAL : null,
    reset: s.good < 3 && !breakOn(state, k),
    next: rollout(state, addDays(s.to, 1) > k ? addDays(s.to, 1) : k),
  };
}

/**
 * Save a check-in and apply its change (call inside store.update).
 * answers: { rate, worked, blocked, focus, if, then, accept (false = keep the old numbers), choice ('hold'|'build'|'cut'), reset }
 */
export function applyReview(state, answers = {}, k = dayKey(), now = new Date()) {
  const r = review(state, k, now);
  if (!r) return null;
  const f = ensureFuel(state);
  const c = r.change;
  const take = !!c && answers.accept !== false;
  const kcalNow = baseKcal(state, k);
  if (c?.judged) {
    f.lastEval = r.stats.to;
    f.lastRule = c.rule;
    f.slow = c.slow;
    if (take) {
      f.target = { kcal: c.kcalTo, offset: c.offset, setOn: k, sig: sigOf(state, k) };
      f.steps = Math.min(5000, (f.steps || 0) + c.steps);
      if (c.breakDays) setBreak(state, 'recharge', k, c.breakDays);
    }
  }
  if (r.choices && answers.choice && answers.choice !== 'cut') {
    f.mode = answers.choice;
    f.modeOn = { d: k, kcal: kcalNow, goal: goalSig(state) };
  }
  if (answers.reset) setBreak(state, 'reset', k, 7);
  const rec = { w: r.week, end: r.stats.to, d: k, rate: answers.rate || null, worked: answers.worked || '', blocked: answers.blocked || null, focus: answers.focus || null, if: answers.if || '', then: answers.then || '', good: r.stats.good };
  if (c) Object.assign(rec, { rule: c.rule, kcalFrom: c.kcalFrom, kcalTo: take ? c.kcalTo : c.kcalFrom, taken: take });
  f.reviews = [...f.reviews, rec].slice(-60);
  return rec;
}

/** Last check-in's focus for the current week, or null. */
export function weekFocus(state, k = dayKey()) {
  const r = fuelOf(state).reviews.slice(-1)[0];
  if (!r || !r.focus || diffDays(r.d, k) > 8) return null;
  const h = HABITS.find((x) => x.id === r.focus);
  return h ? { id: h.id, name: h.name, icon: h.icon, if: r.if, then: r.then } : null;
}

/* =================================================================== cravings */

/** Pattern in the craving log of the last 14 days, or null. */
export function cravingInsight(state, now = new Date()) {
  const list = fuelOf(state).sos.filter((x) => now - x.at < 14 * 864e5);
  if (list.length < 3) return null;
  const hours = list.map((x) => new Date(x.at).getHours());
  const top = (arr) => [...new Set(arr)].map((v) => [arr.filter((y) => y === v).length, v]).sort((a, b) => b[0] - a[0])[0];
  const [hn, hour] = top(hours);
  const [rn, why] = top(list.map((x) => x.why));
  const passed = list.filter((x) => x.end === 'passed').length;
  return { count: list.length, passed, hour: hn >= 2 ? hour : null, why: rn >= 2 && why !== 'unsure' ? why : null, hard: list.filter((x) => x.hard).length >= 3 };
}
