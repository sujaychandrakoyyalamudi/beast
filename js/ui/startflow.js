/* Starting something from Today or Train: the health gate, a 10-second readiness check,
   then the right version of the session goes to the player. */
import { store } from '../core/store.js';
import { html, on, $ } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { dayKey, diffDays } from '../core/dates.js';
import { openSheet, confirmSheet, toast } from './sheet.js';
import { GUIDE } from '../data/program.js';
import { trainingGate } from '../logic/health.js';
import { buildSession, buildTest, buildQuick, buildRoutine, buildPrimer, readiness, codeName, nextQuick } from '../logic/program.js';
import { setBreak, breakOn } from '../logic/nutrition.js';
import { launch } from '../views/player.js';

const STRENGTH = new Set(['A', 'B', 'C', 'D']);

/** True for the first two strength sessions after a sick break ended (within the last 10 days). */
export function comebackDue(state, today = dayKey()) {
  const sick = (state.fuel?.breaks || []).filter((b) => b.kind === 'sick' && b.to && b.to < today).pop();
  if (!sick || diffDays(sick.to, today) > 10) return false;
  return state.sessions.filter((s) => s.kind === 'strength' && s.d > sick.to).length < 2;
}

/** Shows why training is on hold. Calls then() once the user may go on. */
export function gateSheet(ctx, gate, then = () => {}) {
  openSheet({
    title: gate.title,
    body: html`<p>${gate.text}</p>
      ${gate.level === 'todo'
        ? html`<button class="btn pri block mt16" data-act="answer">Answer the health questions</button>`
        : html`${gate.level === 'stop' ? '' : html`<p class="sm muted mt12">Food logging, habits and the guide all work meanwhile.</p>`}
            <button class="btn pri block mt16" data-act="cleared">A doctor has cleared me to exercise</button>
            <button class="btn ghost block mt8" data-act="answer">Change my answers</button>`}`,
    onMount(body, close) {
      on(body, 'click', {
        answer: () => {
          close();
          ctx.go('welcome?edit=health');
        },
        cleared: async () => {
          if (!(await confirmSheet({ title: 'Cleared by a doctor?', text: 'Confirm only if a doctor who knows your answers has said exercise is safe for you.', yes: 'Yes, I am cleared', no: 'Not yet' }))) return;
          store.update((s) => {
            s.health.cleared = dayKey();
          });
          close();
          toast('Noted. Start gently.');
          then();
        },
      });
    },
  });
}

/** Run fn unless the health screen says no. light = stretching, breathing and similar gentle routines. */
export function gated(ctx, fn, { light = false } = {}) {
  const gate = trainingGate(store.state);
  if (!gate || (light && gate.level !== 'stop')) return fn();
  gateSheet(ctx, gate, fn);
}

export function startRoutine(ctx, id) {
  gated(ctx, () => launch(buildRoutine(store.state, id), ctx.go), { light: id !== 'active_recovery' });
}

export function startQuick(ctx, id = null) {
  gated(ctx, () => launch(buildQuick(store.state, id || nextQuick(store.state)), ctx.go));
}

/** Start a session by its program code: TEST, A, B, C, D, QUICK10, RESET10, FLEX, ACTIVE_RECOVERY, PRIMER. */
export function startCode(ctx, code) {
  if (code === 'FLEX') return startRoutine(ctx, 'flex_long');
  if (code === 'ACTIVE_RECOVERY') return startRoutine(ctx, 'active_recovery');
  if (code === 'RESET10') return startQuick(ctx, 'q10_reset');
  if (code === 'QUICK10') return startQuick(ctx);
  gated(ctx, () => {
    const s = store.state;
    if (code === 'TEST') return readySheet(ctx, code); // a test to the last clean rep needs a normal day too
    if (code === 'PRIMER') return launch(buildPrimer(s), ctx.go);
    if (STRENGTH.has(code)) return readySheet(ctx, code);
    toast('That session is not available.');
  });
}

const ROWS = [
  { id: 'sleep', q: 'Sleep last night', opts: [[4.5, 'Under 5 h'], [5.5, '5 to 6 h'], [6.5, '6 to 7 h'], [7.5, '7 h or more']], def: 7.5 },
  { id: 'energy', q: 'Energy right now', opts: [[1, 'Drained'], [2, 'Low'], [3, 'OK'], [4, 'Good'], [5, 'Great']], def: 3 },
  { id: 'soreness', q: "Soreness in today's muscles", opts: [[0, 'None'], [3, 'A little'], [5, 'Sore'], [7, 'Very sore']], def: 0 },
  { id: 'pain', q: 'Pain in any joint', opts: [[0, 'None'], [2, 'Slight'], [5, 'It hurts']], def: 0 },
];

