/* Today: what to do now. The plan card, the day's habits, food at a glance, two-minute routines. */
import { store, dayRec, dayView } from '../core/store.js';
import { html, mount, on, $, clamp, plural } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { dayKey, addDays, diffDays, fmtDay, fmtTime, greeting, nowMin, parseKey, weekday, DOW_LONG, MONTHS_LONG } from '../core/dates.js';
import { imperial, kgText } from '../core/units.js';
import { haptics } from '../core/audio.js';
import { openSheet, confirmSheet } from '../ui/sheet.js';
import { weighSheet, weightOn } from '../ui/weigh.js';
import { startCode, startRoutine, startQuick, gateSheet, gated } from '../ui/startflow.js';
import { launch } from './player.js';
import { trainingGate, walkingOnHold, sugarRisk } from '../logic/health.js';
import { todayPlan, buildSession, buildTest, buildRoutine, buildIndoorWalk, codeName, phaseOf } from '../logic/program.js';
import * as N from '../logic/nutrition.js';
import { getWeather, lastWeather, heatRule, skyText, isWet, tempText } from '../logic/weather.js';
import { compileSteps } from '../logic/steps.js';
import { GUIDE } from '../data/program.js';
import { SAFETY } from '../data/nutrition.js';

const longDay = (k) => {
  const d = parseKey(k);
  return `${DOW_LONG[d.getDay()]}, ${MONTHS_LONG[d.getMonth()]} ${d.getDate()}`;
};
const fmtNum = (n) => Math.round(n || 0).toLocaleString('en-US');
const mins = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`);

export const view = {
  tab: 'today',
  render(ctx) {
    const s = store.state;
    const k = dayKey();
    const now = new Date();
    // food, water and habits follow the "food day": shortly after midnight it is still yesterday's evening
    const fk = N.eveningKey(s, now);
    const lateNight = fk !== k;
    const plan = todayPlan(s, k);
    const st = plan.status;
    const gate = trainingGate(s);
    const calm = N.isCalm(s);
    const streak = N.streak(s, fk);
    let alive = true;

    ctx.setTop({
      eyebrow: longDay(k),
      title: `${greeting(now)}${s.profile.name ? ', ' + s.profile.name : ''}`,
      actions: html`<button class="td-streak${streak.days ? ' on' : ''}" data-act="streak" aria-label="Streak: ${streak.days} days">${icon('flame')}<b class="num">${streak.days}</b></button>`,
      handlers: { streak: streakSheet },
    });

    /* ------------------------------------------------------- plan card */

    const firstOpen = st.plan.find((x) => !x.done);
    const dots = () =>
      st.started && st.plan.length
        ? html`<div class="td-dots">${st.plan.map((x) => html`<span class="${x.done ? 'done' : x === firstOpen ? 'next' : ''}">${x.done ? icon('check') : ''}${x.code === 'TEST' ? 'Test' : x.code}</span>`)}</div>`
        : '';
    const eyebrow = !st.started ? 'Start here' : `Week ${st.week}${st.attempt > 1 ? ', again' : ''} · ${st.phase.name}${st.light ? ' · light week' : ''}`;
    const countdown = () => {
      const p = s.profile;
      if (!p.goalDate) return '';
      const n = diffDays(k, p.goalDate);
      if (n < 0) return '';
      return html`<div class="td-count">${icon('calendar')}<span>${n === 0 ? `Today: ${p.goalLabel || 'your big day'}` : `${plural(n, 'day')} to ${p.goalLabel || fmtDay(p.goalDate, { dow: false })}`}</span></div>`;
    };
    const sessionInfo = (code) => {
      try {
        const b = code === 'TEST' ? buildTest(s) : buildSession(s, code);
        return { title: code === 'TEST' ? codeName(s, 'TEST') : b.title, min: b.estMin, moves: b.kind === 'strength' ? b.blocks.reduce((n, x) => n + x.items.length, 0) : b.tests.length };
      } catch {
        return { title: codeName(s, code), min: 30, moves: 0 };
      }
    };

    function planCard() {
      const wrap = (body, cls = 'hero') => html`<div class="card ${cls} td-plan"><div class="row between"><div class="eyebrow">${eyebrow}</div>${dots()}</div>${body}${countdown()}</div>`;
      if (s.live) {
        const steps = compileSteps(s.live.session).length;
        return wrap(html`<div class="h2 mt8">${s.live.session.title}</div>
          <p class="muted sm mt4">${s.live.started ? `In progress: step ${Math.min(s.live.i + 1, steps)} of ${steps}` : 'Ready when you are'}</p>
          <div class="row g8 mt16"><button class="btn pri grow" data-act="resume" data-hap>${icon('play')} ${s.live.started ? 'Resume' : 'Start'}</button><button class="btn" data-act="discard">Discard</button></div>`);
      }
      if (gate && gate.level !== 'todo' && plan.kind !== 'done')
        return wrap(html`<div class="h2 mt8">${gate.title}</div><p class="muted sm mt4">${gate.text}</p>
          <button class="btn block mt16" data-act="gate">What now?</button>`, gate.level === 'stop' ? 'rose' : 'amber');
      const next = plan.code;
      if (plan.kind === 'start') {
        const i = sessionInfo('TEST');
        return wrap(html`<div class="h2 mt8">Day 1: find your level</div>
          <p class="muted sm mt4">About ${i.min} minutes. A few easy tests set your starting point for every exercise. Nothing goes to failure.</p>
          <button class="btn pri lg block mt16" data-act="go" data-code="TEST" data-hap>${icon('play')} Start day 1</button>`);
      }
      if (plan.kind === 'done') {
        const done = s.sessions.filter((x) => x.d === k && x.kind !== 'routine');
        const last = done[done.length - 1] || s.sessions.filter((x) => x.d === k).pop();
        const ups = (last?.ups || []).filter((u) => u.up);
        return wrap(html`<div class="row g12 mt8"><span class="td-tick">${icon('check')}</span><div class="grow"><div class="h2">Done for today</div><p class="muted sm">${last ? `${last.title} · ${Math.max(1, Math.round((last.sec || 0) / 60))} min` : ''}</p></div></div>
          ${ups.length ? html`<p class="sm mt12 lime">${icon('up', 'ic-s')} ${ups.length === 1 ? `Level up: ${ups[0].title}` : `${ups.length} level-ups today`}</p>` : ''}
          <p class="muted sm mt12">${st.next ? `${plural(plan.remaining, 'session')} left this week. Eat your protein, walk, sleep.` : 'That completes the week. Recovery is where it turns into muscle.'}</p>`);
      }
      if (plan.kind === 'event')
        return wrap(html`<div class="h2 mt8">Today is the day</div><p class="muted sm mt4">You did the work. An easy 12-minute primer this morning makes you feel sharp. It is optional.</p>
          <button class="btn pri block mt16" data-act="go" data-code="PRIMER" data-hap>${icon('play')} Morning primer</button>`);
      if (plan.kind === 'weekdone') {
        const from = addDays(st.start, 7);
        return wrap(html`<div class="row g12 mt8"><span class="td-tick">${icon('trophy')}</span><div class="grow"><div class="h2">Week ${st.week} complete</div><p class="muted sm">${s.program.reentryWeek ? `Week ${st.week} continues` : `Week ${st.week + 1} starts`} ${DOW_LONG[weekday(from)]}.</p></div></div>
          <div class="row g8 mt16"><button class="btn grow" data-act="routine" data-id="active_recovery">Active recovery</button><button class="btn grow" data-act="quick">Bonus Quick 10</button></div>`);
      }
      const i = sessionInfo(next);
      const meta = `${i.min} min${i.moves ? ` · ${i.moves} ${next === 'TEST' ? 'tests' : 'exercises'}` : ''}`;
      if (plan.kind === 'train')
        return wrap(html`<div class="h2 mt8">${i.title}</div>
          <p class="muted sm mt4">${meta}${st.reentry ? ' · re-entry week, lighter on purpose' : plan.behind && st.daysLeft <= 3 ? ` · ${plural(plan.remaining, 'session')} left, ${plural(st.daysLeft, 'day')} to go` : ''}</p>
          <button class="btn pri lg block mt16" data-act="go" data-code="${next}" data-hap>${icon('play')} Start workout</button>`);
      if (plan.kind === 'rest')
        return wrap(html`<div class="h2 mt8">Rest day</div>
          <p class="muted sm mt4">${plan.twoInARow ? 'Two training days in a row. Today the muscles rebuild.' : 'You trained yesterday. Walk, stretch and eat well today.'}</p>
          <div class="row g8 mt16"><button class="btn pri grow" data-act="routine" data-id="active_recovery" data-hap>Active recovery</button>${plan.twoInARow ? '' : html`<button class="btn" data-act="go" data-code="${next}">Train anyway</button>`}</div>`, 'sky');
      return wrap(html`<div class="h2 mt8">No session planned today</div>
        <p class="muted sm mt4">Next up: ${i.title} (${meta}). Feel like it today? Go ahead.</p>
        <div class="row g8 mt16"><button class="btn pri grow" data-act="go" data-code="${next}" data-hap>${icon('play')} Do it today</button><button class="btn" data-act="quick">Quick 10</button></div>`, '');
    }

    /* ------------------------------------------------------ habits */

    function habitRows() {
      const list = N.habitsToday(s, fk, now);
      const water = dayView(s, fk).water || 0;
      return list.map((h) => {
        const tail =
          h.id === 'water'
            ? html`<button class="td-plus" data-act="water" data-hap aria-label="Add a glass of water">${icon('plus')}</button>`
            : h.id === 'walk'
              ? html`<button class="td-plus ghost" data-act="walk" aria-label="Log a walk">${icon('edit')}</button>`
              : '';
        return html`<div class="item td-habit${h.done ? ' done' : ''}">
          <button class="td-check" data-act="habit" data-id="${h.id}" data-auto="${h.auto ? 1 : ''}" data-hap aria-label="${h.name}" aria-pressed="${h.done}">${h.done ? icon('check') : icon(h.icon)}</button>
          <button class="grow td-hbody" data-act="habit" data-id="${h.id}" data-auto="${h.auto ? 1 : ''}">
            <span class="t">${h.name}</span><span class="s">${h.id === 'water' ? `${water} of ${N.waterGoal(s, fk)} glasses` : h.hint}</span>
            ${h.progress != null && !h.done ? html`<span class="bar thin mt8"><i style="width:${Math.round(clamp(h.progress, 0, 1) * 100)}%"></i></span>` : ''}
          </button>
          ${tail}
        </div>`;
      });
    }

    function weightRow() {
      if (calm) return '';
      const have = weightOn(s, k);
      const morning = nowMin(now) < 12 * 60;
      if (have == null && !morning && s.weights.length) return '';
      const tr = N.trend(s, k);
      return html`<button class="item" data-act="weigh">
        <span class="ico sky">${icon('scale')}</span>
        <div class="grow"><div class="t">${have != null ? `Weighed in: ${kgText(have)}` : 'Weigh in'}</div><div class="s">${tr.avg7 != null ? `7-day average ${kgText(tr.avg7)}${tr.perWeek != null ? ` · ${tr.perWeek <= 0 ? 'down' : 'up'} ${kgText(Math.abs(tr.perWeek))} a week` : ''}` : 'Three weigh-ins a week are enough for a trend.'}</div></div>
        ${icon('right', 'chev')}
      </button>`;
    }

    /* -------------------------------------------------------- food */

    function fuelCard() {
      const t = N.targets(s, fk);
      const tot = N.dayTotals(s, fk);
      const ks = N.kitchenStatus(s, now);
      const kitchen = ks.closed
        ? html`<div class="td-line">${icon('moon', 'ic-s')}<span>Kitchen closed since ${fmtTime(ks.closesAt)}. Craving? <b>Open the toolkit.</b></span></div>
            ${sugarRisk(s) ? html`<div class="td-line">${icon('info', 'ic-s')}<span>${SAFETY.lowSugar}</span></div>` : ''}`
        : ks.minsLeft <= 240
          ? html`<div class="td-line">${icon('clock', 'ic-s')}<span>Kitchen closes at ${fmtTime(ks.closesAt)}, in ${mins(ks.minsLeft)}.</span></div>`
          : '';
      if (calm)
        return html`<button class="card tap td-fuel" data-act="nav" data-to="fuel"><div class="row between"><div class="eyebrow">Food</div>${icon('right', 'chev')}</div>
          <p class="mt8">Balanced plates today: half vegetables, a palm of protein, a fist of carbs.</p></button>`;
      if (t.locked)
        return html`<button class="card tap td-fuel" data-act="nav" data-to="fuel"><div class="row between"><div class="eyebrow">Food</div>${icon('right', 'chev')}</div>
          <p class="mt8">${tot.count ? `${plural(tot.count, 'thing')} logged today.` : 'Log what you eat. Targets appear after the health check.'}</p>${kitchen}</button>`;
      const bar = (name, have, goal, unit, cls) => html`<div class="grow"><div class="row between base"><span class="xs muted">${name}</span><span class="xs dim">${fmtNum(goal)}${unit}</span></div>
        <div class="num td-big">${fmtNum(have)}</div><div class="bar thin ${cls} mt4"><i style="width:${Math.round(clamp(goal ? have / goal : 0, 0, 1) * 100)}%"></i></div></div>`;
      return html`<button class="card tap td-fuel" data-act="nav" data-to="${ks.closed ? 'fuel/sos' : 'fuel'}">
        <div class="row between"><div class="eyebrow">${lateNight ? 'Food, still yesterday' : 'Food today'}${t.trainingDay ? ' · training day' : ''}</div>${icon('right', 'chev')}</div>
        <div class="row g16 mt12">${bar('Calories', tot.kcal, t.kcal, '', '')}${bar('Protein', tot.protein, t.protein, ' g', 'sky')}</div>
        ${kitchen}
      </button>`;
    }

    /* ---------------------------------------------------- routines */

    function quickRow() {
      const m = nowMin(now);
      const todays = s.sessions.filter((x) => x.d === k);
      const did = (code) => todays.some((x) => x.code === code);
      const deskDone = todays.filter((x) => String(x.code).startsWith('DESK_')).length;
      const deskAll = s.sessions.filter((x) => String(x.code).startsWith('DESK_')).length;
      const desk = ['desk_neck', 'desk_hips', 'desk_energy'][deskAll % 3];
      const deskGoal = phaseOf(s.program.week || 1).id === 'P1' ? 1 : 2;
      const est = (id) => buildRoutine(s, id).estMin;
      const items = [
        { id: 'morning_flow', name: 'Morning flow', sub: `${est('morning_flow')} min`, ic: 'sun', color: 'amber', done: did('MORNING_FLOW'), at: m < 11 * 60 ? 0 : 5 },
        { id: desk, name: 'Desk reset', sub: deskDone ? `${deskDone} of ${deskGoal} today` : `${est(desk)} min`, ic: 'desk', color: 'sky', done: deskDone >= deskGoal, at: m >= 9 * 60 && m < 18 * 60 ? 1 : 3 },
        { id: 'kegel_set', name: 'Pelvic floor', sub: `${est('kegel_set')} min`, ic: 'shield', color: 'violet', done: did('KEGEL'), at: 2 },
        { id: 'evening_winddown', name: 'Wind-down', sub: `${est('evening_winddown')} min`, ic: 'moon', color: 'violet', done: did('EVENING_WINDDOWN'), at: m >= 19 * 60 ? 0 : 4 },
        { id: 'indoor', name: 'Indoor walk', sub: '15 min', ic: 'walk', color: 'mint', done: did('INDOOR_WALK'), at: 6 },
        { id: 'breathe', name: 'Breathe', sub: '2 min', ic: 'leaf', color: 'mint', done: false, at: 7 },
      ].filter((x) => x.id !== 'indoor' || !walkingOnHold(s)).sort((a, b) => a.at - b.at);
      return html`<div class="td-quick">${items.map(
        (x) => html`<button class="td-q${x.done ? ' done' : ''}" data-act="routine" data-id="${x.id}">
          <span class="ico ${x.color}">${x.done ? icon('check') : icon(x.ic)}</span><span class="t">${x.name}</span><span class="s">${x.sub}</span>
        </button>`,
      )}</div>`;
    }

    /* ---------------------------------------------------- weather */

    function weatherCard(wx) {
      if (!wx) return '';
      const imp = imperial();
      const heat = heatRule(Math.max(wx.feels, 0));
      const hot = wx.hiFeels != null && wx.hiFeels >= 90;
      const stale = Date.now() - wx.at > 3 * 3600 * 1000;
      const held = walkingOnHold(s); // no walking advice while a doctor's OK is pending
      const advice = held ? '' : isWet(wx.code) ? 'Wet outside. The indoor walk counts the same.' : wx.feels <= 25 ? 'Very cold. Cover hands and ears, or walk indoors.' : heat.rule;
      return html`<div class="card td-wx ${heat.level >= 2 ? 'amber' : ''}">
        <div class="row between"><div class="eyebrow">${s.settings.place || 'Weather'}${stale ? ' · earlier today' : ''}</div><span class="xs dim">${skyText(wx.code)}</span></div>
        <div class="row g16 mt8">
          <div class="num td-temp">${tempText(wx.temp, imp)}</div>
          <div class="grow sm"><div>Feels like <b>${tempText(wx.feels, imp)}</b>${wx.hi != null ? html` · high ${tempText(wx.hi, imp)}` : ''}</div><div class="muted mt4">${advice}</div></div>
        </div>
        ${hot && heat.level < 2 && !held ? html`<p class="xs amber mt8">It will feel like ${tempText(wx.hiFeels, imp)} later. Walk before 9 am or after sunset${wx.sunset ? ` (${fmtTime(wx.sunset)})` : ''}.</p>` : ''}
        <p class="xs dim mt8">Weather data by Open-Meteo.com</p>
      </div>`;
    }

    /* ----------------------------------------------------- render */

    const review = N.review(s, k, now);
    const tip = N.tipOfDay(s, fk);
    const sick = N.breakOn(s, k);
    const backupAge = s.meta.lastBackup ? diffDays(s.meta.lastBackup, k) : null;
    const needBackup = s.sessions.length >= 4 && (backupAge == null || backupAge > 21);

    mount(
      ctx.root,
      html`${planCard()}
        ${sick && sick !== 'recharge' ? html`<div class="note mt12">${icon('bed')}<div>${sick === 'sick' ? 'Sick day: rest is the plan. Your streak is frozen.' : sick === 'travel' ? 'Travel mode: protein, a walk, water.' : 'Reset week: log, walk, two short workouts.'} <button class="linkbtn td-inline" data-act="nav" data-to="fuel">Change</button></div></div>` : ''}
        ${review && review.due ? html`<button class="card tap mt12 td-review" data-act="nav" data-to="fuel/review"><div class="row g12"><span class="ico">${icon('list')}</span><div class="grow"><div class="t b">${review.title}</div><div class="sm muted">One minute: what worked, what next.</div></div>${icon('right', 'chev')}</div></button>` : ''}
        <div class="pl-sec">${lateNight ? "Yesterday's habits" : "Today's habits"} <span>${streak.days ? `${plural(streak.days, 'day')} in a row` : ''}</span></div>
        <div class="list">${habitRows()}${weightRow()}</div>
        <div class="mt12">${fuelCard()}</div>
        <div class="pl-sec">Two-minute wins</div>
        ${quickRow()}
        <div id="td-wx" class="mt12">${weatherCard(s.settings.weather ? lastWeather(s.settings) : null)}</div>
        ${tip ? html`<div class="card mt12 td-tip"><div class="eyebrow">${icon('spark', 'ic-s')} Tip</div><p class="mt8">${tip.text}</p></div>` : ''}
        ${needBackup ? html`<button class="card tap mt12" data-act="nav" data-to="me"><div class="row g12"><span class="ico amber">${icon('download')}</span><div class="grow"><div class="t b">Back up your progress</div><div class="sm muted">${backupAge == null ? 'No backup yet.' : `Last backup ${backupAge} days ago.`} It takes ten seconds.</div></div>${icon('right', 'chev')}</div></button>` : ''}
        <p class="td-foot">${GUIDE.posture_plan.message_on_screen}</p>`,
    );
    haptics(ctx.root);

    if (s.settings.weather && s.settings.lat != null) {
      getWeather(s.settings).then((wx) => {
        const box = $('#td-wx', ctx.root);
        if (alive && wx && box) mount(box, weatherCard(wx));
      });
    }

    /* ----------------------------------------------------- sheets */

    function streakSheet() {
      openSheet({
        title: streak.days ? `${plural(streak.days, 'day')} in a row` : 'Your streak',
        body: html`<p>${streak.note || 'A day counts when you move for ten minutes and log one thing. That is all.'}</p>
          <div class="grid3 mt16">
            <div class="card center"><div class="num big">${streak.days}</div><div class="xs dim mt4">now</div></div>
            <div class="card center"><div class="num big">${streak.best}</div><div class="xs dim mt4">best</div></div>
            <div class="card center"><div class="num big">${streak.shieldsLeft}</div><div class="xs dim mt4">shields left</div></div>
          </div>
          <p class="sm muted mt16">Two shields a week cover days when life wins. Sick days and travel freeze the streak instead of breaking it.</p>`,
      });
    }

    function walkSheet() {
      const d = dayView(s, fk);
      const t = N.walkTarget(s);
      let m = d.walkMin || 0;
      openSheet({
        title: 'Log your walk',
        body: html`<p class="muted sm">Today's target: ${fmtNum(t.steps)} steps or ${t.minutes} brisk minutes. Brisk means you can talk but not sing.</p>
          <div class="pl-sec">Minutes walked</div>
          <div class="stepper"><button data-act="less" data-hap aria-label="Less">${icon('minus')}</button><span class="v" id="wk-min">${m}<small>min</small></span><button data-act="more" data-hap aria-label="More">${icon('plus')}</button></div>
          <div class="pl-sec">Steps today (optional)</div>
          <input class="input" id="wk-steps" inputmode="numeric" maxlength="6" placeholder="From the Health app" value="${d.steps || ''}" />
          <button class="btn pri block mt16" data-act="save" data-hap>Save</button>`,
        onMount(body, close) {
          const show = () => ($('#wk-min', body).firstChild.textContent = m);
          on(body, 'click', {
            less: () => {
              m = Math.max(0, m - 5);
              show();
            },
            more: () => {
              m = Math.min(300, m + 5);
              show();
            },
            save: () => {
              const steps = parseInt($('#wk-steps', body).value, 10);
              store.update((st2) => {
                const rec = dayRec(st2, fk);
                rec.walkMin = m;
                rec.walkGoal = N.walkTarget(st2);
                if (Number.isFinite(steps) && steps >= 0) rec.steps = Math.min(steps, 99999);
                else delete rec.steps;
              });
              close();
              ctx.refresh();
            },
          });
          haptics(body);
        },
      });
    }

    const off = on(ctx.root, 'click', {
      go: (t) => startCode(ctx, t.dataset.code),
      quick: () => startQuick(ctx),
      resume: () => ctx.go('play'),
      discard: async () => {
        if (!(await confirmSheet({ title: 'Discard this session?', text: 'What you logged in it so far is lost.', yes: 'Discard', no: 'Keep it', danger: true }))) return;
        store.update((st2) => {
          st2.live = null;
        });
        ctx.refresh();
      },
      gate: () => gateSheet(ctx, gate, () => ctx.refresh()),
      routine: (t) => {
        const id = t.dataset.id;
        if (id === 'breathe') return ctx.go('fuel/breathe');
        if (id === 'indoor') return gated(ctx, () => launch(buildIndoorWalk(), ctx.go));
        startRoutine(ctx, id);
      },
      habit: (t) => {
        const id = t.dataset.id;
        if (id === 'water') {
          store.update((st2) => N.addWater(st2, 1, fk));
          return ctx.refresh();
        }
        if (t.dataset.auto) return ctx.go(id === 'log' ? 'fuel/log' : 'fuel');
        store.update((st2) => N.toggleHabit(st2, id, fk));
        ctx.refresh();
      },
      water: () => {
        store.update((st2) => N.addWater(st2, 1, fk));
        ctx.refresh();
      },
      walk: walkSheet,
      weigh: () => weighSheet({ onDone: () => ctx.refresh() }),
      nav: (t) => ctx.go(t.dataset.to),
    });

    return () => {
      alive = false;
      off();
    };
  },
};
