/* The health questions asked before day 1, and what the answers switch on.
   Exercise questions come from the training guide; two more protect the food side. */
import { GUIDE } from '../data/program.js';
import { SAFETY } from '../data/nutrition.js';

const ASK = GUIDE.before_day_1.ask;

export const QUESTIONS = [
  { id: 'q1', ask: ASK[0] },
  { id: 'q2', ask: ASK[1] },
  { id: 'q3', ask: ASK[2] },
  { id: 'q4', ask: ASK[3] },
  { id: 'q5', ask: ASK[4] },
  { id: 'q6', ask: ASK[5] },
  { id: 'q7', ask: ASK[6] },
  { id: 'preg', ask: 'Are you pregnant or breastfeeding, or did you have a baby in the last 6 months?', when: (p) => p.sex === 'female' },
  { id: 'eating', ask: 'Have you ever had an eating disorder, or does counting food make you anxious?' },
  { id: 'snore', ask: 'Do you snore loudly, gasp in your sleep, or feel sleepy most days even after 7 hours?' },
];

/** The questions that apply to this person. */
export const questionsFor = (profile) => QUESTIONS.filter((q) => !q.when || q.when(profile || {}));
export const allAnswered = (a, profile) => questionsFor(profile).every((q) => typeof (a || {})[q.id] === 'boolean');
/** True once every question that applies today has an answer (a changed profile can add one). */
export const healthDone = (state) =>
  !!state.health?.done && QUESTIONS.every((q) => !q.when || !q.when(state.profile || {}) || typeof (state.health.answers || {})[q.id] === 'boolean');

const PREG = 'This plan is not written for pregnancy or the first months after a birth. Talk to your doctor or midwife before you train. The app will not plan weight loss for you.';
const HELD = 'Water, sleep and food logging still work. Walking goals wait until a doctor has cleared you.';

/** answers -> flags. stop: no exercise until cleared. doctor: talk to a doctor before day 1.
    medical: food targets stay hidden until a clinician agrees. preg: never a calorie cut. ed: numbers hidden. snoring: worth a check. */
export function judge(a, profile = {}) {
  const stop = !!(a.q2 || a.q3 || a.q4);
  const preg = !!a.preg && profile.sex === 'female';
  const doctor = stop || preg || !!(a.q1 || a.q5 || a.q6 || a.q7) || profile.age >= 70;
  return { stop, doctor, medical: !!(stop || preg || a.q1 || a.q5 || a.q7), meds: !!a.q5, preg, ed: !!a.eating, snoring: !!a.snore };
}

/** Plain-language results for the flags that are set. [{ tone, title, text }] */
export function healthNotes(flags) {
  const out = [];
  if (flags.stop) out.push({ tone: 'rose', icon: 'sos', title: 'See a doctor first', text: `${GUIDE.before_day_1.yes_to_chest_pain_fainting_or_breathlessness} ${HELD}` });
  else if (flags.preg) out.push({ tone: 'amber', icon: 'heart', title: 'Talk to your doctor or midwife first', text: PREG });
  else if (flags.doctor) out.push({ tone: 'amber', icon: 'heart', title: 'Talk to a doctor before day 1', text: GUIDE.before_day_1.any_other_yes });
  if (flags.medical) out.push({ tone: 'amber', icon: 'fuel', title: 'Food targets wait for a check', text: SAFETY.medical });
  if (flags.meds) out.push({ tone: 'sky', icon: 'info', title: 'About your medicine', text: SAFETY.meds });
  if (flags.ed) out.push({ tone: 'violet', icon: 'leaf', title: 'Numbers stay hidden', text: `${SAFETY.calm} In treatment now, fainting, or losing weight without trying? Talk to your care team before you train or change how you eat. ${SAFETY.help}` });
  if (flags.snoring) out.push({ tone: 'sky', icon: 'moon', title: 'Worth mentioning to a doctor', text: 'Loud snoring, gasping or daytime sleepiness can be sleep apnea. It drains energy and sex drive, and it is treatable.' });
  if (!out.length) out.push({ tone: 'lime', icon: 'check', title: 'All clear', text: GUIDE.before_day_1.all_no });
  return out;
}

/** null when training may start, else { level: 'todo' | 'stop' | 'doctor', title, text }. */
export function trainingGate(state) {
  const h = state.health || {};
  if (!healthDone(state)) return { level: 'todo', title: 'Health questions first', text: SAFETY.todo };
  const f = h.flags || {};
  if (h.cleared || !(f.stop || f.doctor)) return null;
  if (f.stop) return { level: 'stop', title: 'See a doctor first', text: `${GUIDE.before_day_1.yes_to_chest_pain_fainting_or_breathlessness} ${HELD}` };
  if (f.preg) return { level: 'doctor', title: 'Talk to your doctor or midwife first', text: PREG };
  return { level: 'doctor', title: 'Talk to a doctor before day 1', text: GUIDE.before_day_1.any_other_yes };
}

/** A long-term condition or daily medicine: low blood sugar can look like a craving. */
export const sugarRisk = (state) => !!(state.health?.flags?.medical || state.health?.flags?.meds);

/** True while the answers say: no exercise at all, walking included, until a doctor agrees. */
export const walkingOnHold = (state) => !!(state.health?.flags?.stop && !state.health?.cleared);
