/* Train: this week's sessions, extra sessions and routines, your levels, the program map. */
import { store, dayView } from '../core/store.js';
import { html, raw, mount, on, $, clamp, plural } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { dayKey, addDays, fmtDay, range, DOW, weekday } from '../core/dates.js';
import { loadText, oneUnit } from '../core/units.js';
import { haptics } from '../core/audio.js';
import { openSheet, toast } from '../ui/sheet.js';
import { startCode, startRoutine, startQuick, gated, gateSheet } from '../ui/startflow.js';
import { launch } from './player.js';
import { figureSVG } from '../rig/rig.js';
import { exAnim } from '../logic/exinfo.js';
import { PROGRAM } from '../data/program.js';
import { todayPlan, buildSession, buildTest, buildRoutine, buildIndoorWalk, codeName, ladderList, nextQuick, ROUTINES, Q10_IDS } from '../logic/program.js';
import * as N from '../logic/nutrition.js';
import { walkingOnHold, trainingGate } from '../logic/health.js';

const ROUTINE_META = {
  morning_flow: { ic: 'sun', color: 'amber', sub: 'Loosen up after waking' },
  desk_neck: { ic: 'desk', color: 'sky', sub: 'Neck and upper back' },
  desk_hips: { ic: 'desk', color: 'sky', sub: 'Hips and legs' },
  desk_energy: { ic: 'bolt', color: 'sky', sub: 'Wake up at your desk' },
  evening_winddown: { ic: 'moon', color: 'violet', sub: 'Stretch and slow down before bed' },
  flex_long: { ic: 'stretch', color: 'mint', sub: 'The long flexibility session' },
  active_recovery: { ic: 'leaf', color: 'mint', sub: 'Easy movement on a rest day' },
  kegel_set: { ic: 'shield', color: 'violet', sub: 'Pelvic floor: squeeze, hold, relax' },
};

