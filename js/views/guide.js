/* Guide: the rules of the program, readable in the app. #/guide = index, #/guide/<topic> = one topic, #/guide/<topic>/<part> = opens at a part.
   Numbers and lists come from data/program.js, so they always match what the app does. The wording here is for reading on a phone. */
import { store } from '../core/store.js';
import { html, mount, on, $, plural, round } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { dayKey } from '../core/dates.js';
import { imperial, weightLb, cmShow, cmUnit, kgShow, kgUnit } from '../core/units.js';
import { haptics } from '../core/audio.js';
import { launch } from './player.js';
import { fig, drawFigs, oneUnit } from './progress.js';
import { gated, startRoutine } from '../ui/startflow.js';
import { exName, hasEx } from '../logic/exinfo.js';
import { testName } from '../logic/steps.js';
import { breakOn, isCalm, walkTarget } from '../logic/nutrition.js';
import { buildIndoorWalk, buildRoutine, eventInfo, flagsOf, LADDERS } from '../logic/program.js';
import { PROGRAM as P, GUIDE as G } from '../data/program.js';
import * as L from '../logic/progress.js';

/* ----------------------------------------------------------- small parts */

const capital = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const dot = (t) => (/[.!?]$/.test(t) ? t : t + '.');
const num = (n) => n.toLocaleString('en-US');
const span = (a) => (a[0] === a[1] ? `${a[0]}` : `${a[0]}-${a[1]}`);
/** 2-4 cm, or the same in inches rounded to half an inch. */
const len = (a, b) => (imperial() ? `${Math.round(a * 0.7874) / 2}-${Math.round(b * 0.7874) / 2} in` : `${a}-${b} cm`);

const h = (text, id) => html`<h2${id ? html` id="pg-g-${id}"` : ''}>${text}</h2>`;
const lead = (t) => html`<p class="lead">${t}</p>`;
const say = (t) => html`<p>${t}</p>`;
const soft = (t) => html`<p class="soft">${t}</p>`;
const bul = (a) => html`<ul class="bul">${a.map((x) => html`<li>${x}</li>`)}</ul>`;
const steps = (a) => html`<ol class="steps">${a.map((x) => html`<li>${x}</li>`)}</ol>`;
/** "If this, then that": a colored edge, a bold condition, a plain answer. */
const rule = (tone, when, then, big) => html`<div class="pg-rule ${tone}"><div class="w${big ? ' big' : ''}">${when}</div>${then ? html`<div class="r">${then}</div>` : ''}</div>`;
/** Table. head: strings, rows: { cells, here }. Every column after the first is right-aligned numbers when num is set. */
const grid = (head, rows, { num: n = true, hot = -1, cls = '' } = {}) => html`<table class="pg-grid ${cls}">
  <tr>${head.map((x, i) => html`<th class="${n && i ? 'n' : ''}${i === hot ? ' hot' : ''}">${x}</th>`)}</tr>
  ${rows.map((r) => html`<tr class="${r.here ? 'here' : ''}">${r.cells.map((x, i) => html`<td class="${n && i ? 'n' : ''}${i === hot ? ' hot' : ''}">${x}</td>`)}</tr>`)}
</table>`;
/** A row that opens. */
const fold = (pic, title, sub, body) => html`<details class="pg-fold"><summary>${pic}<div class="grow"><div class="t">${title}</div>${sub ? html`<div class="s">${sub}</div>` : ''}</div>${icon('down', 'chev')}</summary><div class="in">${body}</div></details>`;
const ico = (name, color = '') => html`<span class="ico ${color}">${icon(name)}</span>`;
const row = (to, ic, color, title, sub) => html`<button class="item" data-act="go" data-to="${to}">${ico(ic, color)}<div class="grow"><div class="t">${title}</div>${sub ? html`<div class="s">${sub}</div>` : ''}</div>${icon('right', 'chev')}</button>`;
const start = (act, id, ic, color, title, sub) => html`<button class="item" data-act="${act}" data-id="${id}" data-hap>${ico(ic, color)}<div class="grow"><div class="t">${title}</div><div class="s">${sub}</div></div><span class="pg-go">${icon('play')}</span></button>`;
const helpRow = (sub) => html`<button class="pg-sos" data-act="go" data-to="guide/help">${ico('sos', 'rose')}<div class="grow"><div class="t">Stop and get help</div><div class="s">${sub}</div></div>${icon('right', 'chev')}</button>`;

/* ---------------------------------------------------------------- topics */

