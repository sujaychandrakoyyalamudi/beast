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
  { id: 'eating', ask: 'Have you ever had an eating disorder, or does counting food make you anxious?' },
  { id: 'snore', ask: 'Do you snore loudly, gasp in your sleep, or feel sleepy most days even after 7 hours?' },
];

export const allAnswered = (a) => QUESTIONS.every((q) => typeof a[q.id] === 'boolean');

/** answers -> flags. stop: no exercise until cleared. doctor: talk to a doctor before day 1.
    medical: food targets stay hidden until a clinician agrees. ed: numbers hidden. snoring: worth a check. */
export function judge(a) {
  const stop = !!(a.q2 || a.q3 || a.q4);
  const doctor = stop || !!(a.q1 || a.q5 || a.q6 || a.q7);
  return { stop, doctor, medical: !!(a.q1 || a.q5 || a.q7), meds: !!a.q5, ed: !!a.eating, snoring: !!a.snore };
}

/** Plain-language results for the flags that are set. [{ tone, title, text }] */
export function healthNotes(flags) {
  const out = [];
  if (flags.stop) out.push({ tone: 'rose', icon: 'sos', title: 'See a doctor first', text: GUIDE.before_day_1.yes_to_chest_pain_fainting_or_breathlessness });
  else if (flags.doctor) out.push({ tone: 'amber', icon: 'heart', title: 'Talk to a doctor before day 1', text: GUIDE.before_day_1.any_other_yes });
  if (flags.medical) out.push({ tone: 'amber', icon: 'fuel', title: 'Food targets wait for a check', text: SAFETY.medical });
  if (flags.meds) out.push({ tone: 'sky', icon: 'info', title: 'About your medicine', text: SAFETY.meds });
  if (flags.ed) out.push({ tone: 'violet', icon: 'leaf', title: 'Numbers stay hidden', text: `${SAFETY.calm} ${SAFETY.help}` });
  if (flags.snoring) out.push({ tone: 'sky', icon: 'moon', title: 'Worth mentioning to a doctor', text: 'Loud snoring, gasping or daytime sleepiness can be sleep apnea. It drains energy and sex drive, and it is treatable.' });
  if (!out.length) out.push({ tone: 'lime', icon: 'check', title: 'All clear', text: GUIDE.before_day_1.all_no });
  return out;
}

/** null when training may start, else { level: 'todo' | 'stop' | 'doctor', title, text }. */
export function trainingGate(state) {
  const h = state.health || {};
  if (!h.done) return { level: 'todo', title: 'Health questions first', text: SAFETY.todo };
  const f = h.flags || {};
  if (h.cleared || !(f.stop || f.doctor)) return null;
  return f.stop
    ? { level: 'stop', title: 'See a doctor first', text: GUIDE.before_day_1.yes_to_chest_pain_fainting_or_breathlessness }
    : { level: 'doctor', title: 'Talk to a doctor before day 1', text: GUIDE.before_day_1.any_other_yes };
}
