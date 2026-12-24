/* Turns a built session (logic/program.js) into the linear list of steps the player runs.
   Step kinds: timed | guided | work | rest | test | finish. */
import { exName } from './exinfo.js';

const BOX = [
  { label: 'Breathe in', s: 4, to: 1 },
  { label: 'Hold', s: 4, to: 1 },
  { label: 'Breathe out', s: 4, to: 0.45 },
  { label: 'Hold', s: 4, to: 0.45 },
];

const TEST_NAMES = {
  toe_touch: 'Toe touch',
  wall_angel: 'Wall angel',
  deep_squat: 'Deep squat hold',
  pushups: 'Push-ups',
  chair_squats: 'Chair squats',
  door_rows: 'Door-frame rows',
  plank_s: 'Plank hold',
  sl_bridge: 'Single-leg bridge',
};
export const testName = (id) => TEST_NAMES[id] || id;

/** Steps for a list of routine entries ({ ex, s, per_side, reps, sets, note }). */
function routine(list, gap, section, rehearsal) {
  const out = [];
  for (const s of list || []) {
    if (s.ex === 'rehearsal') {
      const moves = rehearsal || [];
      const each = Math.max(12, Math.round(s.s / Math.max(1, moves.length)));
      for (const m of moves) {
        const reps = m.reps || (m.perSide ? 3 : 5);
        out.push({
          kind: 'timed',
          section,
          ex: m.ex,
          name: 'Practice: ' + (m.title && !m.reps ? m.title : exName(m.ex)),
          note: m.reps && m.title ? m.title : m.load ? "Use today's bag" : 'One level easier than today',
          hint: `${reps} slow reps${m.perSide ? ' per side' : ''}`,
          sec: each,
          lead: gap,
          practice: true,
        });
      }
      continue;
    }
    if (s.ex === 'box-breathing') {
      out.push({ kind: 'guided', section, ex: 'box-breathing', name: 'Box breathing', note: 'In 4, hold 4, out 4, hold 4', pattern: BOX, cycles: Math.max(1, Math.round(s.s / 16)), from: 0.45, lead: gap });
      continue;
    }
    const mk = (side) => ({
      kind: 'timed',
      section,
      ex: s.ex,
      name: exName(s.ex),
      note: s.note || '',
      hint: s.reps ? `${s.reps} reps${s.per_side ? ' per side' : ''}` : '',
      sec: s.s,
      lead: gap,
      side,
    });
    for (let k = 0; k < (s.sets || 1); k++) {
      if (s.per_side) out.push(mk('left'), mk('right'));
      else out.push(mk(null));
    }
  }
  return out;
}

function strength(session) {
  const out = routine(session.warmup.steps, session.warmup.gap, 'Warm-up', session.rehearsal);
  const nb = session.blocks.length;
  const rated = !session.light && !session.reduced;
  session.blocks.forEach((b, bi) => {
    const section = nb > 1 ? `Block ${bi + 1} of ${nb}` : 'Main work';
    for (let r = 0; r < b.rounds; r++) {
      b.items.forEach((it, ii) => {
        const base = {
          kind: 'work',
          section,
          block: bi,
          round: r,
          rounds: b.rounds,
          key: it.key,
          set: r,
          sets: b.rounds,
          ex: it.ex,
          name: it.title || exName(it.ex),
          variant: it.variant,
          unit: it.unit,
          goal: it.goals[Math.min(r, it.goals.length - 1)],
          range: it.range,
          perSide: it.perSide,
          tempo: it.tempo,
          secPerRep: it.secPerRep,
          load: it.load,
          leave: it.leave,
          last: it.last,
          ladder: it.ladder,
          frozen: it.frozen,
        };
        if (it.unit === 'sec' && it.perSide) out.push({ ...base, side: 1 }, { ...base, side: 2 });
        else out.push(base);
        const lastItem = ii === b.items.length - 1;
        const lastRound = r === b.rounds - 1;
        const endOfMain = lastItem && lastRound && bi === nb - 1;
        let sec = b.restBetween;
        let label = 'Change over';
        if (lastItem && !lastRound) {
          sec = b.restAfter;
          label = 'Rest';
        } else if (lastItem && !endOfMain) {
          sec = 30;
          label = 'Set up the next block';
        } else if (endOfMain) {
          sec = 30;
          label = session.finisher ? 'Next: the Engine' : 'Main work done';
        }
        out.push({ kind: 'rest', section, sec, label, log: { key: it.key, set: r }, rate: lastRound && rated && it.ladder && !it.frozen ? it.key : null, endOfRound: lastItem, endOfMain, block: bi });
      });
    }
  });
  const f = session.finisher;
  if (f) {
    for (let s = 0; s < f.sets; s++) {
      const section = f.sets > 1 ? `Engine ${s + 1} of ${f.sets}` : 'Engine';
      f.moves.forEach((m, i) => {
        out.push({ kind: 'timed', section, ex: m, name: exName(m), note: `Effort ${f.rpe}. Smooth, not all-out.`, sec: f.work, lead: i === 0 ? 5 : 0, engine: { set: s, idx: i, n: f.moves.length } });
        out.push({ kind: 'timed', section, ex: 'march', name: 'Easy pace', note: 'Keep moving, breathe out long', sec: f.easy, lead: 0, easy: true, inEngine: true });
      });
      if (s < f.sets - 1) out.push({ kind: 'rest', section, sec: f.restBetweenSets, label: 'Rest before the next Engine set', inEngine: true });
    }
    out.push({ kind: 'rest', section: 'Engine', sec: 30, label: 'Engine done', rate: 'engine', inEngine: true });
  }
  out.push(...routine(session.cooldown.steps, session.cooldown.gap, 'Cool-down'));
  return out;
}