function readySheet(ctx, code) {
  const a = { sleep: 7.5, energy: 3, soreness: 0, pain: 0, sick: breakOn(store.state) === 'sick' };
  const isTest = code === 'TEST';
  const comeback = comebackDue(store.state);
  const go = (session) => {
    store.update(
      (s) => {
        const d = (s.days[dayKey()] = s.days[dayKey()] || { water: 0, habits: {}, foods: [] });
        d.ready = { ...a };
      },
      { silent: true },
    );
    launch(session, ctx.go);
  };
  const build = (c, mode) => buildSession(store.state, c, { mode });

  const sheet = openSheet({
    title: 'Ready check',
    body: html`<p class="muted sm">Ten seconds, so today's session fits today's body.</p>
      ${ROWS.map(
        (r) => html`<div class="pl-sec">${r.q}</div>
          <div class="chips" data-row="${r.id}">${r.opts.map(([v, t]) => html`<button class="chip${a[r.id] === v ? ' on' : ''}" data-act="pick" data-id="${r.id}" data-v="${v}">${t}</button>`)}</div>`,
      )}
      <label class="row between mt20"><span>I feel ill today</span><span class="switch"><input type="checkbox" id="rd-sick" ${a.sick ? html`checked` : ''} /><i></i></span></label>
      <div id="rd-out" class="mt16"></div>`,
    onMount(body, close) {
      const out = $('#rd-out', body);
      const paint = () => {
        const r = readiness(a);
        const btn = (act, label, cls = 'pri') => html`<button class="btn ${cls} block mt8" data-act="${act}">${label}</button>`;
        let view;
        if (isTest && r !== 'ill' && r !== 'pain')
          view =
            r === 'go'
              ? btn('test', store.state.tests.length ? 'Start the test' : 'Start day 1')
              : html`<div class="note">${icon('moon')}<div>Test day needs a normal day. Slept badly, very sore or drained? Do Reset 10 today and test in the next two days.</div></div>
                  ${btn('reset', 'Reset 10 (gentle)')}${r === 'easier' ? btn('test', 'I feel fine: do the test', 'ghost') : ''}${btn('close', 'Not today', 'ghost')}`;
        else if (r === 'go' && comeback)
          view = html`<div class="note">${icon('heart')}<div>Welcome back. After being ill, the first two sessions are half the rounds with plenty in reserve.</div></div>
            ${btn('comeback', 'Start the comeback session')}${btn('full', 'Normal session', 'ghost')}`;
        else if (r === 'go') view = btn('full', `Start ${codeName(store.state, code)}`);
        else if (r === 'easier')
          view = html`<div class="note">${icon('info')}<div>Easier version today: one round less, one more rep in reserve, no Engine. It counts in full and your levels stay put.</div></div>
            ${btn('easier', 'Start the easier version')}${btn('full', 'I feel fine: full session', 'ghost')}`;
        else if (r === 'short')
          view = html`<div class="note">${icon('moon')}<div>Not a day for a full session. Ten minutes still counts, and so does an easy 20-minute walk.</div></div>
            ${btn('quick', 'Quick 10')}${btn('reset', 'Reset 10 (gentle)', '')}${btn('close', 'I will walk instead', 'ghost')}`;
        else if (r === 'spare')
          view = html`<div class="note">${icon('info')}<div>Very sore muscles need another day. Every session here works the whole body, so move gently or rest today.</div></div>
            ${btn('recover', 'Active recovery')}${btn('close', 'Rest today', 'ghost')}`;
        else if (r === 'pain')
          view = html`<div class="card amber"><div class="h3">Joint pain comes first</div>
              <ul class="bul sm mt8">${GUIDE.soreness_or_pain.scale.map((x) => html`<li><b>Pain ${x.pain}:</b> ${x.then}</li>`)}</ul>
              <p class="xs dim mt8">${GUIDE.soreness_or_pain.warning_pain}</p></div>
            ${btn('reset', 'Reset 10 (gentle, pain-free moves only)', '')}${btn('guide', 'Read the pain rules', 'ghost')}`;
        else
          view = html`<div class="card amber"><div class="h3">When you are ill</div>
              <ul class="bul sm mt8">${GUIDE.illness.map((x) => html`<li><b>${x.if.charAt(0).toUpperCase() + x.if.slice(1)}:</b> ${x.then}</li>`)}</ul></div>
            ${btn('sickday', 'Mark a sick day and rest')}${btn('reset', 'Mild cold only: Reset 10', '')}`;
        out.innerHTML = String(view);
      };
      body.addEventListener('change', (e) => {
        if (e.target.id === 'rd-sick') {
          a.sick = e.target.checked;
          paint();
        }
      });
      on(body, 'click', {
        pick: (t) => {
          a[t.dataset.id] = +t.dataset.v;
          for (const b of t.parentElement.children) b.classList.toggle('on', b === t);
          paint();
        },
        test: () => (close(), go(buildTest(store.state))),
        full: () => (close(), go(build(code, 'full'))),
        easier: () => (close(), go(build(code, 'easier'))),
        comeback: () => (close(), go(build(code, 'comeback'))),
        quick: () => (close(), go(buildQuick(store.state, nextQuick(store.state)))),
        reset: () => (close(), go(buildQuick(store.state, 'q10_reset'))),
        recover: () => (close(), go(buildRoutine(store.state, 'active_recovery'))),
        guide: () => (close(), ctx.go('guide/pain')),
        close: () => close(),
        sickday: () => {
          store.update((s) => setBreak(s, 'sick', dayKey()));
          close();
          toast('Sick day marked. Rest is the plan.');
          ctx.refresh();
        },
      });
      paint();
    },
  });
  return sheet;
}