const TOPICS = {
  start: {
    title: 'How the program works',
    sub: 'Phases, weeks, light weeks, tests',
    ic: 'list',
    more: ['effort', 'levels', 'tests', 'missed'],
    body(c) {
      const codes = Object.entries(P.sessions[c.phase.id]).filter(([k]) => 'ABCD'.includes(k));
      return html`${lead('26 weeks in six phases, three sessions a week. The app picks every exercise. You do the sets and tap how they felt.')}
        ${h('The six phases')}
        <div class="list">${P.phases.map((p) => html`<div class="item tall pg-phase${c.on && p === c.phase ? ' here' : ''}"><span class="wk"><b>${p.weeks[0]}-${p.weeks[1]}</b>weeks</span><div class="grow"><div class="t">${p.name}${c.on && p === c.phase ? html` <span class="tag lime">Week ${c.st.week}</span>` : ''}</div><div class="s">${p.purpose.replace(/\brungs\b/g, 'levels')}</div></div></div>`)}</div>
        ${h('A normal week')}
        <div class="list">${codes.map(([k, x]) => html`<div class="item"><span class="pg-code">${k}</span><div class="grow"><div class="t">${x.title}</div>${k === 'D' ? html`<div class="s">Optional 4th day</div>` : ''}</div></div>`)}</div>
        ${soft(`${codes.some(([k]) => k === 'D') ? '' : 'From week 5 there is an optional 4th day. '}Leave a day between sessions. Two days in a row is fine once a week. Keep one day a week free of training. Walks and stretching fit on any day.`)}
        ${h('When a week counts')}
        ${rule('lime', '3 sessions within 7 days', 'At least 2 of them are A, B, C or the test. One Quick 10 or 4th day can fill the last place.')}
        ${rule('', 'Not enough this time', 'The same week comes again. You keep every level, and on the second try 2 main sessions are enough.')}
        ${rule('sky', 'Done early', 'Good. Walk and stretch until day 7, then the next week starts.')}
        ${h('Light weeks', 'light')}
        ${say('Every 4th week is light: about half the sets, 2 reps less in each, no Engine. Levels rest. This is when your body catches up, so do not add extra work.')}
        ${say('It ends with the fitness test. A light week never repeats, even when you miss a session.')}
        ${h('After week 26')}
        ${say('First one easy week. Then weeks 13 to 20 repeat for as long as you like, from the levels you have.')}
        ${soft(`Only want to hold what you built? ${G.after_week_26.minimum_to_hold.core_sessions_per_week} sessions a week with ${G.after_week_26.minimum_to_hold.rounds_per_block} rounds, plus about ${num(G.after_week_26.minimum_to_hold.steps)} steps a day, are enough.`)}`;
    },
  },

  effort: {
    title: 'How hard to train',
    sub: 'The effort tap, and when to end a set',
    ic: 'sliders',
    more: ['levels', 'tempo', 'ready'],
    body(c) {
      const leave = c.st.def.leave;
      const per = P.phases.map((p) => {
        const seq = P.weeks.filter((w) => w.phase === p.id && w.type === 'build').map((w) => w.leave);
        const runs = seq.filter((x, i) => !i || x !== seq[i - 1]);
        return { here: c.on && p === c.phase && !c.st.light, cells: [p.name, `weeks ${p.weeks[0]}-${p.weeks[1]}`, runs.length < 3 ? runs.join(', then ') : runs.join(', ')] };
      });
      return html`${lead('After each exercise the app asks one thing: how many more clean reps could you have done?')}
        <div class="pg-tap3"><div><b>Easy</b><span>4 or more</span></div><div><b>Solid</b><span>1 to 3</span></div><div><b>Hard</b><span>0, or my form broke</span></div></div>
        <div class="card mt12">${grid(['', 'Easy', 'Solid', 'Hard'], [{ cells: ['Holds', '15+ s left', '5-14 s left', 'under 5 s'] }, { cells: ['Engine', 'full sentences', 'short phrases', 'had to stop'] }], { num: false })}</div>
        ${soft('From week 2 on, most sets should feel solid. Hard now and then is fine, but it is never the goal. Tap what was true: the next session is built from it.')}
        ${h('When to end a set')}
        ${soft('Stop at whichever comes first:')}
        <div class="mt12">${steps(['You reach the top number of the range.', c.on ? html`You have ${plural(leave, 'clean rep')} left. That is this week's number.` : 'You are down to the reps to keep in reserve. The table below shows how many.', 'A rep loses its form. That one was the last.'])}</div>
        ${h('Reps to keep in reserve')}
        <div class="card">${grid(['Phase', '', 'Stop with'], [...per, { here: c.on && c.st.light, cells: ['Light weeks', '', '4'] }])}</div>
        ${soft(`Shoulder and leg exercises: always ${P.leave_floor.squat} or more.`)}
        ${h('The numbers on the screen')}
        <div class="card">${grid(['Example', ''], [{ cells: ['Range', '8-12'] }, { cells: ['Last time', '11 / 10 / 9'] }, { here: true, cells: ['Goal today', '12 / 11 / 10'] }])}</div>
        ${soft('The goal is last time plus a little: 1 rep more after solid, 3 more after easy, the same again after hard. For holds it is 5 or 10 seconds.')}
        ${h('One side at a time')}
        ${say('Start with the weaker side. Log its number. Then match it on the other side.')}`;
    },
  },

  levels: {
    title: 'Levels',
    sub: 'How exercises get harder, or easier',
    ic: 'up',
    more: ['effort', 'tests', 'progress'],
    body(c) {
      return html`${lead('Every exercise is a ladder of small steps. You climb when you own a step, not when the calendar says so.')}
        ${h('What moves you')}
        ${rule('lime', 'Target met, felt easy', 'You move up right away.')}
        ${rule('lime', 'Target met, felt solid', 'Do it two sessions in a row, then you move up.')}
        ${rule('', 'Not there yet', 'Same level. The goal grows by a rep or a few seconds.')}
        ${rule('amber', 'Too hard, twice in a row', 'Rated hard, with a set below the range: one level down for now. The range there gets 3 reps (or 10 s) longer, so the next step up sticks.')}
        ${h('What "target met" means')}
        <div class="pg-need pg-need0"><div class="b">Example: 8-12 reps</div><ol><li class="hit"><b>12</b><span>set 1</span></li><li class="hit"><b>10+</b><span>set 2</span></li><li class="hit"><b>10+</b><span>set 3</span></li></ol></div>
        ${soft('Set 1 reaches the top of the range. Sets 2 and 3 stay within 2 reps of it, or 5 seconds for holds. A 4th set is a bonus and never counts against you.')}
        ${h('The first three sessions')}
        ${say('A new exercise settles fast: you can move up every session, and one miss is enough to step down. After that it is one level-up in 7 days at most. Added weight always waits the 7 days, and loaded one-leg moves open with the later phases.')}
        ${h('When levels rest', 'rest')}
        ${bul(['Light weeks, and the last week of the program', 'Days with the easier version', 'Quick 10 sessions', 'The first sessions after a break', 'The last 14 days before your event', 'Days with only one set of an exercise'])}
        ${h('Stuck?', 'stuck')}
        ${rule('amber', 'No progress in 6 sessions', G.stall_tip.show)}
        ${h('At the top of a ladder')}
        ${say('Nothing harder left? The range grows instead: 2 more reps at a time, up to 20, or 10 more seconds, up to 90.')}
        ${c.on ? html`<button class="btn block mt24" data-act="go" data-to="progress/levels">${icon('trend')} See my levels</button>` : ''}`;
    },
  },

  tempo: {
    title: 'Tempo and rest',
    sub: 'How fast to move, how long to rest',
    ic: 'timer',
    more: ['effort', 'engine'],
    body() {
      const [down, , up] = G.tempo.default;
      const s = (t) => String(t).split(',')[0];
      return html`${lead(`Down for ${down}, up for ${up}. Never drop.`)}
        <div class="card pg-pace"><div class="rail"><i></i></div><div class="grow"><div class="b">Follow the dot</div><div class="sm muted mt4">One rep takes about ${down + up} seconds. The way down builds as much as the way up.</div></div></div>
        ${soft('Some exercises use a slower tempo or a pause. The exercise screen shows it.')}
        ${h('Breathing')}
        ${bul(['In on the way down, out on the way up.', 'In holds, keep breathing. Never hold your breath.'])}
        ${h('Rest')}
        <div class="card">${grid(['When', 'How long'], [{ cells: ['Between two paired exercises', `${s(G.rest.between_paired_moves_s)} s`] }, { cells: ['After a round', `${G.rest.after_a_round_s} s`] }, { cells: ['Not ready yet?', '+30 s, any time'] }])}</div>
        ${soft('That looks short, but paired exercises use different muscles. Each muscle still gets about 1.5 to 3 minutes between its own sets.')}`;
    },
  },

  tests: {
    title: 'Fitness tests',
    sub: 'Eight short tests, every 4th week',
    ic: 'target',
    more: ['progress', 'levels'],
    body(c) {
      const T = P.test;
      const next = L.nextTest(c.s, c.today);
      const weeks = P.weeks.filter((w) => w.order.includes('TEST')).map((w) => w.w);
      const max = (t) => {
        const k = L.testKind(t.id);
        if (k === 'score') return `scored 0 to ${L.testMax(t.id)}`;
        const cap = typeof t.cap === 'object' ? `${t.cap.day_1} s on day 1, later ${t.cap.later} s` : `${L.testMax(t.id)}${k === 'sec' ? ' s' : t.id === 'sl_bridge' ? ' per side' : ' reps'}`;
        return `up to ${cap}`;
      };
      const test = (t) =>
        fold(
          fig(t.ex),
          testName(t.id),
          max(t),
          html`${say(oneUnit(t.how))}
            ${t.log && t.log.category ? html`<div class="mt12">${grid(['Score', ''], Object.entries(t.log.category).map(([k, x]) => ({ cells: [k, capital(x)] })), { num: false })}</div>` : ''}
            ${t.id === 'deep_squat' ? soft('Heels came up? Then it counts as 0. That is common, and it improves.') : ''}
            ${t.stop_if ? html`<p class="mt12"><b>Stop when</b> ${dot(t.stop_if)}</p>` : ''}
            ${hasEx(t.ex) ? html`<button class="btn sm mt12 pg-tall" data-act="go" data-to="ex/${t.ex}">${icon('play')} See the exercise</button>` : ''}`,
        );
      return html`${lead('Day 1, then every 4th week. The tests set your levels and show what changed. All eight take about 20 minutes.')}
        <div class="pg-wks">${weeks.map((w) => html`<span class="${c.on && next && w === next.week ? 'next' : c.on && w < c.st.week ? 'past' : ''}">${w}</span>`)}</div>
        <p class="xs dim mt8">Test weeks${c.on && next ? `. Your next one: ${next.now ? 'this week' : `week ${next.week}`}` : ''}</p>
        ${h('Before you start')}
        ${bul(['Same time of day if you can, and not after a big meal.', 'At least one day after hard training.', 'Barefoot, or the same shoes each time.', html`<b>Day 1:</b> stop with 1 or 2 clean reps left.`, html`<b>Later tests:</b> go to your last clean rep, never past it.`])}
        <div class="mt16">${rule('rose', 'Stop all tests', `At any chest pain or pressure, dizziness, feeling faint, unusual breathlessness, or sharp or joint pain.`)}</div>
        ${h('Can you move well?')}
        <div class="list">${T.tests.filter((t) => L.MOBILITY_TESTS.includes(t.id)).map(test)}</div>
        ${h('How strong are you?')}
        <div class="list">${T.tests.filter((t) => L.STRENGTH_TESTS.includes(t.id)).map(test)}</div>
        ${h('What a test changes')}
        ${say('If you can do more, your level moves up. A test never moves you down. The one exception: after 28 days or more without training it sets your levels fresh.')}
        ${say(`At ${L.testMax('chair_squats')} chair squats, ${L.testMax('door_rows')} door-frame rows, a ${L.testMax('plank_s')} s plank or ${L.testMax('sl_bridge')} bridges per side you stop. From there, your levels show the gains.`)}
        ${h('Missed a test?')}
        ${say('It comes first the next week, in place of session A.')}
        ${h('Extra: the one-mile walk')}
        ${say('On a walking day in the same week, walk 1 mile (1.6 km) briskly on flat ground. Write down your time and your pulse at the end. Faster at the same pulse means fitter.')}`;
    },
  },

  progress: {
    title: 'What good progress looks like',
    sub: 'Typical gains, and tips when stuck',
    ic: 'trend',
    more: ['tests', 'levels', 'flex'],
    body(c) {
      const W = [4, 8, 12, 24];
      const g = G.good_progress.weeks;
      const at = c.on && c.s.tests.length ? L.checkpoint(c.s).week : 0;
      const hot = W.indexOf(at) + 1 || -1;
      const cell = (id, w, f) => (g[w][id] === 'cap' ? 'limit' : f(g[w][id]));
      const gain = (id) => W.map((w) => cell(id, w, (x) => `+${span(x)}`));
      const tests = [
        ['Push-ups', ...gain('pushups')],
        ['Chair squats', ...gain('chair_squats')],
        ['Door rows', ...gain('door_rows')],
        ['Plank (s)', ...gain('plank_s')],
        ['Bridges', ...gain('sl_bridge')],
        [`Toe touch (${cmUnit()})`, ...W.map((w) => cell('toe_touch_cm', w, (x) => `+${span(x.map((v) => (imperial() ? Math.round(cmShow(v, 2) * 2) / 2 : v)))}`))],
      ];
      const kg = (x) => span(x.map((v) => (weightLb() ? Math.round(kgShow(-v, 2)) : Math.round(-v * 2) / 2)));
      const cm = (x) => span(x.map((v) => round(cmShow(-v, 2), 1)));
      const head = ['By week', ...W];
      return html`${lead('Steady, not spectacular. These are typical gains since day 1. They are a guide, not a target you must hit.')}
        ${h('Strength and movement')}
        <div class="card">${grid(head, tests.map((cells) => ({ cells })), { hot, cls: 'tight' })}</div>
        ${soft('Limit: many people reach the end of the test by then. From there, watch your levels.')}
        ${c.losing
          ? html`${h('Body: how much less')}
            <div class="card">${grid(head, [{ cells: [`Weight (${kgUnit()})`, ...W.map((w) => kg(L.typicalKg(c.s, g[w].weight_kg)))] }, { cells: [`Waist (${cmUnit()})`, ...W.map((w) => cm(g[w].waist_cm))] }], { hot, cls: 'tight' })}</div>
            <div class="mt12">${rule('amber', 'Falling too fast?', 'More than 1% of your body weight a week for 2 weeks, or 2 exercises stepping back in the same 2 weeks: eat a little more, and do not add cardio.')}</div>`
          : ''}
        ${h('Stretching takes longer')}
        ${timeline()}
        ${h('If you are stuck', 'stuck')}
        ${rule('', 'Strength: nothing moves for 6 sessions', G.stall_tip.show)}
        ${stuckRules()}
        ${h('How to look at it')}
        ${bul([
          'Compare with day 1, not with last week.',
          ...(c.calm ? ['Judge a month, not a day.'] : ['Weigh in on three mornings a week and watch the 7-day average. One day says nothing.', 'Measure your waist every 2 to 4 weeks. It often moves when the scale does not.']),
          'Sleep, stress and a busy week show up in your numbers. That is normal.',
        ])}
        ${c.on ? html`<button class="btn block mt24" data-act="go" data-to="progress">${icon('trend')} Open my progress</button>` : ''}`;
    },
  },

  engine: {
    title: 'The Engine',
    sub: 'Short intervals for stamina',
    ic: 'bolt',
    more: ['effort', 'steps'],
    body(c) {
      const now = c.on ? c.levels().find((x) => x.id === 'cond') : null;
      const cap = LADDERS.cond.max_rung_by_phase;
      return html`${lead('A short interval block at the end of a session. It starts in week 6 in session C, and in the optional 4th day from week 5.')}
        ${h('How hard')}
        ${say('Work at the effort on the screen, not all-out. The last interval should look as clean as the first.')}
        ${h('The five levels')}
        <div class="card">${grid(['Level', 'Work', 'Easy', 'Rounds', 'Effort'], LADDERS.cond.rungs.map((r) => ({ here: !!now && now.active && now.rung === r.r, cells: [r.title, `${r.work_s} s`, `${r.easy_s} s`, r.moves.length, r.rpe.replace(' of 10', '')] })))}</div>
        ${soft(`Effort is on a scale of 10. New levels open with the phases: up to ${cap.P2} in Build, ${cap.P3} in Muscle, ${cap.P4} in Strength, ${cap.P5} from Athletic on.`)}
        ${h('Quiet and easy on the joints')}
        ${say('There are no jumps in this plan. High knees is the only move with a light hop. You can swap any move:')}
        <div class="card mt12">${grid(['Instead of', 'Do'], [['High knees', 'March in place'], ['Squat thrusts', 'Step jacks'], ['Mountain climbers', 'The same move, slowly']].map((cells) => ({ cells })), { num: false })}</div>
        ${h('Running late?')}
        ${say(`Main work took longer than ${P.time_guard.clock_at_end_of_main_work_over_min} minutes? Skip the Engine and cool down. The session still counts in full.`)}`;
    },
  },

  missed: {
    title: 'Missed sessions and time off',
    sub: 'Pick up again without starting over',
    ic: 'refresh',
    more: ['start', 'ill', 'ready'],
    body() {
      return html`${lead('Missed one? Do the next one in order. Never two in one day to catch up.')}
        ${rule('lime', 'Short on time today', 'Do a Quick 10 now and the full session tomorrow. It counts as a session once a week, and it never changes your levels.')}
        ${h('Back after a break')}
        ${soft('Count the days since your last session. The app sets this up for you when you come back.')}
        <div class="mt12">
          ${rule('lime', 'Up to 6 days', 'Carry on where you are.')}
          ${rule('sky', '7 to 13 days', 'Same week, same levels. The first 2 sessions have one round less, and levels rest.')}
          ${rule('amber', '14 to 27 days', 'Every exercise goes one level down. One easy week: 2 rounds at most, stop with 4 reps left, no Engine. Then you carry on with the same week.')}
          ${rule('rose', '28 days or more', 'Do the fitness test again, stopping with 1 or 2 clean reps left, and use its levels even if they are lower. Then one easy week: 2 rounds at most, 4 reps left, no Engine. After that the phase you were in starts over. More than 8 weeks off? The program starts again at week 1.')}
        </div>
        ${soft('Strength comes back much faster than it was built. Going easy for a week costs you nothing.')}`;
    },
  },

  ready: {
    title: 'The ready check',
    sub: 'Four questions before each session',
    ic: 'check',
    more: ['pain', 'ill', 'effort'],
    body() {
      return html`${lead("Ten seconds before a session, so today's training fits today's body. The first line that is true decides.")}
        ${rule('rose', 'You feel ill', 'The illness rules decide. Fever or chest symptoms always mean rest.')}
        ${rule('rose', 'Joint pain of 4 or more out of 10', 'The pain rules come first.')}
        ${rule('amber', 'Under 5 hours of sleep, or drained', 'No full session. Pick Quick 10, Reset 10 or an easy 20-minute walk.')}
        ${rule('amber', 'Very sore muscles', 'If it is 7 or more out of 10, or changes how you move: rest today, or do active recovery. Every session here works the whole body.')}
        ${rule('sky', 'Under 6 hours of sleep, low energy or sore', 'The easier version: one round less, one more rep in reserve, no Engine. It counts in full, and your levels stay put.')}
        ${rule('lime', 'None of these', 'Go.')}`;
    },
  },

  pain: {
    title: 'Soreness or pain?',
    sub: 'How to tell, and what to do',
    ic: 'heart',
    more: ['ready', 'levels', 'ill'],
    body(c) {
      const [ok, change, stop] = G.soreness_or_pain.scale;
      return html`${lead('Sore muscles are part of getting stronger. Pain in a joint is not.')}
        ${rule('lime', 'Normal soreness', 'Dull, on both sides, in the middle of the muscle. It starts the next day, peaks on day 1 to 3 and eases once you move.')}
        ${rule('rose', 'Warning pain', 'Sharp, pinching or burning. On one side, in or near a joint. During a rep, or worse the next morning.')}
        ${h('What to do now')}
        ${soft('Rate the pain from 0 to 10.')}
        <div class="mt12">
          ${rule('lime', ok.pain, 'OK. Carry on.', true)}
          ${rule('amber', change.pain, 'Change it now: a smaller range, an easier level, or the swap. Tap "Can\'t do this" under the exercise.', true)}
          ${rule('rose', stop.pain.replace('6+', '6 or more,'), 'Stop that exercise today. Use its swap for 1 week, then try again one level lower.', true)}
        </div>
        ${h('The next morning')}
        ${say('Worse than before? Go one level down, and use the swap for 1 week.')}
        ${c.on ? soft('One level down: open Progress, tap the exercise under Strength levels, then "Go one level down".') : ''}
        ${h('When to see someone')}
        ${say('Pain that lasts more than 2 weeks or keeps coming back: see a doctor or a physical therapist.')}
        <div class="mt20">${helpRow('Numbness, a joint that gives way, chest pain and more')}</div>`;
    },
  },

  ill: {
    title: 'When you are ill',
    sub: 'Train, rest or see a doctor',
    ic: 'bed',
    more: ['missed', 'ready'],
    body() {
      return html`${lead('A mild cold is no reason to stop moving. A fever is.')}
        ${rule('sky', 'Only a runny nose or a mild head cold, no fever', 'An easy walk, Reset 10 or the easier version. Stop if you feel worse after the warm-up.')}
        ${rule('rose', 'Fever, cough or chest symptoms, body aches, stomach bug', 'No training. Rest.')}
        ${rule('amber', 'Coming back after a fever', 'Wait until the fever has been gone for 48 hours without medicine. The first 2 sessions have half the rounds: stop with 4 reps left, no Engine.')}
        ${rule('rose', 'Chest pain, racing heart or unusual breathlessness, during or after an illness', 'See a doctor before any training. Chest pain right now: call 911.')}
        ${h('In the app')}
        ${say('Switch on "I feel ill today" in the ready check and mark a sick day. When you come back, the app offers the shorter sessions for you.')}
        <div class="mt20">${helpRow('When it is an emergency')}</div>`;
    },
  },

  help: {
    title: 'Stop and get help',
    sub: 'Chest pain, fainting, sudden weakness: what to do now',
    ic: 'sos',
    more: ['pain', 'ill', 'heat'],
    body() {
      const x = G.stop_and_get_help;
      const care = (tone, title, list, after) => html`<div class="pg-rule pg-care ${tone}"><div class="w big">${title}</div>${bul(list.map(capital))}${after ? html`<div class="r mt8">${after}</div>` : ''}</div>`;
      return html`<div class="pg-help">
          <div class="k">Stop. Call 911 for:</div>
          ${bul(x.call_911.map((t) => capital(t.replace(' (heat stroke)', ''))))}
          <a href="tel:911">${icon('phone')} Call 911</a>
          <p>Sit or lie down while you wait. Do not drive yourself. Outside the US, call your local emergency number.</p>
        </div>
        ${care('rose', 'Go to the ER now', x.go_to_the_ER_now)}
        ${care('amber', 'See a doctor today', x.same_day_care)}
        ${care('sky', 'Book a doctor visit', x.book_a_doctor)}
        <div class="pg-rule mt12"><div class="w">Not sure which one?</div><div class="r">Treat it as the more urgent one.</div></div>
        ${soft('After anything on this page, train again only when a doctor says it is safe.')}
        <p class="xs dim mt12">Outside the US, call the local emergency number (112 in Europe).</p>`;
    },
  },

  heat: {
    title: 'Hot days',
    sub: 'When to walk, and when to stay in',
    ic: 'sun',
    more: ['steps', 'help'],
    body() {
      const u = imperial() ? '°F' : '°C';
      const at = (f) => (imperial() ? f : Math.round(((f - 32) * 5) / 9));
      const band = (from, next) => `${at(from)}-${at(next) - 1} ${u}`; // ends one degree below the next band
      return html`${lead('Go by the "feels like" number, not the plain temperature.')}
        ${rule('lime', `Below ${at(80)} ${u}`, 'Walk any time.', true)}
        ${rule('sky', band(80, 90), 'Shade, water and a slower pace. Up to 40 minutes.', true)}
        ${rule('amber', band(90, 103), 'Only before about 9 am or after sunset. Easy pace, up to 30 minutes. Or walk indoors.', true)}
        ${rule('rose', `${at(103)} ${u} or more`, 'Indoors only.', true)}
        ${soft(`Direct sun can feel up to ${imperial() ? '15 °F' : '8 °C'} hotter than the number in the app.`)}
        ${h('The first hot week of the year')}
        ${say('Start with 10 minutes and add 5 minutes a day. After 1 to 2 weeks your body has adapted and full walks are fine again.')}
        ${h('Stop and cool down')}
        ${rule('amber', 'Dizzy, sick, cramps or chills', 'Stop, get into the shade or indoors, drink water and cool your skin.')}
        ${rule('rose', 'Confusion, collapse or very hot skin', 'This can be heat stroke. Call 911, then cool the person with cold water or ice until help comes.')}
        ${h('Walk indoors instead')}
        ${say(`${G.indoor_swap.rounds} rounds of ${G.indoor_swap.steps[0].s / 60} minutes marching and ${G.indoor_swap.steps[1].s / 60} minute of step jacks. It counts as ${G.indoor_swap.counts_as_brisk_min} brisk minutes.`)}
        <div class="list mt12">${start('indoor', '', 'walk', 'mint', 'Indoor walk', '15 min, guided')}</div>`;
    },
  },

  event: {
    title: 'Before a big date',
    sub: 'The last two weeks, so you arrive fresh',
    ic: 'calendar',
    more: ['levels', 'start'],
    body(c) {
      const n = c.ev.days;
      return html`${lead('Two weeks are too short to build more. Rest and easy training let you show what you have.')}
        ${n != null && n >= 0 ? html`<div class="note mt12">${icon('calendar')}<div>${n === 0 ? 'Your date is today. Enjoy it.' : `${plural(n, 'day')} to go. The app follows this plan by itself.`}</div></div>` : ''}
        ${h('The countdown')}
        ${rule('sky', 'From 14 days before', 'No level-ups and no new exercises.')}
        ${rule('sky', 'From 7 days before', 'No more fitness tests.')}
        ${rule('amber', '5 days before', 'The last day for a hard session.')}
        ${rule('amber', '4 days to 1 day before', 'Only light sessions, walks and stretching.')}
        ${rule('lime', 'On the day', 'An optional, easy pump-up in the morning: 3 short rounds with plenty in reserve. Skip it if you slept badly.')}
        ${n == null && !c.calm ? html`<button class="btn block mt24" data-act="go" data-to="welcome?edit=1">${icon('calendar')} Set a date</button><p class="xs dim center mt8">On the second page of the form: Your goal.</p>` : ''}`;
    },
  },

  steps: {
    title: 'Walking plan',
    sub: 'Steps, brisk minutes, easy ways',
    ic: 'walk',
    more: ['heat', 'posture'],
    body(c) {
      const t = walkTarget(c.s);
      const per = P.phases.map((p) => {
        const w = P.weeks.filter((x) => x.phase === p.id).map((x) => x.steps);
        const b = G.by_phase[p.id];
        const how = p.id === 'P6' ? 'Like Athletic. Week 26: easy walks only' : capital(b.how);
        return { here: c.on && p === c.phase, cells: [html`${p.name}<span class="how">${how}</span>`, span([Math.min(...w), Math.max(...w)].map(num)), span(b.brisk_min_per_week)] };
      });
      return html`${lead('Walking is the quiet half of the program. It trains your heart, helps you recover and adds up every single day.')}
        ${c.on ? html`<div class="card pg-week"><div><b>${num(t.steps)}</b><span>steps a day this week</span></div><div><b>${c.st.def.brisk}</b><span>brisk minutes this week</span></div></div>` : ''}
        ${h('What brisk means')}
        ${say('100 steps a minute or more. You can talk, but not sing.')}
        ${soft('Quick check: count your steps for 15 seconds. 25 or more is brisk. Any walk of 10 minutes or longer counts, on a treadmill too.')}
        ${h('Phase by phase')}
        <div class="card">${grid(['Phase', 'Steps a day', 'Brisk min a week'], per)}</div>
        ${h('Starting lower?')}
        ${bul(['Open the Health app, then Steps, then W. That is your daily average.', 'Week 1: your average plus 500 steps, but between 4,000 and 5,000.', 'Then add 500 a week until you meet the plan. Never more than 1,000 in one week.', 'Already above the plan? Keep your number.'])}
        ${soft('The average of the week counts, not single days. A 4,000 day is fine if the week adds up.')}
        ${h('Easy ways to get there')}
        ${bul(G.easy_ways.map((x) => dot(capital(x.replace('10-min', '10-minute').replace('5 min every hour', '5 minutes every hour')))))}
        ${h('Kind to your joints')}
        ${bul(['Add steps first, speed later. Never both in the same week.', 'Shin, foot or knee pain above 3 out of 10, or still there the next morning: hold your step target for a week and split walks into 10 to 15 minutes.', 'Wear supportive shoes. Mix concrete with grass or track when you can.'])}
        ${h('A bonus, not a target')}
        ${say('From week 17 you can go for 10,000 steps a day, about 3,500 of them brisk.')}`;
    },
  },

  posture: {
    title: 'Posture and desk breaks',
    sub: 'Strong back, less sitting still',
    ic: 'desk',
    more: ['flex', 'steps'],
    body(c) {
      const reset = (id, ic) => {
        const r = buildRoutine(c.s, id);
        const list = P.routines[id].steps;
        return fold(
          ico(ic, 'violet'),
          capital(r.title.replace(/^Desk reset \d: /, '')),
          `${r.estMin} min, ${plural(list.length, 'move')}`,
          html`${bul(list.map((x) => `${exName(x.ex)}, ${x.s} s${x.per_side ? ' each side' : ''}`))}<button class="btn sm mt12 pg-tall" data-act="routine" data-id="${id}">${icon('play')} Start</button>`,
        );
      };
      return html`${lead(G.posture_plan.message_on_screen)}
        ${h('What helps, in order')}
        ${steps([html`<b>Strength.</b> Rows and prone raises in sessions A, B and C. This is the main tool.`, html`<b>Breaks.</b> Stand up and move for 2 to 5 minutes about once an hour. A silent reminder helps.`, html`<b>Desk resets.</b> One each workday, two from week 5. Rotate the three below.`, html`<b>Neck.</b> Chin tucks are in the neck reset and in the morning flow.`])}
        ${h('The three desk resets')}
        <div class="list">${reset('desk_neck', 'desk')}${reset('desk_hips', 'stretch')}${reset('desk_energy', 'spark')}</div>
        ${soft('No mat, no sweat, normal clothes.')}`;
    },
  },

  flex: {
    title: 'Getting more flexible',
    sub: 'How much, how often, what to expect',
    ic: 'stretch',
    more: ['tests', 'posture', 'progress'],
    body(c) {
      const m = G.weekly_dose.minutes_per_side;
      const line = (name, k) => ({ cells: [name, ...['hamstrings', 'hip_flexors', 'calves', 'chest'].map((x) => m[k][x].toFixed(1))] });
      const w = c.st.def.stretch;
      return html`${lead('About 5 minutes a week for each muscle is enough. More than 10 adds nothing you can measure.')}
        ${c.on ? html`<div class="note mt12">${icon('moon')}<div>This week: ${plural(w, 'evening stretch', 'evening stretches')} of about 10 minutes.</div></div>` : ''}
        ${h('How it should feel')}
        ${say('A mild to medium pull, 4 to 5 out of 10. Never pain. Breathe slowly.')}
        ${h('Four areas first')}
        ${soft('Hamstrings, hip flexors, calves and chest. Minutes per side in a week:')}
        <div class="card mt12">${grid(['What you do', 'Hamstrings', 'Hips', 'Calves', 'Chest'], [line('Sessions only', 'sessions_only'), line('+ 3 evenings', 'P1_3_sessions_3_evenings'), line('+ 4 evenings', 'P2_on_3_sessions_4_evenings'), line('Light week + long stretch', 'light_week_3_sessions_4_evenings_1_FLEX')])}</div>
        <div class="list mt12">${start('routine', 'evening_winddown', 'moon', 'violet', 'Evening wind-down stretch', `${buildRoutine(c.s, 'evening_winddown').estMin} min`)}${start('routine', 'flex_long', 'stretch', 'violet', 'Long flexibility session', `${buildRoutine(c.s, 'flex_long').estMin} min, great in light weeks`)}</div>
        ${h('What to expect')}
        ${timeline()}
        ${h('How it is measured')}
        ${say('Toe touch, deep squat and wall angel are part of every fitness test. A side photo every 4 weeks, standing relaxed, shows what numbers miss.')}
        ${h('If you are stuck', 'stuck')}
        ${stuckRules()}`;
    },
  },

  drive: {
    title: 'Sex drive',
    sub: 'What can help, and what to expect',
    ic: 'flame',
    more: ['steps', 'start'],
    body(c) {
      return html`${lead('Exercise can help here, but slowly, and not for everyone.')}
        ${h('What helps most')}
        ${bul(['Brisk walking, building up to 150 minutes a week or more', ...(c.calm ? [] : ['Losing extra fat slowly']), 'Three strength sessions a week', 'Enough sleep'])}
        ${h('May help')}
        ${say('The pelvic floor set. Results in studies are mixed.')}
        <div class="list mt12">${start('routine', 'kegel_set', 'leaf', 'mint', 'Pelvic floor set', `${buildRoutine(c.s, 'kegel_set').estMin} min, quiet, anywhere`)}</div>
        ${soft('One set a day, at least 5 days a week for the first 12 weeks. Then 3 days a week.')}
        ${h('Works against it')}
        ${say('Very large amounts of endurance training. This program stays far below that.')}
        ${h('Keep in mind')}
        ${rule('sky', 'Give it 3 to 6 months', 'Most studies were done in men who already had erection problems. The effect for others is less clear.')}
        ${rule('amber', 'Erection problems for more than 3 months', 'See a doctor. It can be an early sign of heart disease, and it is worth checking.')}`;
    },
  },

  before: {
    title: 'Health questions',
    sub: 'Before day 1, and when something changes',
    ic: 'shield',
    more: ['help', 'gear'],
    body() {
      return html`${lead('Answer these before your first session. Look at them again when your health or your medicine changes.')}
        <div class="card">${steps(G.before_day_1.ask)}</div>
        ${h('What your answers mean')}
        ${rule('rose', 'Yes to chest pain, fainting or breathlessness', 'No workouts of any kind, brisk walks included, until a doctor has cleared you. Chest pain right now: call 911.')}
        ${rule('amber', 'Yes to any other question', 'Talk to a doctor before day 1. Everyday easy walking is fine meanwhile.')}
        ${rule('lime', 'No to all', 'Start. The plan begins light and builds up slowly.')}
        <button class="btn block mt24" data-act="go" data-to="welcome?edit=health">Check my answers</button>`;
    },
  },

  gear: {
    title: 'Equipment checks',
    sub: 'Door frame, table, chair, backpack',
    ic: 'home',
    more: ['before', 'pain'],
    body(c) {
      const K = P.checks;
      const flags = flagsOf(c.s);
      const mark = (ok) => (ok ? html` <span class="tag lime">Passed</span>` : '');
      const lb = weightLb();
      const fix = (t) => oneUnit(t.replace('table_ok = false, stay on door rows', 'stay with door-frame or backpack rows'));
      // calm mode never sends anyone to a bathroom scale
      const load = (t) => capital(c.calm ? t.replace(/ Weigh it\.$/, '') : t);
      const pack = K.backpack.map((x) => (c.calm && /bathroom scale/.test(x) ? 'Know the weight: count the reams, or use a luggage scale.' : fix(x)));
      return html`${lead('Check each item once, and again whenever something moves, creaks or feels different.')}
        ${h('Before you use it')}
        <div class="list">
          ${fold(fig('doorframe-row'), html`Door frame${mark(flags.doorframe_ok)}`, 'For body rows', steps(K.door_frame.map(fix)))}
          ${fold(fig('table-row'), html`Table${mark(flags.table_ok)}`, 'For table rows, from week 9', steps(K.table.map(fix)))}
          ${fold(fig('chair-squat'), 'Chair and sofa', 'Push-ups, squats, split squats', steps(K.chair.map(fix)))}
          ${fold(fig('incline-pushup'), 'Step, counter or desk', 'Push-ups and calf raises', bul([...K.step, ...K.counter_or_desk]))}
          ${fold(fig('backpack-row'), 'Backpack', `Never above ${lb ? '35 lb' : '16 kg'}`, bul(pack))}
          ${fold(fig('plank'), 'Floor', 'Under knees, elbows and head', bul(K.floor))}
        </div>
        <div class="mt12">${rule('rose', 'No chair dips', 'They push the shoulder far behind the body. Close-grip push-ups train the same muscles, so please do not add dips.')}</div>
        ${h('Pack the bag')}
        <div class="card">${grid(['Weight', 'What to put in'], P.backpack_loads.map((x) => ({ cells: [lb ? `${x.lb} lb` : `${x.kg} kg`, load(x.with)] })), { num: false })}</div>
        ${soft(`One ream of paper (500 sheets) weighs about ${lb ? '5 lb' : '2.3 kg'}. The session shows today's weights before the warm-up, so you can pack first.`)}
        ${h('Two weights, one bag')}
        ${say("Rows and curls keep the bag. The other exercise is done without weight that day, and its level does not move. With a second bag you can load both.")}
        ${soft('Push-ups, calf raises and good mornings need the backpack. Rows, curls and one-leg deadlifts work with any strong bag. For squats, hug the bag to your chest.')}
        <button class="btn block mt24" data-act="go" data-to="welcome?edit=gear">${icon('sliders')} Change my equipment</button>`;
    },
  },
};

function timeline() {
  const text = {
    '1-2': 'Stretches feel less tight right after doing them. That fades within the hour.',
    '3-4': `Toe touch about ${len(2, 4)} better. Desk resets feel useful.`,
    '8-12': `Toe touch ${len(5, 10)} better, or one score up. Wall angel one score up. Neck and shoulders may start to look different in the side photo.`,
    '16-24': 'Toe touch at 3 or 4 of 4 is realistic for many. Deep squat for 45 to 60 seconds with heels down, unless your ankles limit it.',
  };
  return html`<ol class="pg-line">${G.timeline.map((x) => html`<li><b>Weeks ${x.weeks}</b>${text[x.weeks] || x.expect}</li>`)}</ol>`;
}

const stuckRules = () => html`${rule('', 'Toe touch: no change after 8 weeks', 'Add one more evening stretch a week, or one long flexibility session.')}
  ${rule('', 'Deep squat: heels still lift after 8 weeks', `Hold on to a door frame, or put a ${imperial() ? '1 in' : '2-3 cm'} book under your heels for practice. Ankles differ, and stretching changes them only a little.`)}
  ${rule('', 'Wall angel: a pinch at the front of the shoulder', 'Slide only as high as it stays free of pain.')}`;

const GROUPS = [
  { name: 'How it works', color: '', ids: ['start', 'effort', 'levels', 'tempo', 'engine', 'tests', 'progress'] },
  { name: 'When life happens', color: 'amber', ids: ['missed', 'ready', 'pain', 'ill', 'heat', 'event'] },
  { name: 'Every day', color: 'mint', ids: ['steps', 'posture', 'flex', 'drive'] },
  { name: 'Set-up and safety', color: 'sky', ids: ['before', 'gear'] },
];
const colorOf = (id) => (GROUPS.find((g) => g.ids.includes(id)) || {}).color || '';

/** Topics that fit the moment: [path, reason], at most two. */
function rightNow(c) {
  const out = [];
  const add = (to, why) => out.push([to, why]);
  if (!c.on) {
    add('tests', 'Your first session is a short check');
    add('gear', 'Check your door frame and chair first');
    return out;
  }
  if (breakOn(c.s, c.today) === 'sick') add('ill', 'You marked a sick day');
  if (c.st.reentry) add('missed', 'You are easing back in');
  if (c.ev.days != null && c.ev.days >= 0 && c.ev.days <= 21) add('event', c.ev.days ? `${plural(c.ev.days, 'day')} to go` : 'It is today');
  const test = L.nextTest(c.s, c.today);
  if (test && test.now) add('tests', 'A test is due this week');
  if (c.st.light) add('start/light', 'This is a light week');
  const stuck = c.levels().filter((x) => x.stuck);
  if (stuck.length) add('levels/stuck', `${stuck[0].title}: no gain in 6 sessions`);
  return out.slice(0, 2);
}

/* ================================================================== view */

export const view = {
  tab: 'train',
  render(ctx) {
    const s = store.state;
    const today = dayKey();
    const sum = L.summary(s, today);
    let lv = null;
    const w = L.weightStats(s, today);
    const calm = isCalm(s);
    const c = {
      s,
      today,
      calm,
      on: sum.started,
      st: sum.status,
      phase: sum.phase,
      ev: eventInfo(s, today),
      losing: !calm && w.way === 'lose',
      levels: () => (lv = lv || L.levels(s)),
    };
    const id = ctx.params[0];
    const topic = TOPICS[id];

    if (topic) {
      ctx.setTop({ title: topic.title, back: 'guide', small: true });
      mount(
        ctx.root,
        html`<div class="pg-doc" data-topic="${id}">${topic.body(c)}</div>
          <div class="pl-sec pg-more">Read next</div>
          <div class="list">${topic.more.map((x) => row('guide/' + x, TOPICS[x].ic, x === 'help' ? 'rose' : colorOf(x), TOPICS[x].title, TOPICS[x].sub))}</div>`,
      );
      drawFigs(ctx.root);
      const part = ctx.params[1] && ctx.root.classList.contains('view-in') && $(`#pg-g-${CSS.escape(ctx.params[1])}`, ctx.root);
      if (part) requestAnimationFrame(() => part.scrollIntoView({ block: 'start' }));
    } else {
      const now = rightNow(c);
      ctx.setTop({ title: 'Guide', back: 'train', small: true });
      mount(
        ctx.root,
        html`${helpRow(TOPICS.help.sub)}
          ${now.length
            ? html`<div class="pl-sec">Useful right now</div>
              <div class="list">${now.map(([to, why]) => {
                const x = to.split('/')[0];
                return row('guide/' + to, TOPICS[x].ic, colorOf(x), TOPICS[x].title, why);
              })}</div>`
            : ''}
          ${GROUPS.map((g) => html`<div class="pl-sec">${g.name}</div><div class="list">${g.ids.map((x) => row('guide/' + x, TOPICS[x].ic, g.color, TOPICS[x].title, TOPICS[x].sub))}</div>`)}
          <p class="pg-foot">General fitness guidance, not medical advice.</p>`,
      );
    }
    haptics(ctx.root);

    return on(ctx.root, 'click', {
      go: (t) => ctx.go(t.dataset.to),
      routine: (t) => startRoutine(ctx, t.dataset.id),
      indoor: () => gated(ctx, () => launch(buildIndoorWalk(), ctx.go)),
    });
  },
};
