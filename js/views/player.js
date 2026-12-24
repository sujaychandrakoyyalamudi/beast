/* The workout player: runs any session (strength, test, Quick 10, routine) step by step.
   Timing uses wall-clock end times (Countdown), so a locked or backgrounded phone never drifts. */
import { store } from '../core/store.js';
import { html, raw, mount, on, $, clock, clamp, dur, plural } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { dayKey } from '../core/dates.js';
import { unlockAudio, beep, say, hush, keepAwake, haptics, Countdown, stopAudio } from '../core/audio.js';
import { reducedMotion } from '../core/device.js';
import { weightLb, oneUnit } from '../core/units.js';
import { openSheet, confirmSheet, toast } from '../ui/sheet.js';
import { Figure, figureSVG } from '../rig/rig.js';
import { compileSteps, stepSeconds } from '../logic/steps.js';
import { exAnim, exName, exInfo } from '../logic/exinfo.js';
import { finishSession, weekStatus, ladderList, flagsOf } from '../logic/program.js';
import { PROGRAM, GUIDE } from '../data/program.js';

/** Put a built session on stage and open the player. */
export async function launch(session, go) {
  const l = store.state.live;
  if (l && l.started && (Object.keys(l.logs || {}).length || Object.keys(l.test || {}).length || l.finAt)) {
    const ok = await confirmSheet({ title: 'Unfinished workout', text: `"${l.session.title}" is not saved yet. Starting something else deletes it.`, yes: 'Delete it and start', no: 'Go back to it', danger: true });
    if (!ok) return go('play');
  }
  store.update((s) => {
    s.live = { session, i: 0, started: false, t0: 0, away: 0, seen: 0, logs: {}, swaps: {}, skipped: {}, engine: { sets: [], rating: null }, test: {}, feel: null };
  });
  go('play');
}

const RATE = GUIDE.effort_rating.buttons;
const RATINGS = ['easy', 'solid', 'hard'];
const RATE_NAME = { easy: 'Easy', solid: 'Solid', hard: 'Hard' };
const sum = (a) => a.reduce((x, y) => x + y, 0);

export const view = {
  tab: null,
  render(ctx) {
    if (!store.state.live) {
      ctx.go('train', { replace: true });
      return null;
    }
    return player(ctx);
  },
};