export const view = {
  tab: 'train',
  render(ctx) {
    const s = store.state;
    const k = dayKey();
    const plan = todayPlan(s, k);
    const st = plan.status;
    const def = st.def;
    const flags = s.program.flags;
    // training on hold after the health questions: say so before anything can be started
    const gate = trainingGate(s);
    const onHold = !!gate && gate.level !== 'todo';
    const hold = onHold ? html`<div class="card ${gate.level === 'stop' ? 'rose' : 'amber'} tr-hold"><div class="h3">${gate.title}</div><p class="muted sm mt4">${gate.text}</p><button class="btn block mt12" data-act="gate">What now?</button></div>` : '';

    ctx.setTop({
      title: 'Train',
      actions: html`<button class="iconbtn clear" data-act="library" aria-label="Exercise library">${icon('search')}</button><button class="iconbtn clear" data-act="guide" aria-label="Guide">${icon('book')}</button>`,
      handlers: { library: () => ctx.go('library'), guide: () => ctx.go('guide') },
    });

    const info = (code) => {
      try {
        const b = code === 'TEST' ? buildTest(s) : buildSession(s, code);
        return { title: code === 'TEST' ? codeName(s, 'TEST') : b.title, min: b.estMin, session: b };
      } catch {
        return { title: codeName(s, code), min: 30, session: null };
      }
    };
    const thumb = (ex) => {
      const d = exAnim(ex);
      return html`<div class="thumb">${d ? raw(figureSVG(d, { frame: 1, hl: false })) : ''}</div>`;
    };

    /* ------------------------------------------------------ this week */

    function weekCard() {
      if (!st.started && onHold) return '';
      if (!st.started)
        return html`<div class="card hero">
          <div class="eyebrow">26 weeks · 6 phases</div>
          <div class="h2 mt8">It starts with day 1</div>
          <p class="muted sm mt4">A short fitness check finds your level on every exercise. After it, this page shows your week.</p>
          <button class="btn pri lg block mt16" data-act="go" data-code="TEST" data-hap>${icon('play')} Start day 1</button>
        </div>`;
      const firstOpen = st.plan.find((x) => !x.done);
      const days = range(st.start, addDays(st.start, 6));
      const trained = new Set(st.done.map((x) => x.d));
      const rows = st.plan.map((x) => {
        const i = x.done ? null : info(x.code);
        const done = x.done ? [...st.done].reverse().find((y) => y.code === x.code) : null;
        return html`<button class="item tr-row${x.done ? ' done' : ''}" data-act="${x.done ? 'none' : 'go'}" data-code="${x.code}" ${x.done ? html`disabled` : ''}>
          <span class="tr-code${x.done ? ' done' : x === firstOpen ? ' next' : ''}">${x.done ? icon('check') : x.code === 'TEST' ? 'T' : x.code}</span>
          <div class="grow"><div class="t">${x.done ? (done ? done.title : codeName(s, x.code)) : i.title}</div><div class="s">${x.done ? (done ? `Done ${fmtDay(done.d)} · ${Math.max(1, Math.round((done.sec || 0) / 60))} min` : 'Done') : `${i.min} min${x === firstOpen ? ' · next up' : ''}`}</div></div>
          ${x.done ? '' : html`<span class="tr-play">${icon('play')}</span>`}
        </button>`;
      });
      const need = st.need;
      return html`<div class="card hero tr-week">
          <div class="row between"><div class="eyebrow">Week ${st.week}${st.looping ? ' · bonus round' : ' of 26'} · ${st.phase.name}</div>${st.light ? html`<span class="tag sky">Light week</span>` : st.attempt > 1 ? html`<span class="tag amber">Again</span>` : ''}</div>
          <p class="mt8 tr-head">${def.headline || st.phase.purpose}</p>
          <div class="tr-days mt12">${days.map((d) => html`<span class="${trained.has(d) ? 'on' : ''}${d === k ? ' today' : ''}"><i></i>${DOW[weekday(d)].charAt(0)}</span>`)}</div>
          <div class="row between mt12 sm"><span class="muted">${st.passed ? 'Week passed' : `${st.credits} of ${need} sessions`}</span><span class="muted">${st.daysLeft > 1 ? `${st.daysLeft} days left` : st.daysLeft === 1 ? 'Last day of the week' : ''}</span></div>
          <div class="bar mt8"><i style="width:${Math.round(clamp(st.credits / need, 0, 1) * 100)}%"></i></div>
        </div>
        ${st.reentry ? html`<div class="note mt12">${icon('info')}<div>Re-entry week after time off: at most 2 rounds, plenty in reserve, no Engine. It gets you back safely and does not move the program on.</div></div>` : ''}
        ${st.attempt > 1 && !st.light ? html`<div class="note mt12">${icon('repeat')}<div>Same week again, and that is fine. Two full sessions pass it this time. Your levels keep moving.</div></div>` : ''}
        <div class="list mt12">${rows}</div>
        ${movement()}`;
    }

    /** Walking and stretching for the week, next to the training sessions. */
    function movement() {
      if (walkingOnHold(s)) return html`<div class="note mt12">${icon('info')}<div>Walking and stretching goals wait until a doctor has cleared you. Water, sleep and food logging still work.</div></div>`;
      const days = range(st.start, addDays(st.start, 6)).filter((d) => d <= k);
      const walkMin = days.reduce((n, d) => n + (dayView(s, d).walkMin || 0), 0) + s.sessions.filter((x) => x.code === 'INDOOR_WALK' && x.d >= st.start).length * 15;
      const stretches = s.sessions.filter((x) => x.d >= st.start && (x.code === 'EVENING_WINDDOWN' || x.code === 'FLEX')).length;
      const wt = N.walkTarget(s);
      const cell = (name, have, goal, unit, cls) => html`<div class="grow"><div class="xs muted">${name}</div><div class="mt4"><b class="num tr-num">${have}</b><span class="xs dim"> / ${goal}${unit}</span></div><div class="bar thin ${cls} mt4"><i style="width:${Math.round(clamp(goal ? have / goal : 0, 0, 1) * 100)}%"></i></div></div>`;
      return html`<div class="card mt12">
        <div class="row between"><div class="eyebrow">Also this week</div><button class="linkbtn tr-link" data-act="nav" data-to="guide/steps">Why</button></div>
        <div class="row g16 mt8">${cell('Brisk walking', walkMin, def.brisk, ' min', 'sky')}${cell('Evening stretches', stretches, def.stretch, '', 'violet')}</div>
        <p class="xs dim mt12">Daily walking target: ${wt.steps.toLocaleString('en-US')} steps. Log walks on the Today screen.</p>
      </div>`;
    }

    /* ----------------------------------------------------- extras */

    function extras() {
      const q = PROGRAM.quick10[nextQuick(s)];
      const usedCredit = st.started && st.done.some((x) => x.code === 'QUICK10' || x.code === 'D');
      const rows = [];
      if (st.started && def.optional.includes('D') && !st.plan.some((x) => x.code === 'D'))
        rows.push(html`<button class="item" data-act="go" data-code="D"><span class="ico">${icon('bolt')}</span><div class="grow"><div class="t">${codeName(s, 'D')}</div><div class="s">Optional 4th day · ${info('D').min} min</div></div><span class="tr-play">${icon('play')}</span></button>`);
      rows.push(html`<button class="item" data-act="quick"><span class="ico amber">${icon('timer')}</span><div class="grow"><div class="t">Quick 10: ${q.name}</div><div class="s">${usedCredit ? 'Bonus movement today' : 'Short on time? Counts as a session, once a week'}</div></div><span class="tr-play">${icon('play')}</span></button>`);
      rows.push(html`<button class="item" data-act="quicklist"><span class="ico gray">${icon('list')}</span><div class="grow"><div class="t">All Quick 10 sessions</div><div class="s">${Q10_IDS.length} to choose from, plus the gentle Reset 10</div></div>${icon('right', 'chev')}</button>`);
      return html`<div class="pl-sec">Short on time</div><div class="list">${rows}</div>`;
    }

    function routines() {
      return html`<div class="pl-sec">Mobility and recovery</div>
        <div class="list">
          ${ROUTINES.map((id) => {
            const r = buildRoutine(s, id);
            const m = ROUTINE_META[id];
            return html`<button class="item" data-act="routine" data-id="${id}"><span class="ico ${m.color}">${icon(m.ic)}</span><div class="grow"><div class="t">${r.title.replace(/^Desk reset \d: /, 'Desk reset: ').replace(/^./, (c) => c.toUpperCase())}</div><div class="s">${r.estMin} min · ${m.sub}</div></div><span class="tr-play">${icon('play')}</span></button>`;
          })}
          <button class="item" data-act="indoor"><span class="ico mint">${icon('walk')}</span><div class="grow"><div class="t">Indoor walk</div><div class="s">15 min · counts as brisk walking when the weather says no</div></div><span class="tr-play">${icon('play')}</span></button>
        </div>`;
    }

    /* ------------------------------------------------------ levels */

    function levels() {
      const list = ladderList(s).filter((x) => x.active);
      if (!s.tests.length || !list.length) return '';
      return html`<div class="pl-sec">Your levels <button class="linkbtn tr-link" data-act="nav" data-to="progress">Progress</button></div>
        <div class="list">
          ${list.map(
            (x) => html`<button class="item" data-act="ex" data-id="${x.ex}">
              ${thumb(x.ex)}
              <div class="grow"><div class="t">${x.title}${x.load ? html` <span class="tag lime">${loadText(x.load)}</span>` : ''}</div><div class="s">${x.name} · ${x.range[0]}-${x.range[1]}${x.unit === 'sec' ? ' s' : ' reps'}${x.perSide ? ' each side' : ''}</div>
                <div class="tr-steps">${Array.from({ length: x.steps }, (_, i) => html`<i class="${i < x.step ? 'on' : ''}"></i>`)}</div></div>
              ${icon('right', 'chev')}
            </button>`,
          )}
        </div>`;
    }

    /* ----------------------------------------------------- set-up */

    function setup() {
      const rows = [];
      const week = s.program.week || 1;
      if (s.profile.equipment.table && !flags.table_ok && week >= 8)
        rows.push(html`<button class="item" data-act="table"><span class="ico amber">${icon('desk')}</span><div class="grow"><div class="t">Table rows can start</div><div class="s">Do the table check first. It takes two minutes.</div></div>${icon('right', 'chev')}</button>`);
      rows.push(html`<button class="item" data-act="nav" data-to="welcome?edit=gear"><span class="ico gray">${icon('sliders')}</span><div class="grow"><div class="t">Equipment</div><div class="s">Door frame: ${flags.doorframe_ok ? 'passed' : 'not used'} · Table: ${flags.table_ok ? 'passed' : week >= 8 ? 'not checked' : 'from week 8'}</div></div>${icon('right', 'chev')}</button>`);
      rows.push(html`<button class="item" data-act="nav" data-to="welcome?edit=1"><span class="ico gray">${icon('calendar')}</span><div class="grow"><div class="t">Training days</div><div class="s">${(s.profile.trainDays || []).map((d) => DOW[d]).join(', ') || 'Not set'}</div></div>${icon('right', 'chev')}</button>`);
      return html`<div class="pl-sec">Set-up</div><div class="list">${rows}</div>`;
    }

    function map() {
      const cur = st.phase.id;
      return html`<div class="pl-sec">The program <button class="linkbtn tr-link" data-act="nav" data-to="guide/start">How it works</button></div>
        <div class="list">
          ${PROGRAM.phases.map(
            (p, i) => html`<button class="item" data-act="phase" data-id="${p.id}">
              <span class="tr-code${st.started && p.id === cur ? ' next' : st.started && p.weeks[1] < st.week ? ' done' : ''}">${st.started && p.weeks[1] < st.week ? icon('check') : i + 1}</span>
              <div class="grow"><div class="t">${p.name}</div><div class="s">Weeks ${p.weeks[0]}-${p.weeks[1]} · ${p.purpose}</div></div>
              ${icon('right', 'chev')}
            </button>`,
          )}
        </div>
        <div class="row g8 mt12"><button class="btn sm grow" data-act="nav" data-to="guide/pain">${icon('info')} Pain rules</button><button class="btn sm grow danger" data-act="nav" data-to="guide/help">${icon('sos')} Stop and get help</button></div>`;
    }

    mount(ctx.root, html`${hold}${weekCard()}${extras()}${routines()}${levels()}${setup()}${map()}`);
    haptics(ctx.root);

    /* ----------------------------------------------------- sheets */

    function quickList() {
      openSheet({
        title: 'Quick 10',
        body: html`<p class="muted sm">${PROGRAM.quick10.rules.effort.replace(/^./, (c) => c.toUpperCase())}. One Quick 10 a week can count as a session.</p>
          <div class="list mt12">
            ${Q10_IDS.map((id) => html`<button class="item" data-act="q" data-id="${id}"><span class="ico amber">${icon('timer')}</span><div class="grow"><div class="t">${PROGRAM.quick10[id].name}</div><div class="s">${(PROGRAM.quick10[id].stations || []).length} stations · ${PROGRAM.quick10[id].rounds} rounds</div></div><span class="tr-play">${icon('play')}</span></button>`)}
            <button class="item" data-act="q" data-id="q10_reset"><span class="ico mint">${icon('leaf')}</span><div class="grow"><div class="t">${PROGRAM.quick10.q10_reset.name}</div><div class="s">For bad-sleep, very sore or stressed days. Keeps your streak, no session credit.</div></div><span class="tr-play">${icon('play')}</span></button>
          </div>`,
        onMount(body, close) {
          on(body, 'click', {
            q: (t) => {
              close();
              startQuick(ctx, t.dataset.id);
            },
          });
        },
      });
    }

    function phaseSheet(id) {
      const p = PROGRAM.phases.find((x) => x.id === id);
      const line = (name, text) => (text ? html`<div class="item"><div class="grow"><div class="s">${name}</div><div class="t sm">${text}</div></div></div>` : '');
      openSheet({
        title: `${p.name}: weeks ${p.weeks[0]}-${p.weeks[1]}`,
        body: html`<p>${p.purpose}</p>
          <div class="list mt12">${line('Sessions', p.split)}${line('Sets per exercise', p.sets_per_exercise)}${line('Reps', p.rep_ranges)}${line('Effort', p.effort)}${line('Rest', p.rest)}${line('Conditioning', p.conditioning)}</div>
          <div class="pl-sec">Week by week</div>
          <div class="list">${PROGRAM.weeks.filter((w) => w.phase === id).map((w) => html`<div class="item"><span class="tr-code${st.started && w.w === st.week ? ' next' : ''}">${w.w}</span><div class="grow"><div class="t sm">${w.headline}</div><div class="s">${w.type === 'light' ? 'Light week with re-test' : w.type === 'taper' ? 'Taper week' : `${w.order.filter((c) => !w.optional.includes(c)).length} sessions${w.optional.includes('D') ? ' + optional 4th' : ''}`} · ${w.steps.toLocaleString('en-US')} steps a day</div></div></div>`)}</div>`,
      });
    }

    function tableSheet() {
      const list = PROGRAM.checks.table;
      openSheet({
        title: 'Table check',
        body: html`<p class="muted sm">Table rows are the next step for your back. Every line must be true, every time.</p>
          <div class="list mt12">${list.slice(0, 4).map((t, i) => html`<label class="item ob-check"><input type="checkbox" data-i="${i}" /><span class="ob-box">${icon('check')}</span><div class="grow sm">${oneUnit(t)}</div></label>`)}</div>
          <p class="xs dim mt12">Repeat the press test at the start of every table-row session.</p>
          <button class="btn pri block mt16" data-act="pass" disabled>All four are true</button>
          <button class="btn ghost block mt8" data-act="fail">Not safe: keep my current rows</button>`,
        onMount(body, close) {
          const btn = $('[data-act="pass"]', body);
          body.addEventListener('change', () => {
            btn.disabled = [...body.querySelectorAll('input[type=checkbox]')].some((x) => !x.checked);
          });
          on(body, 'click', {
            pass: () => {
              store.update((x) => {
                x.program.flags.table_ok = true;
              });
              close();
              toast('Table rows unlocked');
              ctx.refresh();
            },
            fail: () => {
              store.update((x) => {
                x.program.flags.table_ok = false;
                x.profile.equipment.table = false;
              });
              close();
              ctx.refresh();
            },
          });
        },
      });
    }

    return on(ctx.root, 'click', {
      go: (t) => startCode(ctx, t.dataset.code),
      gate: () => gateSheet(ctx, gate, () => ctx.refresh()),
      quick: () => startQuick(ctx),
      quicklist: quickList,
      routine: (t) => startRoutine(ctx, t.dataset.id),
      indoor: () => gated(ctx, () => launch(buildIndoorWalk(), ctx.go)),
      ex: (t) => ctx.go('ex/' + t.dataset.id),
      nav: (t) => ctx.go(t.dataset.to),
      phase: (t) => phaseSheet(t.dataset.id),
      table: tableSheet,
    });
  },
};
