/* Onboarding wizard (#/welcome) and the editors that reuse its steps:
   #/welcome?edit=1 (profile), ?edit=health (health questions), ?edit=gear (equipment). */
import { store, readSetupCode } from '../core/store.js';
import { html, raw, mount, on, $, clamp, round } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { dayKey, addDays, diffDays, fmtDay, DOW_LONG, fmtTime, hmToMin, minToHm } from '../core/dates.js';
import { readPickedFile } from '../core/device.js';
import { LB, IN, weightLb, oneUnit } from '../core/units.js';
import { haptics } from '../core/audio.js';
import { openSheet, toast } from '../ui/sheet.js';
import { mark } from '../ui/mark.js';
import { PROGRAM } from '../data/program.js';
import { questionsFor, allAnswered, judge, healthNotes } from '../logic/health.js';
import { ensureFuel, tdee, deficitKcal, isMaintenance, proteinGrams, kcalFloor, isCalm, currentKg } from '../logic/nutrition.js';
import { roundPos } from '../logic/weather.js';

const FLOWS = {
  '': ['hello', 'you', 'health', 'result', 'goal', 'day', 'train', 'gear', 'plan'], // health first: its answers decide what is asked next
  1: ['you', 'goal', 'day', 'train'],
  health: ['health', 'result'],
  gear: ['gear'],
};
const TITLES = { hello: 'Welcome', you: 'About you', goal: 'Your goal', day: 'Your day', train: 'Training days', gear: 'Your equipment', health: 'Health check', result: 'Health check', plan: 'Your plan' };
const DAY_LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DEFAULT_DAYS = { 3: [1, 3, 5], 4: [1, 3, 4, 6] }; // the shorter 4th session lands on the day that follows another one
const num = (v) => {
  const n = parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

export const view = {
  tab: null,
  render(ctx) {
    const mode = ctx.query.edit || '';
    const base = FLOWS[mode] || FLOWS[''];
    const s0 = store.state;
    const d = {
      profile: { ...s0.profile, equipment: { ...s0.profile.equipment }, trainDays: [...s0.profile.trainDays], focus: [...(s0.profile.focus || [])] },
      settings: { ...s0.settings },
      flags: { ...s0.program.flags },
      answers: { ...(s0.health.answers || {}) },
      local: s0.local,
      door: s0.program.flags.doorframe_ok ? 'ok' : s0.health.done || s0.onboarded ? 'no' : '', // '' = not decided yet
    };
    const fresh = !mode && !s0.onboarded;
    const calm = !fresh && isCalm(s0); // calm mode: the editors keep weight numbers off the screen
    if (fresh && !s0.meta.step && /-(US|LR|MM)$/.test(navigator.language || '')) d.profile.units = 'imperial';
    // a yes to the eating question: no weight goal and no pace are asked for
    const skipGoal = () => fresh && !!judge(d.answers, d.profile).ed;
    const flowNow = () => (skipGoal() ? base.filter((id) => id !== 'goal') : base);
    let at = fresh ? clamp(s0.meta.step || 0, 0, flowNow().length - 2) : 0;
    const imp = () => d.profile.units === 'imperial';
    const wLb = () => weightLb(d.profile);
    // what the user typed, in their unit (so numbers do not jitter through conversions)
    const typed = {};
    const fill = () => {
      const p = d.profile;
      const inches = Math.round(p.heightCm * IN);
      typed.cm = String(Math.round(p.heightCm));
      typed.ft = String(Math.floor(inches / 12));
      typed.inch = String(inches % 12);
      typed.w = String(round(wLb() ? p.weightKg * LB : p.weightKg, 1));
      typed.goal = String(round(wLb() ? p.goalKg * LB : p.goalKg, 1));
    };
    fill();
    const wUnit = () => (wLb() ? 'lb' : 'kg');
    const wText = (kg, dp = 0) => `${round(wLb() ? kg * LB : kg, dp)} ${wUnit()}`;
    const lowestGoal = () => 20 * (d.profile.heightCm / 100) ** 2;
    /** Already at or below the lowest weight the app plans for: no weight loss is planned, the goal is today's weight. */
    // the weight now: while editing, the weight field holds the starting weight
    const nowKg = () => (fresh ? d.profile.weightKg : currentKg({ ...s0, profile: d.profile }));
    const under = () => nowKg() < lowestGoal() + 0.5;

    /* ---------------------------------------------------------- steps */

    const seg = (name, opts, cur) => html`<div class="seg">${opts.map(([v, t]) => html`<button type="button" class="${String(v) === String(cur) ? 'on' : ''}" data-act="seg" data-name="${name}" data-v="${v}">${t}</button>`)}</div>`;
    const field = (label, body, hint = '') => html`<div class="field mt16"><span class="label">${label}</span>${body}${hint ? html`<p class="xs dim mt8 ob-hint">${hint}</p>` : ''}</div>`;
    const input = (f, value, attrs = '') => html`<input class="input" data-f="${f}" value="${value ?? ''}" autocomplete="off" ${raw(attrs)} />`;

    const steps = {
      hello: () => html`<div class="center mt12">${mark(76)}</div>
        <div class="h1 center mt12">BEAST</div>
        <p class="muted center mt8">Strength, food and daily habits in one plan that fits your day.</p>
        <div class="list mt20">
          <div class="item"><span class="ico">${icon('train')}</span><div class="grow"><div class="t">3 short sessions a week</div><div class="s">Animated, timed and counted for you. No gym.</div></div></div>
          <div class="item"><span class="ico amber">${icon('fuel')}</span><div class="grow"><div class="t">Food without the homework</div><div class="s">Simple targets, real meals, help with cravings.</div></div></div>
          <div class="item"><span class="ico sky">${icon('trend')}</span><div class="grow"><div class="t">Everything tracked</div><div class="s">Levels, weight trend, habits and streaks.</div></div></div>
          <div class="item"><span class="ico violet">${icon('lock')}</span><div class="grow"><div class="t">Private and free</div><div class="s">No account. Nothing you enter leaves this phone.</div></div></div>
        </div>
`,

      you: () => {
        const p = d.profile;
        return html`<p class="muted">Used to set your targets. You can change all of it later.</p>
          ${field('First name (optional)', html`<input class="input" data-f="name" value="${p.name}" autocomplete="given-name" autocapitalize="words" maxlength="24" placeholder="What should the app call you?" />`)}
          ${field('Units', seg('units', [['imperial', 'ft, oz, °F'], ['metric', 'cm, ml, °C']], p.units))}
          ${calm ? '' : field('Weight in', seg('weightUnit', [['lb', 'lb'], ['kg', 'kg']], wLb() ? 'lb' : 'kg'))}
          ${field('Sex', seg('sex', [['male', 'Male'], ['female', 'Female']], p.sex), 'Only used for the calorie maths.')}
          <div class="grid2">
            ${field('Age', input('age', p.age, 'inputmode="numeric" maxlength="2"'))}
            ${imp()
              ? field('Height', html`<div class="row g8"><input class="input" data-f="ft" value="${typed.ft}" inputmode="numeric" maxlength="1" aria-label="Feet" /><span class="muted">ft</span><input class="input" data-f="inch" value="${typed.inch}" inputmode="numeric" maxlength="2" aria-label="Inches" /><span class="muted">in</span></div>`)
              : field('Height (cm)', input('cm', typed.cm, 'inputmode="numeric" maxlength="3"'))}
          </div>
          ${calm ? '' : field(`${fresh ? 'Weight today' : 'Starting weight'} (${wUnit()})`, input('w', typed.w, 'inputmode="decimal" maxlength="6"'), fresh ? 'A rough number is fine. You can weigh in properly tomorrow morning.' : "Your weight when you started. Log today's weight on the Today screen.")}`;
      },

      goal: () => {
        const p = d.profile;
        return html`<p class="muted">${calm ? 'Calm mode keeps weight numbers off the screen. A date to work toward is optional.' : under() ? 'No weight goal is needed. A date to work toward is optional.' : 'Pick a weight to aim for. The app also follows your strength, waist and habits, which often tell the truer story.'}</p>
          ${calm ? '' : under() ? html`<div class="note">${icon('info')}<div>Your weight is already below the range this plan is made for, so it will not plan weight loss. Strength, stamina and habits are the goal. If you lost weight without trying, talk to a doctor first.</div></div>` : field(`Goal weight (${wUnit()})`, input('goal', typed.goal, 'inputmode="decimal" maxlength="6"'), `The lowest goal the app plans for at your height is ${wText(lowestGoal())}.`)}
          ${field('Is there a date you are working toward? (optional)', html`<input class="input" type="date" data-f="goalDate" value="${p.goalDate}" min="${addDays(dayKey(), 14)}" />`, 'A wedding, a trip, a birthday. The program eases off before it so you feel fresh on the day.')}
          ${p.goalDate ? html`<button class="linkbtn" data-act="nodate">Clear the date</button>` : ''}
          ${p.goalDate ? field('What is it? (optional)', html`<input class="input" data-f="goalLabel" value="${p.goalLabel}" maxlength="24" autocapitalize="sentences" placeholder="For the countdown on your Today screen" />`) : ''}
          ${calm || under() ? '' : field('Pace', seg('pace', [['gentle', 'Gentle'], ['steady', 'Steady'], ['push', 'Faster']], d.settings.pace), { gentle: 'Smallest calorie gap. Easiest to live with.', steady: 'The recommended middle. About half a percent of your weight a week.', push: 'The largest gap the app allows. Harder to keep up; hunger is real.' }[d.settings.pace])}`;
      },

      day: () => {
        const p = d.profile;
        const opt = (v, t, sub) => html`<button type="button" class="item" data-act="pick" data-name="activity" data-v="${v}"><span class="ob-radio${p.activity === v ? ' on' : ''}"></span><div class="grow"><div class="t">${t}</div><div class="s">${sub}</div></div></button>`;
        return html`<p class="muted">Your day shapes the calorie target and the evening routine.</p>
          <div class="mt16"><div class="label">Most of my day I am</div></div>
          <div class="list">
            ${opt('desk', 'Sitting', 'Desk, car or sofa most of the day')}
            ${opt('feet', 'On my feet', 'Standing or walking for hours')}
            ${opt('active', 'Doing physical work', 'Lifting, carrying, building')}
          </div>
          <div class="grid2">
            ${field('I wake up at', html`<input class="input" type="time" data-f="wake" value="${p.wake}" />`)}
            ${field('Lights out at', html`<input class="input" type="time" data-f="bed" value="${p.bed}" />`)}
          </div>
          <p class="xs dim mt8 ob-hint">${hmToMin(p.bed) >= 6 * 60 ? `The kitchen closes two hours before bed: ${fmtTime(minToHm(hmToMin(p.bed) - 120))}. It is the simplest fix for late snacking.` : ''}</p>`;
      },

      train: () => {
        const p = d.profile;
        const n = p.daysPerWeek;
        const picked = p.trainDays;
        const close = picked.some((x) => picked.includes((x + 1) % 7));
        return html`<p class="muted">Three sessions a week build everything. A fourth, shorter day is optional from week 5.</p>
          ${field('Sessions a week', seg('daysPerWeek', [[3, '3 days'], [4, '4 days']], n))}
          <div class="mt16"><div class="label">Which days?</div></div>
          <div class="ob-days">${DAY_LETTER.map((t, i) => html`<button type="button" class="${picked.includes(i) ? 'on' : ''}" data-act="dow" data-v="${i}" aria-label="${DOW_LONG[i]}" aria-pressed="${picked.includes(i)}">${t}</button>`)}</div>
          <p class="xs dim mt8 ob-hint">${picked.length !== n ? `Pick ${n} days. You have ${picked.length}.` : close && n === 3 ? 'Works, but a rest day between sessions is better when you can.' : close && n === 4 ? 'One back-to-back pair is fine. From week 5 the shorter 4th session takes the second of those days.' : picked.map((x) => DOW_LONG[x]).join(', ') + '. You can move a session any time.'}</p>
          ${field('Usual time', html`<input class="input" type="time" data-f="trainTime" value="${p.trainTime}" />`, 'For the optional calendar reminders. Each session takes 25 to 40 minutes.')}`;
      },

      gear: () => {
        const e = d.profile.equipment;
        const row = (k, name, sub, ic) => html`<label class="item"><span class="ico gray">${icon(ic)}</span><div class="grow"><div class="t">${name}</div><div class="s">${sub}</div></div><span class="switch"><input type="checkbox" data-eq="${k}" ${e[k] ? html`checked` : ''} /><i></i></span></label>`;
        return html`<p class="muted">Everything is done with things you already own. Tick what you have.</p>
          <div class="list mt16">
            ${row('chair', 'Sturdy chair', '4 legs, no wheels, not folding. A sofa edge also works.', 'desk')}
            ${row('backpack', 'Backpack or strong bag', 'Your weights from week 1: load it with books or water bottles.', 'lock')}
            ${row('towel', 'Towel', 'For a few pulls and stretches.', 'leaf')}
            ${row('step', 'Step or bottom stair', `${imp() ? '8 to 12 in' : '20 to 30 cm'} high and it cannot slide.`, 'up')}
            <label class="item"><span class="ico gray">${icon('plus')}</span><div class="grow"><div class="t">A second strong bag</div><div class="s">Tote or gym bag with sewn handles. Useful from week 17, not required.</div></div><span class="switch"><input type="checkbox" data-flag="second_bag" ${d.flags.second_bag ? html`checked` : ''} /><i></i></span></label>
          </div>
          <div class="card mt16 ${d.door === 'ok' ? 'hero' : ''}">
            <div class="row between">
              <div class="h3">Door frame for rows</div>
              <span class="tag ${d.door === 'ok' ? 'lime' : d.door === 'no' ? '' : 'amber'}">${d.door === 'ok' ? 'Passed' : d.door === 'no' ? 'Not used' : 'Check needed'}</span>
            </div>
            <p class="muted sm mt8">${d.door === 'ok' ? 'You will pull on the frame. Repeat the lean test whenever you use a different door.' : d.door === 'no' ? 'Fine. Your pulling work uses the loaded backpack instead.' : 'Pulling on a door frame is great back training, but only on a solid one. Check yours now, or skip it and row with the backpack.'}</p>
            <div class="row g8 mt12">
              <button class="btn sm ${d.door === 'ok' ? '' : 'pri'} grow" data-act="door">${d.door === 'ok' ? 'Check again' : 'Do the 1-minute check'}</button>
              <button class="btn sm grow" data-act="nodoor">${d.door === 'ok' ? 'Stop using it' : 'Use the backpack'}</button>
            </div>
          </div>
          <button class="linkbtn mt12" data-act="checks">All safety checks for your equipment</button>
          ${e.chair && e.backpack ? '' : html`<div class="note mt8">${icon('info')}<div>The plan needs something sturdy to lean on and a bag you can load. A bed edge and a strong shopping bag will do to start.</div></div>`}`;
      },

      health: () => html`<p class="muted">A few quick questions so the plan is safe for you. Your answers stay on this phone.</p>
        ${questionsFor(d.profile).map(
          (q, i, all) => html`<div class="card mt12 ob-q">
            <div class="ob-qn">${i + 1} of ${all.length}</div>
            <p>${q.ask}</p>
            <div class="seg mt12">
              <button type="button" class="${d.answers[q.id] === true ? 'on' : ''}" data-act="ans" data-id="${q.id}" data-v="1">Yes</button>
              <button type="button" class="${d.answers[q.id] === false ? 'on' : ''}" data-act="ans" data-id="${q.id}" data-v="0">No</button>
            </div>
          </div>`,
        )}`,

      result: () => {
        const flags = judge(d.answers, d.profile);
        return html`${healthNotes(flags).map(
            (n) => html`<div class="card ${n.tone === 'lime' ? 'hero' : n.tone} mt12">
              <div class="row g12"><span class="ico ${n.tone === 'lime' ? '' : n.tone}">${icon(n.icon)}</span><div class="h3">${n.title}</div></div>
              <p class="mt12">${n.text}</p>
            </div>`,
          )}
          ${flags.stop || flags.doctor ? html`<p class="sm muted mt16">You can still set up the app and use the food and habit parts. Workouts unlock when you confirm that a doctor has cleared you.</p>` : ''}
          <p class="xs dim mt16">This app gives general fitness guidance. It is not medical advice and cannot replace a doctor who knows you.</p>`;
      },

      plan: () => {
        const p = d.profile;
        const flags = judge(d.answers, d.profile);
        const today = dayKey();
        const calm = flags.ed;
        const locked = flags.medical;
        const pr = projection();
        const days = p.goalDate ? diffDays(today, p.goalDate) : null;
        const lastStart = p.goalDate ? addDays(p.goalDate, -175) : null;
        return html`<div class="h1">${p.name ? `Ready, ${p.name}.` : 'Your plan is ready.'}</div>
          <p class="muted mt8">Here is what happens next.</p>
          <div class="list mt16">
            <div class="item"><span class="ico">${icon('target')}</span><div class="grow"><div class="t">Day 1: a short fitness check</div><div class="s">About 20 to 25 minutes. A few simple tests set your starting level for every exercise. Nothing is to failure.</div></div></div>
            <div class="item"><span class="ico">${icon('train')}</span><div class="grow"><div class="t">26 weeks, 6 phases</div><div class="s">${p.daysPerWeek} sessions a week, 25 to 40 minutes. Every 4th week is lighter, with a re-test.</div></div></div>
            <div class="item"><span class="ico amber">${icon('fuel')}</span><div class="grow"><div class="t">${calm ? 'Food by the plate method' : locked ? 'Food targets after a quick check' : `About ${pr.kcal.toLocaleString('en-US')} calories, ${pr.protein} g protein`}</div><div class="s">${calm ? 'No calorie or weight numbers. Balanced plates and steady habits.' : locked ? 'Ask a clinician first. Habits and meal ideas work from day one.' : `Never under ${pr.floor.toLocaleString('en-US')} calories. No forbidden foods. One new habit at a time.`}</div></div></div>
            <div class="item"><span class="ico sky">${icon('walk')}</span><div class="grow"><div class="t">Daily movement</div><div class="s">A walking target that grows slowly, plus 2-minute desk resets for posture.</div></div></div>
          </div>
          ${calm || locked
            ? ''
            : html`<div class="card mt12">
                <div class="eyebrow">Honest expectations</div>
                <p class="mt8">${pr.text}</p>
                <p class="sm muted mt8">Bodies are not calculators. Landing a little above the number with a smaller waist and stronger lifts is a real win. The app re-checks your pace every two weeks.</p>
              </div>`}
          ${p.goalDate
            ? html`<div class="card mt12">
                <div class="eyebrow">${p.goalLabel || 'Your date'}: ${fmtDay(p.goalDate, { year: true })}</div>
                <p class="mt8">${days} days away. ${days >= 175
                  ? `The full program takes 26 weeks, so start on or before ${fmtDay(lastStart, { year: true })} to peak on the day.${days > 190 ? ' Starting now gives you spare weeks for travel or a cold.' : ''}`
                  : 'That is sooner than the 26 weeks of the full program, and that is fine: the app eases your training in the last two weeks whichever week you are in.'}</p>
              </div>`
            : ''}
          <p class="xs dim mt16">General fitness guidance, not medical advice. Stop any exercise that causes sharp pain, chest pain or dizziness.</p>`;
      },
    };

    /** What the plan's own maths expects by the goal date (or how long the goal takes). */
    function projection() {
      const p = d.profile;
      const today = dayKey();
      const plan = { sex: p.sex, age: p.age, heightCm: p.heightCm, goalKg: Math.max(p.goalKg || p.weightKg, lowestGoal()), activity: p.activity, pace: d.settings.pace || 'steady', goalDate: p.goalDate || '', programStart: today };
      const kcal = deficitKcal(plan, p.weightKg, today);
      const out = { kcal, protein: proteinGrams(plan), floor: kcalFloor(plan, p.weightKg), text: '' };
      const toGo = p.weightKg - plan.goalKg;
      if (toGo <= 0.5) {
        out.text = 'You are at your goal weight already, so the plan holds your weight steady while you build strength and muscle.';
        return out;
      }
      let kg = p.weightKg;
      let day = today;
      let weeks = 0;
      const end = p.goalDate || addDays(today, 104 * 7);
      while (day < end && kg > plan.goalKg + 0.05 && weeks < 104) {
        if (!isMaintenance(plan, day)) kg -= ((tdee(plan, kg) - deficitKcal(plan, kg, day)) * 7) / 7700;
        day = addDays(day, 7);
        weeks++;
      }
      kg = Math.max(kg, plan.goalKg);
      if (!p.goalDate) out.text = `At this pace ${wText(plan.goalKg)} takes about ${weeks} weeks, including planned weeks at maintenance.`;
      else if (kg <= plan.goalKg + 1) out.text = `If most weeks go to plan, you would be close to ${wText(plan.goalKg)} by ${fmtDay(p.goalDate, { dow: false })}. That takes steady weeks, not perfect ones.`;
      else out.text = `${wText(plan.goalKg)} by ${fmtDay(p.goalDate, { dow: false })} needs a faster pace than this app considers safe. On plan you would be near ${wText(kg)} by then, and the plan simply keeps going after.`;
      return out;
    }

    /* ------------------------------------------------------ validation */

    function check(id) {
      const p = d.profile;
      if (id === 'you') {
        if (!(p.age >= 18 && p.age <= 90)) return 'This plan is written for adults. Enter an age from 18 to 90.';
        if (!(p.heightCm >= 130 && p.heightCm <= 230)) return 'Check your height.';
        if (!calm && !(p.weightKg >= 35 && p.weightKg <= 250)) return 'Check your weight.';
      }
      if (id === 'goal') {
        if (!calm && under()) {
          p.goalKg = nowKg();
          fill();
        } else if (!calm) {
          if (!(p.goalKg >= 35 && p.goalKg <= 250)) return 'Enter a goal weight.';
          // a goal left as it was passes: it may already be reached
          if ((fresh || p.goalKg !== s0.profile.goalKg) && p.goalKg > nowKg() + 0.5) return 'This plan is built for losing fat while building muscle. Set a goal at or below your weight today.';
          if (p.goalKg < lowestGoal() - 0.5) return `The lowest goal the app plans for at your height is ${wText(lowestGoal())}.`;
        }
        if (p.goalDate && p.goalDate !== s0.profile.goalDate && diffDays(dayKey(), p.goalDate) < 14) return 'Pick a date at least two weeks away, or clear it.';
      }
      if (id === 'day') {
        if (!p.wake || !p.bed) return 'Set both times.';
      }
      if (id === 'train') {
        if (p.trainDays.length !== p.daysPerWeek) return `Pick ${p.daysPerWeek} days.`;
      }
      if (id === 'gear') {
        if (!d.door) return 'Decide about the door frame first: do the check, or use the backpack.';
      }
      if (id === 'health') {
        if (!allAnswered(d.answers, d.profile)) return 'Please answer every question.';
      }
      return '';
    }

    function commit(final = false) {
      store.update((s) => {
        const p = d.profile;
        Object.assign(s.profile, p, { equipment: { ...p.equipment }, trainDays: [...p.trainDays].sort() });
        s.profile.kitchenClose = minToHm(hmToMin(p.bed) - 120);
        Object.assign(s.settings, d.settings);
        s.program.flags.second_bag = !!d.flags.second_bag;
        s.program.flags.doorframe_ok = d.door === 'ok';
        if (!d.profile.equipment.table) s.program.flags.table_ok = false;
        if (d.local) s.local = d.local;
        if (allAnswered(d.answers, d.profile)) {
          const flags = judge(d.answers, d.profile);
          const before = JSON.stringify(s.health.answers || {});
          const changed = before !== JSON.stringify(d.answers);
          s.health = { done: true, at: s.health.at && !changed ? s.health.at : dayKey(), answers: { ...d.answers }, flags, cleared: changed ? null : s.health.cleared || null };
        }
        ensureFuel(s);
        if (fresh) {
          s.meta.step = at;
          if (final) {
            s.onboarded = true;
            s.meta.step = 0;
            if (skipGoal()) s.profile.goalKg = s.profile.weightKg; // no weight goal was asked for
          }
        }
      }, { silent: true });
    }

    /* ---------------------------------------------------------- render */

    function paint(scrollTop = true) {
      const flow = flowNow();
      const id = flow[at];
      const last = at === flow.length - 1;
      const canBack = at > 0;
      ctx.setTop({
        eyebrow: flow.length > 1 && id !== 'hello' ? `Step ${at + (flow[0] === 'hello' ? 0 : 1)} of ${flow.length - (flow[0] === 'hello' ? 1 : 0)}` : mode ? 'Edit' : '',
        title: TITLES[id],
        small: true,
        back: mode ? 'me' : null,
        onBack: canBack ? prev : null,
      });
      const cta = id === 'hello' ? 'Get started' : id === 'plan' ? "Let's go" : last ? 'Save' : id === 'result' ? 'I understand' : 'Next';
      const keep = $('.pl-scroll', ctx.root)?.scrollTop || 0;
      mount(
        ctx.root,
        html`<div class="pl-scroll ob">${steps[id]()}<div class="ob-err" id="ob-err" hidden></div></div>
          <div class="pl-foot">
            <button class="btn pri lg block" data-act="next" data-hap>${cta}</button>
            ${id === 'hello' ? html`<div class="row g8 mt8"><button class="btn sm ghost grow" data-act="code">${icon('spark')} Setup code</button><button class="btn sm ghost grow" data-act="restore">${icon('upload')} Restore backup</button></div>` : ''}
          </div>`,
      );
      $('.pl-scroll', ctx.root).scrollTop = scrollTop ? 0 : keep;
      haptics(ctx.root);
    }

    function fail(msg) {
      const box = $('#ob-err', ctx.root);
      box.textContent = msg;
      box.hidden = false;
      box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function next() {
      const flow = flowNow();
      const id = flow[at];
      const msg = check(id);
      if (msg) return fail(msg);
      if (at === flow.length - 1) {
        commit(true);
        if (mode) {
          toast('Saved');
          return ctx.back('me');
        }
        return ctx.go('', { replace: true });
      }
      at++;
      commit();
      paint();
    }

    function prev() {
      if (at === 0) return;
      at--;
      if (flowNow()[at] === 'result') at--; // answers are edited on the question step
      paint();
    }

    function doorCheck() {
      const list = PROGRAM.checks.door_frame;
      const sheet = openSheet({
        title: 'Door frame check',
        body: html`<p class="muted sm">Every line must be true. If one is not, do not use the frame.</p>
          <div class="list mt12">${list.map((t, i) => html`<label class="item ob-check"><input type="checkbox" data-i="${i}" /><span class="ob-box">${icon('check')}</span><div class="grow sm">${oneUnit(t, d.profile)}</div></label>`)}</div>
          <button class="btn pri block mt16" data-act="pass" disabled>All six are true</button>
          <button class="btn ghost block mt8" data-act="fail">Something failed: use the backpack</button>`,
        onMount(body, close) {
          const btn = $('[data-act="pass"]', body);
          body.addEventListener('change', () => {
            btn.disabled = [...body.querySelectorAll('input[type=checkbox]')].some((x) => !x.checked);
          });
          on(body, 'click', {
            pass: () => {
              d.door = 'ok';
              d.profile.equipment.doorframe = true;
              close();
              paint(false);
            },
            fail: () => {
              d.door = 'no';
              d.profile.equipment.doorframe = false;
              close();
              paint(false);
            },
          });
        },
      });
      return sheet;
    }

    function allChecks() {
      const c = PROGRAM.checks;
      const sec = (title, lines) => html`<div class="pl-sec">${title}</div><ul class="bul sm">${[].concat(lines).map((x) => html`<li>${oneUnit(x, d.profile)}</li>`)}</ul>`;
      openSheet({
        title: 'Safety checks',
        body: html`${sec('Chair or sofa', c.chair)}${sec('Backpack', c.backpack)}${sec('Step', c.step)}${sec('Counter or desk', c.counter_or_desk)}${sec('Floor', c.floor)}${sec('Door frame', c.door_frame)}
          <div class="note mt16">${icon('info')}<div>The table check comes in week 8, when table rows can start.</div></div>`,
      });
    }

    function codeSheet() {
      openSheet({
        title: 'Setup code',
        body: html`<p class="muted sm">Paste the code you were given. It fills in the next steps for you; you can still change anything.</p>
          <textarea class="input mt12" id="ob-code" rows="5" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="BEAST1..."></textarea>
          <button class="btn block mt12" data-act="paste">${icon('download')} Paste from clipboard</button>
          <button class="btn pri block mt8" data-act="use">Use this code</button>`,
        onMount(body, close) {
          const box = $('#ob-code', body);
          on(body, 'click', {
            paste: async () => {
              try {
                box.value = await navigator.clipboard.readText();
              } catch {
                toast('Tap inside the box and choose Paste.');
              }
            },
            use: () => {
              const data = readSetupCode(box.value);
              if (!data) return toast('That code does not look right. Copy all of it.');
              applyCode(data);
              close();
              toast('Loaded. Check each step.');
              at = 1;
              commit();
              paint();
            },
          });
        },
      });
    }

    function applyCode(data) {
      const pick = (src, keys) => Object.fromEntries(Object.entries(src || {}).filter(([k]) => keys.includes(k)));
      Object.assign(d.profile, pick(data.profile, ['name', 'sex', 'age', 'heightCm', 'weightKg', 'goalKg', 'goalDate', 'goalLabel', 'units', 'weightUnit', 'activity', 'daysPerWeek', 'trainDays', 'trainTime', 'wake', 'bed']));
      Object.assign(d.settings, pick(data.settings, ['weather', 'place', 'lat', 'lon', 'pace', 'loud']));
      for (const k of ['lat', 'lon']) d.settings[k] = roundPos(d.settings[k]);
      if (data.local && typeof data.local === 'object') d.local = data.local;
      if (!Array.isArray(d.profile.trainDays)) d.profile.trainDays = [...DEFAULT_DAYS[3]];
      fill();
    }

    async function restore() {
      const picker = $('#import-file');
      picker.onchange = async () => {
        picker.onchange = null;
        try {
          const text = await readPickedFile(picker);
          if (!text) return;
          store.importText(text);
          toast('Backup restored');
          ctx.go('', { replace: true });
        } catch {
          toast('That file is not a BEAST backup.');
        }
      };
      picker.click();
    }

    const off = on(ctx.root, 'click', {
      next,
      prev,
      code: codeSheet,
      restore,
      door: doorCheck,
      nodoor: () => {
        d.door = 'no';
        d.profile.equipment.doorframe = false;
        paint(false);
      },
      checks: allChecks,
      nodate: () => {
        d.profile.goalDate = '';
        d.profile.goalLabel = '';
        paint(false);
      },
      seg: (t) => {
        const { name, v } = t.dataset;
        if (name === 'units') {
          d.profile.units = v;
          d.profile.weightUnit = ''; // weights follow the main choice until picked separately
          fill();
        } else if (name === 'weightUnit') {
          d.profile.weightUnit = v;
          fill();
        } else if (name === 'sex') d.profile.sex = v;
        else if (name === 'pace') d.settings.pace = v;
        else if (name === 'daysPerWeek') {
          d.profile.daysPerWeek = +v;
          if (d.profile.trainDays.length !== +v) d.profile.trainDays = [...DEFAULT_DAYS[+v]];
        }
        paint(false);
      },
      pick: (t) => {
        d.profile[t.dataset.name] = t.dataset.v;
        paint(false);
      },
      dow: (t) => {
        const i = +t.dataset.v;
        const days = d.profile.trainDays;
        if (days.includes(i)) d.profile.trainDays = days.filter((x) => x !== i);
        else {
          if (days.length >= d.profile.daysPerWeek) days.shift(); // the day picked longest ago makes room
          days.push(i);
        }
        paint(false);
      },
      ans: (t) => {
        d.answers[t.dataset.id] = t.dataset.v === '1';
        for (const b of t.parentElement.children) b.classList.toggle('on', b === t);
        const box = $('#ob-err', ctx.root);
        if (box) box.hidden = true;
      },
    });

    const onInput = (e) => {
      const t = e.target;
      const p = d.profile;
      if (t.dataset.eq) {
        p.equipment[t.dataset.eq] = t.checked;
        if (e.type === 'change') paint(false);
        return;
      }
      if (t.dataset.flag) {
        d.flags[t.dataset.flag] = t.checked;
        return;
      }
      const f = t.dataset.f;
      if (!f) return;
      const v = t.value;
      if (f === 'name') p.name = v.trim();
      else if (f === 'age') p.age = Math.round(num(v) ?? 0);
      else if (f === 'cm') {
        typed.cm = v;
        p.heightCm = num(v) ?? 0;
      } else if (f === 'ft' || f === 'inch') {
        typed[f] = v;
        p.heightCm = round(((num(typed.ft) ?? 0) * 12 + (num(typed.inch) ?? 0)) / IN, 1);
      } else if (f === 'w') {
        typed.w = v;
        p.weightKg = round((num(v) ?? 0) / (wLb() ? LB : 1), 2);
      } else if (f === 'goal') {
        typed.goal = v;
        p.goalKg = round((num(v) ?? 0) / (wLb() ? LB : 1), 2);
      } else if (f === 'goalLabel') p.goalLabel = v.trim();
      else if (f === 'goalDate' || f === 'wake' || f === 'bed' || f === 'trainTime') {
        p[f] = v;
        if (e.type === 'change' && (f === 'goalDate' || f === 'bed')) paint(false);
      }
    };
    ctx.root.addEventListener('input', onInput);
    ctx.root.addEventListener('change', onInput);

    ctx.root.classList.add('fill');
    paint();

    return () => {
      off();
      ctx.root.removeEventListener('input', onInput);
      ctx.root.removeEventListener('change', onInput);
    };
  },
};