function player(ctx) {
  const root = ctx.root;
  root.classList.add('pl');
  const session = store.state.live.session;
  const steps = compileSteps(session);
  const total = steps.length;
  const cum = [];
  steps.reduce((t, s, i) => ((cum[i] = t), t + stepSeconds(s) + 4), 0);
  const allSec = cum[total - 1] || 1;

  let fig = null;
  let cd = null; // Countdown of the current lead, timed step or rest
  let phase = 'idle'; // idle | lead | run | hold | wait
  let paused = false;
  let beeped = 99;
  let holdAt = 0;
  let goalHit = false;
  let gKey = -1;
  let hiddenAt = 0;
  let needTap = true; // sound and the wake lock need a tap after every page load
  let disposed = false;
  let tval = null; // value being entered on a test step
  const iv = setInterval(tick, 200);

  const live = () => store.state.live;
  const save = (fn) =>
    store.update(
      (s) => {
        if (s.live) fn(s.live);
      },
      { silent: true },
    );
  /** A swapped-in move counts its own way: plank 20 s -> dead bug 6 each side, split squat 6 each side -> chair squat 6. */
  const counted = (s) => {
    const id = s && s.kind === 'work' && live() && live().swaps[s.key];
    const e = id && id !== s.ex ? exInfo(id) : null;
    if (!e) return s;
    const unit = e.unit === 'sec' ? 'sec' : 'reps';
    if (unit === s.unit) return { ...s, perSide: !!e.perSide, last: null };
    return { ...s, unit, perSide: !!e.perSide && !s.side, tempo: null, secPerRep: 0, goal: unit === 'sec' ? 20 : 6, range: unit === 'sec' ? [20, 40] : [6, 10], last: null };
  };
  const step = () => counted(steps[live().i]);
  const elapsedMs = () => {
    const l = live();
    return l && l.t0 ? Math.max(0, Date.now() - l.t0 - (l.away || 0)) : 0;
  };
  const loadText = (l) => (l ? `${weightLb() ? l.lb + ' lb' : l.kg + ' kg'}${l.each_hand ? ' each hand' : ''}` : '');
  const isSkipped = (s) => {
    const l = live();
    return (s.kind === 'work' && l.skipped[s.key]) || (s.kind === 'rest' && s.log && !s.endOfRound && l.skipped[s.log.key]);
  };
  const setText = (sel, v) => {
    const n = $(sel, root);
    if (n && n.textContent !== String(v)) n.textContent = v;
  };
  const tempoText = (t) => (t ? [t[0] && `${t[0]} s down`, t[1] && `${t[1]} s pause`, t[2] && `${t[2]} s up`, t[3] && `${t[3]} s squeeze`].filter(Boolean).join(', ') : '');

  /* ------------------------------------------------------------ plumbing */

  function killFig() {
    if (fig) fig.destroy();
    fig = null;
  }

  function figure(exId, perRep = 0) {
    killFig();
    const host = $('#pl-fig', root);
    const def = exAnim(exId);
    if (!host || !def) return;
    fig = new Figure(host, def, { aspect: 1.25, autoplay: !reducedMotion() });
    if (perRep) fig.speed = clamp(fig.c.total / perRep, 0.4, 2.2);
  }

  function reset() {
    cd = null;
    phase = 'idle';
    paused = false;
    beeped = 99;
    holdAt = 0;
    goalHit = false;
    gKey = -1;
    tval = null;
  }

  function top(section) {
    ctx.setTop({
      eyebrow: session.title,
      title: section,
      small: true,
      actions: html`<span class="pl-clock num" id="pl-clock">${clock(elapsedMs() / 1000)}</span>
        <button class="iconbtn clear" data-act="quit" aria-label="Leave session">${icon('x')}</button>`,
      handlers: { quit },
    });
  }

  const progress = () => html`<div class="pl-prog"><i style="width:${Math.round((cum[live().i] / allSec) * 100)}%"></i></div>`;

  function show() {
    reset();
    killFig();
    const l = live();
    if (!l || disposed) return;
    if (!l.started || needTap) return showGate();
    const s = step();
    top(s.section);
    root.classList.toggle('pl-fill', s.kind === 'finish');
    ({ timed: showTimed, guided: showGuided, work: showWork, rest: showRest, test: showTest, finish: showFinish })[s.kind](s);
    haptics(root);
  }

  function goto(i) {
    const l = live();
    if (!l) return;
    const dir = i >= l.i ? 1 : -1;
    i = clamp(i, 0, total - 1);
    while (i > 0 && i < total - 1 && isSkipped(steps[i])) i += dir;
    const s = steps[i];
    if (dir > 0 && s.engine && s.engine.set === 0 && s.engine.idx === 0 && elapsedMs() / 60000 > PROGRAM.time_guard.clock_at_end_of_main_work_over_min) {
      i = steps.findIndex((x, k) => k > i && !x.engine && !x.inEngine);
      toast(`Past ${PROGRAM.time_guard.clock_at_end_of_main_work_over_min} minutes, so no Engine set today. The session still counts in full.`, 4200);
    }
    save((x) => {
      x.i = i;
      x.seen = Date.now();
    });
    show();
  }

  function next() {
    const l = live();
    const s = step();
    if (s.kind === 'rest' && s.endOfRound && !s.endOfMain && !l.noStop && elapsedMs() / 60000 > PROGRAM.time_guard.hard_stop_min) return hardStop();
    goto(l.i + 1);
  }

  function hardStop() {
    phase = 'wait'; // the rest is over: ask once, not five times a second
    const cool = steps.findIndex((x) => x.section === 'Cool-down');
    openSheet({
      title: `${PROGRAM.time_guard.hard_stop_min} minutes in`,
      body: html`<p class="muted">That is the planned limit for the main work. Everything you did counts in full.</p>
        <button class="btn pri block mt16" data-act="cool">Cool down now</button>
        <button class="btn ghost block mt8" data-act="more">Keep going</button>`,
      onMount(body, close) {
        on(body, 'click', {
          cool: () => {
            close();
            goto(cool > 0 ? cool : total - 1);
          },
          more: () => {
            close();
            save((x) => (x.noStop = true));
            goto(live().i + 1);
          },
        });
      },
    });
  }

  /* --------------------------------------------------------- start / resume */

  function overview() {
    const thumb = (ex) => {
      const def = exAnim(ex);
      return html`<div class="thumb">${def ? raw(figureSVG(def, { frame: 1, hl: false })) : ''}</div>`;
    };
    const row = (ex, t, s) => html`<div class="item">${thumb(ex)}<div class="grow"><div class="t">${t}</div><div class="s">${s}</div></div></div>`;
    const routineRow = (r) => (r && r.steps.length ? html`<div class="item"><div class="ico gray">${icon('stretch')}</div><div class="grow"><div class="t">${r.name}</div><div class="s">${plural(r.steps.length, 'move')}</div></div></div>` : '');
    if (session.kind === 'strength') {
      return html`<div class="list">${routineRow(session.warmup)}</div>
        ${session.blocks.map(
          (b, i) => html`<div class="pl-sec">${session.blocks.length > 1 ? `Block ${i + 1}` : 'Main work'} <span>${plural(b.rounds, 'round')}</span></div>
            <div class="list">
              ${b.items.map((it) =>
                row(
                  it.ex,
                  it.title || exName(it.ex),
                  [it.range[0] === it.range[1] ? `${it.range[0]}` : `${it.range[0]}-${it.range[1]}`, it.unit === 'sec' ? 's' : 'reps', it.perSide ? 'each side' : '', it.load ? '· ' + loadText(it.load) : '', it.frozen && it.ladder ? '· no bag today' : ''].filter(Boolean).join(' '),
                ),
              )}
            </div>`,
        )}
        ${session.finisher
          ? html`<div class="pl-sec">Engine <span>${plural(session.finisher.sets, 'set')}</span></div>
              <div class="list">${row(session.finisher.moves[0], session.finisher.title, `${session.finisher.moves.length} x ${session.finisher.work} s on, ${session.finisher.easy} s easy`)}</div>`
          : ''}
        <div class="list mt12">${routineRow(session.cooldown)}</div>`;
    }
    if (session.kind === 'test') {
      return html`<div class="note">${icon('info')}<div>${session.howHard} ${session.before}</div></div>
        <div class="note mt8">${icon('shield')}<div>Stop every test at once with ${session.stopIf}.</div></div>
        <div class="list mt12">${routineRow(session.warmup)}${session.tests.map((t) => row(t.ex, steps.find((x) => x.test === t).name, t.cap ? `up to ${t.cap}${t.id === 'plank_s' ? ' s' : ''}` : 'score it'))}${routineRow(session.cooldown)}</div>`;
    }
    if (session.kind === 'quick') {
      const list = session.stations.length ? session.stations.map((st) => row(st.ex, st.title || exName(st.ex), `${session.work} s x ${session.rounds} rounds`)) : session.steps.map((st) => row(st.ex, exName(st.ex), `${st.s} s${st.per_side ? ' each side' : ''}`));
      return html`${session.note ? html`<div class="note">${icon('info')}<div>${session.note}</div></div>` : ''}
        <div class="list mt12">${list}</div>`;
    }
    if (session.kegel) return html`<div class="note">${icon('info')}<div>${session.dose}. Sit or lie down, relaxed. Nobody can see you doing it.</div></div>`;
    return html`<div class="list">${session.steps.filter((st) => st.ex !== 'rehearsal').map((st) => row(st.ex, exName(st.ex), `${st.s} s${st.per_side ? ' each side' : ''}${st.reps ? ` · ${st.reps} reps` : ''}`))}</div>`;
  }

  function showGate() {
    const l = live();
    const resume = l.started;
    top(resume ? 'Paused' : 'Ready');
    const bags = session.bags || [];
    root.classList.add('pl-fill');
    mount(
      root,
      html`<div class="pl-scroll">
          <div class="row g8 wrap">
            <span class="tag lime">${icon('clock')} about ${session.estMin} min</span>
            ${session.light ? html`<span class="tag sky">Light</span>` : ''}
            ${session.kind === 'strength' ? html`<span class="tag">Stop with ${session.leave} left</span>` : ''}
          </div>
          ${resume ? html`<div class="card hero mt12"><div class="h3">Pick up where you left off</div><p class="muted sm mt4">Step ${l.i + 1} of ${total} · ${steps[l.i].section}</p></div>` : ''}
          ${(session.notes || []).map((n) => html`<div class="note mt12">${icon('info')}<div>${n}</div></div>`)}
          ${bags.length
            ? html`<div class="card mt12">
                <div class="eyebrow">Pack your bag first</div>
                ${bags.map((b) => html`<div class="row between mt8"><span class="sm">Block ${b.block}: ${b.loads.map((x) => x.title).join(', ')}</span><b class="num nowrap">${[...new Set(b.loads.map((x) => loadText({ kg: x.kg, lb: x.lb, each_hand: x.eachHand })))].join(' + ')}</b></div>`)}
                <p class="xs dim mt8">${oneUnit(PROGRAM.bag_plan.between_blocks)}</p>
              </div>`
            : ''}
          <div class="mt12">${overview()}</div>
        </div>
        <div class="pl-foot">
          <button class="btn pri lg block" data-act="start" data-hap>${icon('play')} ${resume ? 'Resume' : 'Start'}</button>
          ${resume ? html`<button class="btn ghost block mt4" data-act="restart">Start over</button>` : ''}
        </div>`,
    );
    haptics(root);
  }

  function start() {
    // one tap unlocks sound, speech and the screen lock: no await before these calls
    unlockAudio();
    beep('go');
    say(live().started ? 'Welcome back' : "Let's go");
    keepAwake(true);
    needTap = false;
    save((x) => {
      const now = Date.now();
      if (!x.started) {
        x.started = true;
        x.t0 = now;
        x.away = 0;
      } else if (x.seen) x.away = (x.away || 0) + Math.max(0, now - x.seen);
      x.seen = now;
    });
    show();
  }

  /* --------------------------------------------------------------- timed */

  const nextReal = (i) => steps.slice(i + 1).find((x) => x.kind !== 'rest' && !isSkipped(x));
  const nameOf = (x) => (x ? (x.kind === 'finish' ? 'Finish' : x.kind === 'work' && live().swaps[x.key] ? exName(live().swaps[x.key]) : x.name) : '');

  const controls = () => html`<div class="pl-ctl">
    <button class="pl-rnd" data-act="prev" aria-label="Previous step">${icon('prev')}</button>
    <button class="pl-main" data-act="toggle" data-hap aria-label="Pause or play" id="pl-toggle">${icon('pause')}</button>
    <button class="pl-rnd" data-act="skip" data-hap aria-label="Skip step">${icon('next')}</button>
  </div>`;

  function showTimed(s) {
    const nx = nextReal(s.i);
    mount(
      root,
      html`${progress()}
        <div class="pl-stage" data-act="how">
          <div class="pl-fig" id="pl-fig"></div>
          ${s.side ? html`<span class="pl-chip r">${s.side === 'left' ? 'Left side' : 'Right side'}</span>` : ''}
          ${s.engine ? html`<span class="pl-chip r">${s.engine.idx + 1} of ${s.engine.n}</span>` : ''}
          <div class="pl-lead" id="pl-lead" ${s.lead ? '' : html`hidden`}><span>Get ready</span><b id="pl-leadn">${s.lead}</b></div>
        </div>
        <div class="pl-info">
          <div class="pl-name">${s.name}</div>
          <div class="pl-note">${oneUnit([s.hint, s.note].filter(Boolean).join(' · '))}</div>
        </div>
        <div class="pl-grow"></div>
        <div class="pl-time num${s.easy ? ' easy' : ''}" id="pl-time">${clock(s.sec)}</div>
        <div class="bar thin"><i id="pl-bar" style="width:0%"></i></div>
        <div class="pl-next">${nx ? html`Next: <b>${nameOf(nx)}</b>` : ''}</div>
        ${controls()}`,
    );
    figure(s.ex);
    if (s.engine && s.engine.idx === 0) save((x) => (x.engine.sets[s.engine.set] = x.engine.sets[s.engine.set] || 0));
    if (s.lead) {
      phase = 'lead';
      cd = new Countdown(s.lead).start();
      say(s.side === 'right' ? 'Other side' : s.name);
    } else {
      phase = 'run';
      cd = new Countdown(s.sec).start();
      beep(s.easy ? 'rest' : 'go');
      if (!s.easy) say(s.name);
    }
  }

  function leadTick(after) {
    const left = cd.remaining();
    const sec = Math.ceil(left / 1000);
    setText('#pl-leadn', Math.max(1, sec));
    if (sec <= 3 && sec >= 1 && sec < beeped) {
      beeped = sec;
      beep('tick');
    }
    if (left <= 0) {
      beeped = 99;
      const ov = $('#pl-lead', root);
      if (ov) ov.hidden = true;
      beep('go');
      after();
    }
  }

  function tickTimed(s) {
    if (paused || !cd) return;
    if (phase === 'lead')
      return leadTick(() => {
        phase = 'run';
        cd = new Countdown(s.sec).start();
      });
    const left = cd.remaining();
    const sec = Math.ceil(left / 1000);
    setText('#pl-time', clock(sec));
    const bar = $('#pl-bar', root);
    if (bar) bar.style.width = `${(1 - left / (s.sec * 1000)) * 100}%`;
    if (sec <= 3 && sec >= 1 && sec < beeped) {
      beeped = sec;
      beep('tick');
    }
    if (left <= 0) {
      if (s.engine)
        save((x) => {
          const seen = (x.engine.seen = x.engine.seen || {});
          if (!seen[s.i]) x.engine.sets[s.engine.set] = (x.engine.sets[s.engine.set] || 0) + 1;
          seen[s.i] = 1; // Back and again: still one effort
        });
      const nx = steps[s.i + 1];
      if (!(nx && nx.kind === 'timed' && !nx.lead)) beep('done');
      next();
    }
  }

  function toggle() {
    if (!cd && phase !== 'hold') return;
    paused = !paused;
    if (cd) paused ? cd.pause() : cd.start();
    if (fig) paused ? fig.pause() : fig.play();
    gKey = -1;
    const b = $('#pl-toggle', root);
    if (b) b.firstElementChild.outerHTML = String(icon(paused ? 'play' : 'pause'));
  }

  /* -------------------------------------------------------------- guided */

  function showGuided(s) {
    mount(
      root,
      html`${progress()}
        <div class="pl-stage orb">
          <div class="pl-orb" id="pl-orb" style="transform:scale(${s.from})"></div>
          <div class="pl-orbtxt"><b id="pl-ph">Get ready</b><span class="num" id="pl-phn"></span></div>
        </div>
        <div class="pl-info">
          <div class="pl-name">${s.name}</div>
          <div class="pl-note">${oneUnit(s.note)}</div>
        </div>
        <div class="pl-grow"></div>
        <div class="pl-meta" id="pl-cyc">${plural(s.cycles, 'round')}</div>
        ${controls()}`,
    );
    const len = sum(s.pattern.map((p) => p.s));
    say(s.name);
    if (s.lead) {
      phase = 'lead';
      cd = new Countdown(s.lead).start();
    } else {
      phase = 'run';
      cd = new Countdown(len * s.cycles).start();
    }
  }

  function tickGuided(s) {
    if (paused || !cd) return;
    const len = sum(s.pattern.map((p) => p.s));
    if (phase === 'lead') {
      const left = cd.remaining();
      setText('#pl-phn', Math.max(1, Math.ceil(left / 1000)));
      if (left <= 0) {
        phase = 'run';
        cd = new Countdown(len * s.cycles).start();
      }
      return;
    }
    const left = cd.remaining();
    if (left <= 0) {
      beep('done');
      return next();
    }
    const el = len * s.cycles - left / 1000;
    const cyc = Math.floor(el / len);
    let t = el - cyc * len;
    let p = 0;
    while (p < s.pattern.length - 1 && t >= s.pattern[p].s) t -= s.pattern[p++].s;
    const ph = s.pattern[p];
    const key = cyc * 10 + p;
    if (key !== gKey) {
      gKey = key;
      const orb = $('#pl-orb', root);
      if (orb) {
        orb.style.transition = `transform ${Math.max(0.2, ph.s - t)}s ease-in-out`;
        orb.style.transform = `scale(${ph.to})`;
      }
      setText('#pl-ph', ph.label);
      setText('#pl-cyc', `Round ${cyc + 1} of ${s.cycles}`);
      beep('half');
    }
    setText('#pl-phn', Math.max(1, Math.ceil(ph.s - t)));
  }

  /* ---------------------------------------------------------------- work */

  const logSet = (key, set, v) =>
    save((x) => {
      const g = (x.logs[key] = x.logs[key] || { sets: [], rating: null });
      g.sets[set] = v;
    });

  function showWork(s) {
    const l = live();
    const swap = l.swaps[s.key];
    const ex = swap || s.ex;
    const hold = s.unit === 'sec';
    let goal = s.goal;
    if (hold && s.side === 2 && l.side1 && l.side1.key === s.key && l.side1.set === s.set) goal = Math.max(1, l.side1.v);
    const rangeTxt = s.range[0] === s.range[1] ? '' : `Range ${s.range[0]}-${s.range[1]}`;
    const lastTxt = s.last && s.last.length ? `Last time ${s.last.join(' / ')}` : '';
    const tips = [];
    if (hold) tips.push(s.side === 2 ? 'Match your first side.' : 'Stop when your form starts to slip.');
    else if (s.leave) tips.push(`Stop with ${s.leave} clean ${s.leave === 1 ? 'rep' : 'reps'} left.`);
    if (s.perSide && !hold) tips.push('Weaker side first.');
    if (s.tempo) tips.push(tempoText(s.tempo) + '.');
    const per = hold ? 0 : s.secPerRep || (s.tempo ? sum(s.tempo) : 0);
    mount(
      root,
      html`${progress()}
        <div class="pl-stage" data-act="how">
          <div class="pl-fig" id="pl-fig"></div>
          <span class="pl-chip">${s.rounds > 1 ? `Set ${s.set + 1} of ${s.sets}` : 'One set'}</span>
          ${hold && s.perSide ? html`<span class="pl-chip r">${s.side === 2 ? 'Other side' : 'Weaker side first'}</span>` : s.load && !swap ? html`<span class="pl-chip r lime">${loadText(s.load)}</span>` : ''}
          <div class="pl-lead" id="pl-lead" hidden><span>Get set</span><b id="pl-leadn">3</b></div>
        </div>
        <div class="pl-info">
          <div class="pl-name">${swap ? exName(swap) : s.name}</div>
          <div class="pl-note">${swap ? (swap === s.ex ? 'Easier version for today' : 'Swapped in for today') : oneUnit(s.variant)}</div>
        </div>
        <div class="pl-grow"></div>
        ${hold
          ? html`<div class="pl-time num" id="pl-time">0:00</div>
              <div class="pl-meta">Goal <b>${goal} s</b>${rangeTxt ? ` · ${rangeTxt} s` : ''}</div>`
          : html`<div class="pl-goal"><b class="num">${goal}</b><span>${s.perSide ? 'each side' : goal === 1 ? 'rep' : 'reps'}</span></div>
              <div class="pl-meta">${[rangeTxt, lastTxt].filter(Boolean).join(' · ')}</div>`}
        <div class="pl-tip">${tips.join(' ')}</div>
        <button class="btn pri lg block mt12" data-act="${hold ? 'hold' : 'done'}" data-hap id="pl-go">${hold ? 'Start hold' : 'Done'}</button>
        <div class="pl-links">
          <button class="linkbtn" data-act="prev">Back</button>
          <button class="linkbtn" data-act="how">How to do it</button>
          <button class="linkbtn" data-act="cant">Can't do this</button>
        </div>`,
    );
    figure(ex, per);
    root.dataset.goal = goal;
    say(hold ? `${swap ? exName(swap) : s.name}. ${s.side === 2 ? 'Other side' : `Hold ${goal} seconds`}.` : `${swap ? exName(swap) : s.name}. ${goal}${s.perSide ? ' each side' : ''}.`);
  }

  function workDone() {
    const s = step();
    logSet(s.key, s.set, s.goal);
    next();
  }

  function holdTap() {
    const s = step();
    if (phase === 'idle') {
      phase = 'lead';
      beeped = 99;
      cd = new Countdown(3).start();
      const ov = $('#pl-lead', root);
      if (ov) ov.hidden = false;
      setText('#pl-go', 'Cancel');
    } else if (phase === 'lead') {
      phase = 'idle';
      cd = null;
      const ov = $('#pl-lead', root);
      if (ov) ov.hidden = true;
      setText('#pl-go', s.kind === 'test' ? 'Start timer' : 'Start hold');
    } else if (phase === 'hold') stopHold(Math.floor((Date.now() - holdAt) / 1000));
  }

  function stopHold(v) {
    const s = step();
    beep('done');
    phase = 'idle';
    if (s.kind === 'test') {
      tval = v;
      return paintTest(s);
    }
    if (s.side === 1) save((x) => (x.side1 = { key: s.key, set: s.set, v }));
    else if (s.side === 2) {
      const a = live().side1;
      logSet(s.key, s.set, a && a.key === s.key && a.set === s.set ? Math.min(a.v, v) : v);
    } else logSet(s.key, s.set, v);
    next();
  }

  function tickHold(goal, top) {
    if (phase === 'lead' && cd)
      return leadTick(() => {
        phase = 'hold';
        cd = null;
        holdAt = Date.now();
        goalHit = false;
        setText('#pl-go', 'Stop');
      });
    if (phase !== 'hold') return;
    const sec = Math.floor((Date.now() - holdAt) / 1000);
    setText('#pl-time', clock(sec));
    if (!goalHit && goal && sec >= goal && !(top && goal >= top)) {
      goalHit = true;
      beep('half');
      const t = $('#pl-time', root);
      if (t) t.classList.add('hit');
    }
    if (top && sec >= top) stopHold(top);
  }

  /* ---------------------------------------------------------------- rest */

  const workOf = (lg) => counted(steps.find((x) => x.kind === 'work' && x.key === lg.key && x.set === lg.set));
  const ratingOf = (k) => (k === 'engine' ? live().engine.rating : live().logs[k] && live().logs[k].rating);
  const canRate = (k) => (k === 'engine' ? live().engine.sets.length > 0 : !!live().logs[k]);

  function rateCard(k, w) {
    const mode = k === 'engine' ? 'engine' : w && w.unit === 'sec' ? 'holds' : 'reps';
    const q = mode === 'engine' ? 'How hard was the Engine?' : mode === 'holds' ? 'How much longer could you have held?' : GUIDE.effort_rating.question;
    const cur = ratingOf(k);
    return html`<div class="card pl-rate" id="pl-rate">
      <div class="sm muted">${q}</div>
      <div class="pl-rates">
        ${RATINGS.map((r) => html`<button class="${cur === r ? 'on' : ''}" data-act="rate" data-r="${r}" data-k="${k}" data-hap><b>${RATE_NAME[r]}</b><span>${RATE[r][mode]}</span></button>`)}
      </div>
    </div>`;
  }

  function showRest(s) {
    const l = live();
    const w = s.log ? workOf(s.log) : null;
    const v = w && l.logs[w.key] ? l.logs[w.key].sets[w.set] : null;
    const nx = counted(steps.slice(s.i + 1).find((x) => !isSkipped(x)));
    const def = nx && nx.ex ? exAnim((nx.kind === 'work' && l.swaps[nx.key]) || nx.ex) : null;
    const nxSub = !nx ? '' : nx.kind === 'work' ? `${nx.goal} ${nx.unit === 'sec' ? 's' : nx.goal === 1 ? 'rep' : 'reps'}${nx.perSide ? ' each side' : ''}${nx.load ? ' · ' + loadText(nx.load) : ''}` : nx.kind === 'timed' ? `${nx.sec} s` : nx.kind === 'finish' ? 'Save your session' : '';
    mount(
      root,
      html`${progress()}
        <div class="pl-restbox">
          <div class="eyebrow">${s.label}</div>
          <div class="pl-time num rest" id="pl-time">${clock(s.sec)}</div>
          <div class="bar thin"><i id="pl-bar" style="width:0%"></i></div>
        </div>
        ${v != null
          ? html`<div class="card mt12">
              <div class="row between g12">
                <div class="grow"><div class="xs dim">You did${w.perSide ? ' (weaker side)' : ''}</div><div class="b clip">${nameOf(w)}</div></div>
                <div class="stepper sm">
                  <button data-act="dec" data-hap aria-label="Less">${icon('minus')}</button>
                  <span class="v" id="pl-logv">${v}${w.unit === 'sec' ? html`<small>s</small>` : ''}</span>
                  <button data-act="inc" data-hap aria-label="More">${icon('plus')}</button>
                </div>
              </div>
            </div>`
          : ''}
        ${s.rate && canRate(s.rate) ? html`<div class="mt12">${rateCard(s.rate, w)}</div>` : ''}
        <div class="pl-grow"></div>
        ${nx
          ? html`<div class="card pl-up">
              <div class="thumb">${def ? raw(figureSVG(def, { frame: 1, hl: false })) : ''}</div>
              <div class="grow"><div class="eyebrow">Next up</div><div class="b clip">${nameOf(nx)}</div><div class="sm muted">${nxSub}</div></div>
            </div>`
          : ''}
        <div class="pl-ctl2">
          <button class="btn" data-act="add30" data-hap>+30 s</button>
          <button class="btn pri grow" data-act="skip" data-hap>${nx && nx.kind === 'finish' ? 'Finish' : 'Skip rest'}</button>
        </div>`,
    );
    phase = 'run';
    cd = new Countdown(s.sec).start();
  }

  function tickRest(s) {
    if (!cd || phase !== 'run') return;
    const left = cd.remaining();
    const sec = Math.ceil(left / 1000);
    setText('#pl-time', clock(sec));
    const bar = $('#pl-bar', root);
    if (bar) bar.style.width = `${(1 - left / cd.total) * 100}%`;
    if (sec <= 3 && sec >= 1 && sec < beeped) {
      beeped = sec;
      beep('tick');
    }
    if (left > 0) return;
    if (s.rate && canRate(s.rate) && !ratingOf(s.rate)) {
      phase = 'wait';
      beep('half');
      const c = $('#pl-rate', root);
      if (c) c.classList.add('ask');
      return;
    }
    beep('go');
    next();
  }

  function adjust(d) {
    const s = step();
    const w = s.log && workOf(s.log);
    if (!w) return;
    const by = w.unit === 'sec' ? 5 : 1;
    const cur = live().logs[w.key].sets[w.set] || 0;
    const v = clamp(cur + d * by, 0, w.unit === 'sec' ? 600 : 99);
    logSet(w.key, w.set, v);
    const n = $('#pl-logv', root);
    if (n) n.firstChild.textContent = v;
  }

  function rate(t) {
    const k = t.dataset.k;
    const r = t.dataset.r;
    save((x) => {
      if (k === 'engine') x.engine.rating = r;
      else if (x.logs[k]) x.logs[k].rating = r;
    });
    for (const b of t.parentElement.children) b.classList.toggle('on', b === t);
    const c = t.closest('.pl-rate');
    if (c) c.classList.remove('ask');
    if (step().kind === 'rest' && phase === 'wait') {
      beep('go');
      next();
    }
  }

  /* ---------------------------------------------------------------- test */

  const testType = (t) => (t.log && t.log.category ? 'cat' : t.id === 'plank_s' || t.id === 'deep_squat' ? 'time' : t.id === 'sl_bridge' ? 'sides' : 'count');
  const testCap = (t) => t.cap || (t.log && t.log.seconds ? t.log.seconds[1] : 0);

  function showTest(s) {
    const t = s.test;
    const type = testType(t);
    const saved = live().test;
    tval = type === 'sides' ? [saved.sl_bridge_l ?? null, saved.sl_bridge_r ?? null] : type === 'time' ? (saved[t.id + '_raw'] ?? saved[t.id] ?? null) : (saved[t.id] ?? null);
    mount(
      root,
      html`${progress()}
        <div class="pl-stage short" data-act="how">
          <div class="pl-fig" id="pl-fig"></div>
          <div class="pl-lead" id="pl-lead" hidden><span>Get set</span><b id="pl-leadn">3</b></div>
        </div>
        <div class="pl-info">
          <div class="pl-name">${s.name}</div>
          <div class="pl-note">${oneUnit(t.how)}</div>
          ${t.stop_if ? html`<div class="pl-note amber">Stop when ${t.stop_if}.</div>` : ''}
        </div>
        <div id="pl-test" class="mt12"></div>
        <div class="pl-grow"></div>
        <button class="btn pri lg block mt12" data-act="tsave" data-hap>Save and continue</button>
        <div class="pl-links"><button class="linkbtn" data-act="prev">Back</button><button class="linkbtn" data-act="tskip">Skip this test</button></div>`,
    );
    figure(t.ex);
    paintTest(s);
    say(s.name);
  }

  function paintTest(s) {
    const t = s.test;
    const type = testType(t);
    const box = $('#pl-test', root);
    if (!box) return;
    const cap = testCap(t);
    const num = (v, act, label) => html`<div class="pl-numrow">
      ${label ? html`<span class="label">${label}</span>` : ''}
      <div class="stepper">
        <button data-act="tdec" data-w="${act}" data-hap aria-label="Less">${icon('minus')}</button>
        <input class="input pl-num" inputmode="numeric" pattern="[0-9]*" maxlength="3" data-w="${act}" value="${v ?? ''}" placeholder="0" aria-label="${label || 'Result'}" />
        <button data-act="tinc" data-w="${act}" data-hap aria-label="More">${icon('plus')}</button>
      </div>
    </div>`;
    let body;
    if (type === 'cat') {
      body = html`<div class="list">
        ${Object.entries(t.log.category).map(([k, txt]) => html`<button class="item" data-act="tcat" data-v="${k}"><span class="pl-radio${String(tval) === k ? ' on' : ''}">${k}</span><div class="grow"><div class="t sm">${txt}</div></div></button>`)}
      </div>`;
    } else if (type === 'time') {
      body = html`<div class="row g12">
          <button class="btn grow" data-act="hold" id="pl-go">${tval != null ? 'Time it again' : 'Start timer'}</button>
          <div class="pl-time num small" id="pl-time">${clock(tval || 0)}</div>
        </div>
        <p class="xs dim mt8">The timer stops by itself at ${cap} s. Or type your time in seconds:</p>
        ${num(tval, 'v', '')}
        ${t.id === 'deep_squat' ? html`<label class="row between mt12"><span>My heels stayed down</span><span class="switch"><input type="checkbox" id="pl-heels" ${live().test.heels === false ? '' : html`checked`} /><i></i></span></label>` : ''}`;
    } else if (type === 'sides') {
      body = html`${num(tval[0], '0', 'Left leg')}${num(tval[1], '1', 'Right leg')}
        <p class="xs dim mt8">Up to ${cap} each side. The weaker side sets your level.</p>`;
    } else {
      body = html`${num(tval, 'v', '')}
        <p class="xs dim mt8 center">${cap ? `Stop at ${cap}. ` : ''}Count only clean reps.</p>`;
    }
    mount(box, body);
    haptics(box);
  }

  function testInput(t, w, v) {
    const cap = testCap(step().test) || 999;
    v = v === '' || v == null || Number.isNaN(+v) ? null : clamp(Math.round(+v), 0, cap);
    if (Array.isArray(tval)) tval[+w] = v;
    else tval = v;
    return v;
  }

  function testBump(t, d) {
    const w = t.dataset.w;
    const input = t.parentElement.querySelector('.pl-num');
    const cur = Array.isArray(tval) ? tval[+w] : tval;
    const v = testInput(t, w, (cur || 0) + d);
    input.value = v ?? '';
    if (testType(step().test) === 'time') setText('#pl-time', clock(v || 0));
  }

  function testSave() {
    const s = step();
    const t = s.test;
    const type = testType(t);
    if (Array.isArray(tval) ? tval.some((v) => v == null) : tval == null) return toast(type === 'cat' ? 'Pick the line that fits best.' : 'Enter your result first (0 is fine).');
    save((x) => {
      if (type === 'sides') {
        x.test.sl_bridge_l = tval[0];
        x.test.sl_bridge_r = tval[1];
        x.test.sl_bridge = Math.min(tval[0], tval[1]);
      } else if (t.id === 'deep_squat') {
        const heels = !!($('#pl-heels', root) || {}).checked;
        x.test.heels = heels;
        x.test.deep_squat_raw = tval;
        x.test.deep_squat = heels ? tval : 0;
      } else x.test[t.id] = +tval;
    });
    next();
  }

  /* -------------------------------------------------------------- finish */

  function summary() {
    const l = live();
    const rows = [];
    if (session.kind === 'strength') {
      for (const b of session.blocks) {
        for (const it of b.items) {
          const g = l.logs[it.key];
          if (!g) continue;
          const sets = g.sets.filter((v) => v != null);
          if (!sets.length) continue;
          rows.push({ key: it.key, name: l.swaps[it.key] && l.swaps[it.key] !== it.ex ? exName(l.swaps[it.key]) : it.title || exName(it.ex), sets, unit: counted({ kind: 'work', key: it.key, ex: it.ex, unit: it.unit }).unit, rated: !!it.ladder && !it.frozen && !session.light && !session.reduced && !l.swaps[it.key], rating: g.rating });
        }
      }
    }
    return rows;
  }

  function showFinish() {
    const l = live();
    const rows = summary();
    const sec = elapsedMs() / 1000;
    if (!l.finAt) {
      save((x) => {
        x.finAt = Date.now();
        x.day = dayKey(new Date(Date.now() - elapsedMs())); // a workout belongs to the day it was started
      });
      hush();
      beep('win');
      say('Session complete. Nice work.');
    }
    const sets = sum(rows.map((r) => r.sets.length));
    const eng = session.finisher && l.engine.sets.length;
    mount(
      root,
      html`<div class="pl-scroll">
          <div class="pl-badge pop">${icon('check')}</div>
          <div class="h1 center mt12">Done</div>
          <p class="center muted mt4">${session.title}</p>
          <div class="grid3 mt16">
            <div class="card center"><div class="num big">${Math.max(1, Math.round(sec / 60))}</div><div class="xs dim mt4">minutes</div></div>
            <div class="card center"><div class="num big">${session.kind === 'strength' ? sets : total - 1}</div><div class="xs dim mt4">${session.kind === 'strength' ? 'sets' : 'steps'}</div></div>
            <div class="card center"><div class="num big">${session.kind === 'strength' ? sum(rows.filter((r) => r.unit === 'reps').map((r) => sum(r.sets))) : session.kind === 'test' ? session.tests.filter((t) => l.test[t.id] != null).length : session.estMin}</div><div class="xs dim mt4">${session.kind === 'strength' ? 'reps' : session.kind === 'test' ? 'tests' : 'planned min'}</div></div>
          </div>
          ${rows.length
            ? html`<div class="pl-sec">Your sets <span>tap to correct the effort</span></div>
                <div class="list">
                  ${rows.map(
                    (r) => html`<div class="item pl-row">
                      <div class="grow"><div class="t">${r.name}</div><div class="s num">${r.sets.join(' / ')}${r.unit === 'sec' ? ' s' : ''}</div></div>
                      ${r.rated ? html`<div class="pl-mini">${RATINGS.map((x) => html`<button class="${(r.rating || 'solid') === x ? 'on' : ''}" data-act="rate" data-k="${r.key}" data-r="${x}">${RATE_NAME[x]}</button>`)}</div>` : ''}
                    </div>`,
                  )}
                  ${eng ? html`<div class="item pl-row"><div class="grow"><div class="t">${session.finisher.title}</div><div class="s num">${l.engine.sets.join(' / ')} of ${session.finisher.moves.length} intervals</div></div><div class="pl-mini">${RATINGS.map((x) => html`<button class="${(l.engine.rating || 'solid') === x ? 'on' : ''}" data-act="rate" data-k="engine" data-r="${x}">${RATE_NAME[x]}</button>`)}</div></div>` : ''}
                </div>`
            : ''}
          <div class="pl-sec">How was it overall?</div>
          <div class="chips">${[['easy', 'Easy'], ['good', 'Just right'], ['tough', 'Tough']].map(([k, t]) => html`<button class="chip${l.feel === k ? ' on' : ''}" data-act="feel" data-v="${k}">${t}</button>`)}</div>
        </div>
        <div class="pl-foot"><button class="btn pri lg block" data-act="commit" data-hap>Save session</button></div>`,
    );
  }

  function commit() {
    const l = live();
    if (!l) return;
    const items = Object.entries(l.logs).map(([key, g]) => ({ key, sets: (g.sets || []).filter((v) => v != null), rating: g.rating || 'solid', swapped: l.swaps[key] || undefined }));
    const engine = session.finisher && l.engine.sets.length ? { sets: l.engine.sets.map((v) => v || 0), rating: l.engine.rating || 'solid' } : null;
    const test = session.kind === 'test' ? { ...l.test } : null;
    const sec = elapsedMs() / 1000;
    let res;
    store.update((s) => {
      res = finishSession(s, { session, items, engine, test, sec, feel: l.feel }, l.day || dayKey());
      s.live = null;
    });
    keepAwake(false);
    stopAudio();
    showSaved(res, sec);
  }

  let savedAt = 0;
  function showSaved(res, sec) {
    savedAt = Date.now();
    ctx.setTop({ eyebrow: session.title, title: 'Saved', small: true });
    const st = weekStatus(store.state);
    const ups = res.ups || [];
    const levels = session.kind === 'test' ? ladderList(store.state).filter((x) => x.active) : [];
    root.classList.add('pl-fill');
    mount(
      root,
      html`<div class="pl-scroll">
          <div class="pl-badge pop">${icon(ups.some((u) => u.up) ? 'trophy' : 'check')}</div>
          <div class="h1 center mt12">${ups.some((u) => u.up) ? 'Level up' : 'Saved'}</div>
          <p class="center muted mt4">${dur(sec)} · ${st.credits} of ${st.need} sessions this week</p>
          ${ups.length
            ? html`<div class="list mt16">
                ${ups.map((u) => html`<div class="item"><div class="ico ${u.up ? '' : 'amber'}">${icon(u.up ? 'up' : 'down')}</div><div class="grow"><div class="t">${u.title}${u.load ? ' · ' + loadText(u.load) : ''}</div><div class="s">${u.name}${u.up ? '' : ' · one step back to rebuild'}</div></div></div>`)}
              </div>`
            : ''}
          ${levels.length
            ? html`<div class="pl-sec">${store.state.tests.length > 1 ? 'Your levels now' : 'Your starting levels'}</div>
                <div class="list">${levels.map((x) => html`<div class="item"><div class="grow"><div class="t">${x.title}${x.load ? ' · ' + loadText(x.load) : ''}</div><div class="s">${x.name}</div></div><span class="v num">${x.range[0]}-${x.range[1]}${x.unit === 'sec' ? ' s' : ''}</span></div>`)}</div>`
            : ''}
          ${session.kind === 'strength' && !ups.length && !session.light && !session.reduced ? html`<div class="note mt16">${icon('info')}<div>Levels move when the first set hits the top of the range. Next time, beat one number by one rep.</div></div>` : ''}
        </div>
        <div class="pl-foot"><button class="btn pri lg block" data-act="home">Done</button></div>`,
    );
  }

  /* -------------------------------------------------------------- sheets */

  function how() {
    const l = live();
    if (!l || !l.started || needTap) return;
    const s = step();
    const id = s.kind === 'work' && l.swaps[s.key] ? l.swaps[s.key] : s.ex;
    const info = exInfo(id);
    const card = PROGRAM.cards[id] || {};
    if (!info && !card.avoid) return;
    const was = cd && !paused && (s.kind === 'timed' || s.kind === 'guided');
    if (was) toggle();
    const li = (a) => (a || []).map((x) => html`<li>${x}</li>`);
    openSheet({
      title: exName(id),
      body: html`${info && info.summary ? html`<p class="muted">${info.summary}</p>` : ''}
        ${info && info.setup ? html`<div class="pl-sec">Set up</div><ul class="bul">${li(info.setup)}</ul>` : ''}
        ${info && info.steps ? html`<div class="pl-sec">Do it</div><ol class="steps">${li(info.steps)}</ol>` : ''}
        ${info && info.cues ? html`<div class="pl-sec">Think</div><ul class="bul">${li(info.cues)}</ul>` : ''}
        ${info && info.mistakes && info.mistakes.length ? html`<div class="pl-sec">Common mistakes</div><ul class="bul">${info.mistakes.map((m) => html`<li><b>${m.bad}.</b><br />${m.fix}</li>`)}</ul>` : card.avoid ? html`<div class="pl-sec">Avoid</div><p>${oneUnit(card.avoid)}</p>` : ''}
        ${info && info.breathing ? html`<div class="pl-sec">Breathing</div><p>${info.breathing}</p>` : ''}
        ${info && info.safety ? html`<div class="note mt16">${icon('shield')}<div>${info.safety}</div></div>` : ''}`,
      onClose: () => {
        if (was && paused) toggle();
      },
    });
  }

  function cant() {
    const s = step();
    const card = PROGRAM.cards[s.ex] || {};
    const flags = flagsOf(store.state);
    // never offer a move whose equipment check has not passed: a failed frame or table means a fall backward
    const unsafe = (id) => (/doorframe-row$/.test(id) && !flags.doorframe_ok) || (id === 'table-row' && !flags.table_ok);
    let swapId = card.swap && exAnim(card.swap) ? card.swap : null;
    if (swapId && unsafe(swapId)) swapId = s.ex !== 'superman-pull' && exAnim('superman-pull') ? 'superman-pull' : null;
    const scale = GUIDE.soreness_or_pain.scale;
    openSheet({
      title: "Can't do this today?",
      body: html`<p class="muted sm">A swap keeps the session going. Your level for this move stays where it is.</p>
        ${swapId ? html`<button class="btn block mt12" data-act="swap" data-v="${swapId}">${icon('swap')} Swap in: ${exName(swapId)}</button>` : card.swap && !exAnim(card.swap) ? html`<button class="btn block mt12" data-act="swap" data-v="${s.ex}">${icon('swap')} Easier: ${card.swap}</button>` : ''}
        <button class="btn block mt8" data-act="drop">Skip this exercise today</button>
        <div class="pl-sec">If something hurts</div>
        <ul class="bul sm">${scale.map((x) => html`<li><b>Pain ${x.pain}:</b> ${x.then}</li>`)}</ul>
        <p class="xs dim mt8">${GUIDE.soreness_or_pain.warning_pain}</p>`,
      onMount(body, close) {
        on(body, 'click', {
          swap: (t) => {
            close();
            save((x) => (x.swaps[s.key] = t.dataset.v));
            show();
          },
          drop: () => {
            close();
            save((x) => (x.skipped[s.key] = true));
            goto(live().i + 1);
          },
        });
      },
    });
  }

  function quit() {
    const l = live();
    if (!l) return ctx.go('', { replace: true });
    const leave = () => {
      store.update((s) => (s.live = null));
      keepAwake(false);
      stopAudio();
      ctx.go('', { replace: true });
    };
    if (!l.started) return leave();
    const any = Object.keys(l.logs).length || Object.keys(l.test).length || session.kind === 'quick' || session.kind === 'routine';
    const was = cd && !paused && (step().kind === 'timed' || step().kind === 'guided');
    if (was) toggle();
    openSheet({
      onClose: () => {
        if (was && paused && !disposed) toggle();
      },
      title: 'Leave this session?',
      body: html`<button class="btn pri block" data-act="stay">Keep going</button>
        ${any && step().kind !== 'finish' ? html`<button class="btn block mt8" data-act="end">Finish here and save</button>` : ''}
        <button class="btn ghost danger block mt8" data-act="drop">Discard this session</button>
        <p class="xs dim center mt8">You can also just close the app: the session waits for you here.</p>`,
      onMount(body, close) {
        on(body, 'click', {
          stay: () => close(),
          end: () => {
            close();
            goto(total - 1);
          },
          drop: async () => {
            close();
            if (await confirmSheet({ title: 'Discard it?', text: 'Nothing from this session will be saved.', yes: 'Discard', no: 'Back', danger: true })) leave();
          },
        });
      },
    });
  }

  /* ---------------------------------------------------------------- loop */

  function tick() {
    if (disposed) return;
    const l = live();
    if (!l || !l.started || needTap || document.hidden) return;
    const c = $('#pl-clock');
    if (c) c.textContent = clock(elapsedMs() / 1000);
    const s = step();
    if (s.kind === 'timed') tickTimed(s);
    else if (s.kind === 'rest') tickRest(s);
    else if (s.kind === 'guided') tickGuided(s);
    else if (s.kind === 'work') {
      const goal = +root.dataset.goal || s.goal;
      // the second side stops by itself when it matches the first side: no reaching for the phone mid-hold
      tickHold(goal, s.side === 2 ? goal : s.range[1]);
    }
    else if (s.kind === 'test') tickHold(0, testCap(s.test));
  }

  const off = on(root, 'click', {
    start,
    restart: async () => {
      if (!(await confirmSheet({ title: 'Start over?', text: 'What you logged in this session so far is cleared.', yes: 'Start over', no: 'Back' }))) return;
      save((x) => Object.assign(x, { i: 0, started: false, t0: 0, away: 0, logs: {}, swaps: {}, skipped: {}, engine: { sets: [], rating: null }, test: {}, feel: null, finAt: 0, day: '', side1: null, noStop: false }));
      show();
    },
    toggle,
    prev: () => goto(live().i - 1),
    skip: () => {
      const s = step();
      if (s.kind === 'rest' && s.rate && canRate(s.rate) && !ratingOf(s.rate)) {
        const c = $('#pl-rate', root);
        if (c) c.classList.add('ask');
        phase = 'wait';
        return toast('One tap first: how hard was that?');
      }
      next();
    },
    done: workDone,
    hold: holdTap,
    how,
    cant,
    add30: () => {
      if (phase === 'wait' || !cd) {
        cd = new Countdown(30).start();
        phase = 'run';
      } else cd.add(30);
      beeped = 99;
    },
    inc: () => adjust(1),
    dec: () => adjust(-1),
    rate,
    tcat: (t) => {
      tval = t.dataset.v;
      paintTest(step());
    },
    tinc: (t) => testBump(t, 1),
    tdec: (t) => testBump(t, -1),
    tsave: testSave,
    tskip: () => next(),
    feel: (t) => {
      const v = live().feel === t.dataset.v ? null : t.dataset.v;
      save((x) => (x.feel = v));
      for (const b of t.parentElement.children) b.classList.toggle('on', b === t && !!v);
    },
    commit,
    home: () => Date.now() - savedAt > 500 && ctx.go('', { replace: true }), // the second tap of a double tap on Save lands here
  });

  const onInput = (e) => {
    const t = e.target;
    if (!t.classList || !t.classList.contains('pl-num')) return;
    const v = testInput(t, t.dataset.w, t.value.replace(/[^0-9]/g, ''));
    if (String(v ?? '') !== t.value) t.value = v ?? '';
    if (step().kind === 'test' && testType(step().test) === 'time') setText('#pl-time', clock(v || 0));
  };
  root.addEventListener('input', onInput);
  // A phone call, Siri or another app can leave the sound engine interrupted. Only a tap may wake it, so every tap tries.
  const wake = () => {
    if (!needTap && live() && live().started) unlockAudio();
  };
  root.addEventListener('click', wake, true); // click, not pointerdown: a finger only counts as a gesture once it lifts

  const onVis = () => {
    const l = live();
    if (!l || !l.started || needTap) return;
    if (document.hidden) {
      hiddenAt = Date.now();
      save((x) => (x.seen = Date.now()));
      const s = step();
      if (phase === 'hold') return stopHold(Math.floor((Date.now() - holdAt) / 1000)); // you left the hold: it ends here
      if ((s.kind === 'timed' || s.kind === 'guided') && cd && !paused) toggle(); // a move cannot run while you are away; rests keep counting
    } else if (hiddenAt) {
      const gap = Date.now() - hiddenAt;
      hiddenAt = 0;
      if (gap > 120000) save((x) => (x.away = (x.away || 0) + gap)); // a long break does not count as session time
      const s = step();
      if ((s.kind === 'timed' || s.kind === 'guided') && paused) {
        if (gap < 4000) toggle();
        else toast('Paused while you were away. Tap play to carry on.', 3200);
      }
    }
  };
  document.addEventListener('visibilitychange', onVis);

  show();

  return () => {
    disposed = true;
    clearInterval(iv);
    off();
    root.removeEventListener('input', onInput);
    root.removeEventListener('click', wake, true);
    document.removeEventListener('visibilitychange', onVis);
    killFig();
    hush();
    keepAwake(false);
    stopAudio();
    if (live()) save((x) => (x.seen = Date.now()));
  };
}