function test(session) {
  const out = routine(session.warmup.steps, session.warmup.gap, 'Warm-up', session.rehearsal);
  const n = session.tests.length;
  session.tests.forEach((t, i) => {
    const section = `Test ${i + 1} of ${n}`;
    out.push({ kind: 'test', section, test: t, ex: t.ex, name: testName(t.id) });
    if (t.rest_s) out.push({ kind: 'rest', section, sec: t.rest_s, label: 'Rest' });
  });
  out.push(...routine(session.cooldown.steps, session.cooldown.gap, 'Cool-down'));
  return out;
}

function quick(q) {
  const out = routine(q.warmup, q.gap, 'Warm-up');
  for (let r = 0; r < q.rounds; r++) {
    for (const st of q.stations) {
      out.push({ kind: 'timed', section: `Round ${r + 1} of ${q.rounds}`, ex: st.ex, name: st.title || exName(st.ex), note: st.note || 'Steady pace. Stop with 3 reps in the tank.', sec: q.work, lead: q.change, station: true });
    }
  }
  out.push(...routine(q.steps, q.gap, q.title));
  out.push(...routine(q.cooldown, q.gap, 'Cool-down'));
  return out;
}

function plain(session) {
  if (session.kegel) {
    const k = session.kegel;
    return [
      {
        kind: 'guided',
        section: session.title,
        ex: 'kegel',
        name: 'Slow squeezes',
        note: 'Squeeze as if stopping the flow of urine, and lift. Keep breathing. Belly, glutes and thighs stay soft.',
        pattern: [
          { label: 'Squeeze and lift', s: k.hold_s, to: 0.45 },
          { label: 'Let go fully', s: k.relax_s, to: 1 },
        ],
        cycles: k.slow,
        from: 1,
        lead: 5,
      },
      {
        kind: 'guided',
        section: session.title,
        ex: 'kegel',
        name: 'Quick squeezes',
        note: 'Fast and firm, then let go completely each time.',
        pattern: [
          { label: 'Squeeze', s: 1, to: 0.45 },
          { label: 'Release', s: 1, to: 1 },
        ],
        cycles: k.quick,
        from: 1,
        lead: 4,
      },
    ];
  }
  return routine(session.steps, session.gap, session.title);
}

/** The steps of a session, ending with a finish step. */
export function compileSteps(session) {
  const out = session.kind === 'strength' ? strength(session) : session.kind === 'test' ? test(session) : session.kind === 'quick' ? quick(session) : plain(session);
  out.push({ kind: 'finish', section: 'Done' });
  out.forEach((s, i) => (s.i = i));
  return out;
}

/** Planned seconds of a step (work steps: at their goal). */
export function stepSeconds(s) {
  if (s.kind === 'timed' || s.kind === 'rest') return (s.sec || 0) + (s.lead || 0);
  if (s.kind === 'guided') return s.cycles * s.pattern.reduce((a, p) => a + p.s, 0) + (s.lead || 0);
  if (s.kind === 'work') {
    const per = s.secPerRep || (s.tempo ? s.tempo.reduce((a, b) => a + b, 0) : 3);
    return s.unit === 'sec' ? s.goal : s.goal * per * (s.perSide ? 2 : 1);
  }
  if (s.kind === 'test') return s.test.budget_s || 45;
  return 0;
}
