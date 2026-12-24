/* Progress: what has changed since day 1, and what comes next.
   All numbers come from logic/progress.js. #/progress/<weight|levels|tests|tape|history|badges> opens at that section,
   #/progress?measure=1 opens the tape measure sheet and goes back to the screen before it after saving. */
import { store } from '../core/store.js';
import { html, mount, on, $, clamp, dur, plural, round } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { dayKey, addDays, diffDays, fmtDay, relDay, weekday, MONTHS, MONTHS_LONG, DOW_LONG } from '../core/dates.js';
import { imperial, weightLb, kgShow, kgUnit, cmShow, cmUnit, cmRead, loadText, oneUnit } from '../core/units.js';
import { haptics } from '../core/audio.js';
import { reducedMotion } from '../core/device.js';
import { openSheet, confirmSheet, toast, ring } from '../ui/sheet.js';
import { weighSheet } from '../ui/weigh.js';
import { figureSVG } from '../rig/rig.js';
import { exAnim, exName } from '../logic/exinfo.js';
import { testName } from '../logic/steps.js';
import { isCalm } from '../logic/nutrition.js';
import { codeName, weekDef } from '../logic/program.js';
import { PROGRAM, GUIDE } from '../data/program.js';
import { REVIEW } from '../data/nutrition.js';
import * as G from '../logic/progress.js';

/* what the user last picked on this page (kept while the app is open) */
const ui = { area: null, span: 0, month: null };

/* ------------------------------------------------------------ formatting */

const MINUS = '\u2212';
const signed = (v, dp = 1) => {
  const n = round(v, dp);
  return n === 0 ? '0' : (n > 0 ? '+' : MINUS) + Math.abs(n);
};
const one = (v) => (Math.round(v * 10) / 10).toFixed(1); // big weight figures always show one decimal
const day = (k) => {
  const old = k.slice(0, 4) !== dayKey().slice(0, 4);
  return fmtDay(k, { dow: false, year: old });
};
const list = (sets) => sets.join(' / ');
const solid = (t) => t.replace(/-/g, '\u2011'); // hyphens that never break a line
const UNIT = { reps: 'reps', sec: 's', intervals: 'intervals' };
const amount = (range, unit, perSide) => `${range[0]}-${range[1]}${unit === 'sec' ? ' s' : ' ' + UNIT[unit]}${perSide ? ' each side' : ''}`;
const hours = (sec) => {
  const m = Math.round(sec / 60);
  return m < 60 ? [m, 'min'] : [m < 600 ? round(m / 60, 1) : Math.round(m / 60), 'h'];
};
const EFFORT = { easy: 'easy', solid: 'solid', hard: 'hard' };

/** The program texts name both units ("45 cm / 18 in", "16 kg / 35 lb"): keep the one that is set. */
export { oneUnit };

const thumbs = new Map();
const thumb = (ex) => {
  if (!thumbs.has(ex)) {
    const def = exAnim(ex);
    thumbs.set(ex, def ? figureSVG(def, { frame: 1, hl: false, aspect: 1 }) : '');
  }
  return thumbs.get(ex);
};
/** A still figure of an exercise: fig(id) in the markup, then drawFigs(root) after mounting. The guide uses them too. */
export const fig = (ex) => html`<span class="thumb" data-fig="${ex}"></span>`;
export const drawFigs = (root) => {
  for (const n of root.querySelectorAll('[data-fig]')) if (!n.firstChild) n.innerHTML = thumb(n.dataset.fig);
};

const badge = (s) => {
  const m = G.markOf(s);
  return html`<span class="pg-code ${m}">${m === 'test' ? icon('target') : m === 'quick' ? '10' : m === 'easy' ? icon('stretch') : s.code}</span>`;
};
const minutes = (s) => (s.sec ? dur(s.sec) : '');

/* ================================================================== view */

export const view = {
  tab: 'progress',
  render(ctx) {
    const { root } = ctx;
    const s = store.state;
    const today = dayKey();
    const calm = isCalm(s);
    const sum = G.summary(s, today);
    const lv = sum.started ? G.levels(s) : [];
    const near = sum.started ? G.closest(s, lv) : null;
    const rest = sum.started ? G.levelsRest(s, today) : null;
    const w = calm ? null : G.weightStats(s, today);
    const days = G.byDay(s);

    const all = G.milestones(s, today);
    const fresh = G.newBadges(all, s);
    if (Object.keys(fresh).length) store.update((st) => Object.assign(st.badges, fresh), { silent: true });

    ctx.setTop({
      title: 'Progress',
      actions: html`<button class="iconbtn clear" data-act="guide" aria-label="How to read your progress">${icon('book')}</button>`,
      handlers: { guide: () => ctx.go('guide/progress') },
    });

    mount(
      root,
      html`<div class="${root.classList.contains('view-in') && !reducedMotion() ? 'pg-anim' : ''}">
        ${sum.started ? html`${hero()}${tiles()}` : empty()}
        ${w ? weightSection() : ''}
        ${sum.started ? levelSection() : ''}
        ${s.tests.length ? testSection() : ''}
        ${calm ? '' : tapeSection()}
        ${s.sessions.length ? historySection() : ''}
        ${sum.started ? badgeSection() : ''}
        ${sum.started ? html`<p class="pg-foot">Slow is normal. Look at months, not days.</p>` : ''}
      </div>`,
    );

    /* ----------------------------------------------------------- top */

    function empty() {
      return html`<div class="card hero">
          <div class="eyebrow">Starting point</div>
          <div class="pg-title">Day 1 fills this page</div>
          <p class="muted mt8">The first session is a short check: a few easy tests that set your level for every exercise. After that, this page shows what changes.</p>
          <button class="btn pri block mt16" data-act="nav" data-to="train" data-hap>Go to Train</button>
        </div>`;
    }

    function track() {
      const now = sum.week;
      return html`<div class="pg-track" role="img" aria-label="Week ${Math.min(now, sum.of)} of ${sum.of}">
        ${PROGRAM.phases.map((p) => {
          const n = p.weeks[1] - p.weeks[0] + 1;
          return html`<span style="flex:${n}">${Array.from({ length: n }, (_, i) => {
            const k = p.weeks[0] + i;
            return html`<i class="${k < now ? 'done' : k === now ? 'now' : ''}${weekDef(k).order.includes('TEST') ? ' test' : ''}"></i>`;
          })}</span>`;
        })}
      </div>`;
    }

    function hero() {
      const st = sum.status;
      const [n, u] = hours(sum.sec);
      const done = st.plan.filter((x) => x.done).length;
      const tag = st.reentry ? 'Easing back in' : st.light ? 'Light week' : st.attempt > 1 ? 'Same week again' : '';
      const next = st.next ? html`${done} of ${st.plan.length} sessions this week. Next: <b>${codeName(s, st.next)}</b>` : `All ${st.plan.length} sessions of this week are done. The next week starts ${DOW_LONG[weekday(addDays(st.start, 7))]}.`;
      return html`<div class="card hero">
        <div class="row between"><div class="eyebrow">${sum.looping ? `Week ${sum.week} · on repeat` : `Week ${sum.week} of ${sum.of}`}</div>${tag ? html`<span class="tag ${st.light ? 'sky' : ''}">${tag}</span>` : ''}</div>
        <div class="pg-title">${sum.phase.name} phase</div>
        ${track()}
        <div class="pg-trackkey"><span>${sum.looping ? 'repeating weeks 13-20' : `weeks ${sum.phase.weeks[0]}-${sum.phase.weeks[1]}`}</span><span><i></i>test week</span></div>
        <div class="pg-kpis">
          <div><b>${sum.sessions}</b><span>${sum.sessions === 1 ? 'session' : 'sessions'}</span></div>
          <div><b>${n}<small>${u}</small></b><span>of training</span></div>
          <div><b>${sum.run}</b><span>${sum.run === 1 ? 'week' : 'weeks'} in a row${sum.best > sum.run ? html`<br />best ${sum.best}` : ''}</span></div>
        </div>
        <div class="pg-next">${icon('calendar')}<span>${next}</span></div>
      </div>`;
    }

    function tiles() {
      const tile = (to, ic, label, value, sub) => html`<button class="pg-tile" data-act="jump" data-to="${to}"><span class="l">${icon(ic)}${label}</span><span class="n">${value}</span><span class="x">${sub}</span></button>`;
      const up = G.levelsGained(lv);
      const t = G.headlineTest(s);
      // the first sessions only settle the starting levels: a step down there is not a loss
      const strong = up <= 0 && sum.sessions < 7 ? tile('levels', 'up', 'Stronger', 'Soon', 'levels settle first') : tile('levels', 'up', 'Stronger', signed(up, 0), up === 1 ? 'level up' : up > 0 ? 'levels up' : sum.log.slice(-4).some((x) => x.gap > 13) ? 'after your break' : 'levels so far');
      const secs = t && G.testKind(t.id) === 'sec' ? html`<small>s</small>` : '';
      const fit = t
        ? tile('tests', 'heart', 'Fitter', t.n > 1 ? html`${t.first}${icon('right')}${t.last}${secs}` : html`${t.last}${secs}`, testName(t.id).toLowerCase())
        : tile('tests', 'heart', 'Fitter', '–', 'after your first test');
      const weeks = sum.log.filter((x) => x.passed || !x.current);
      const third = calm
        ? tile('history', 'flame', 'Steady', html`${sum.total}<small>of ${weeks.length || 1}</small>`, 'weeks passed')
        : tile(
            'weight',
            'scale',
            w.way === 'lose' ? 'Lighter' : 'Weight',
            w.change != null ? html`${signed(kgShow(w.change))}<small>${kgUnit()}</small>` : w.n ? html`${one(kgShow(w.value))}<small>${kgUnit()}</small>` : '–',
            w.change != null ? `since ${day(w.first.d)}` : w.n ? 'first weigh-in' : 'no weigh-in yet',
          );
      return html`<div class="pg-tiles">${strong}${fit}${third}</div>`;
    }

    function head(title, sub, act, label) {
      return html`<div class="pg-h"><div><div class="h2">${title}</div>${sub ? html`<div class="s">${sub}</div>` : ''}</div>${act ? html`<button class="pg-link" data-act="${act}">${label}</button>` : ''}</div>`;
    }

    /* -------------------------------------------------------- weight */

    function weightSection() {
      return html`<section class="pg-sec" id="pg-weight">
        ${head('Weight', '', w.n ? 'weighins' : '', 'All weigh-ins')}
        <div class="card" id="pg-w">${w.n ? '' : html`<div class="h3">No weigh-in yet</div><p class="muted sm mt4">Three mornings a week are enough. The 7-day average shows the trend that single days hide.</p><button class="btn block mt16" data-act="weigh" data-hap>${icon('scale')} Weigh in</button>`}</div>
      </section>`;
    }

    /** Text under the weight numbers: { tone, text }[] */
    function weightNotes() {
      const lim = `1% of your weight (about ${kgShow(w.limit, 1)} ${kgUnit()})`;
      const k = (w.value || 80) / 80; // the pace words scale with body size
      const out = [];
      const say = (text, tone = '', ic = 'info') => out.push({ text, tone, ic });
      if (!w.isAvg) say(w.n < 3 ? 'Weigh in 3 times in 7 days to see your average and your pace.' : 'Too few weigh-ins in the last 7 days for an average. Three a week are enough.');
      else if (w.fast) say(w.why === 'pace' ? `Down more than ${lim} a week for 2 weeks. Eat a little more, and do not add cardio.` : `Your weight is falling and ${w.downs} exercises stepped back within 2 weeks. Eat a little more, and do not add cardio.`, 'amber');
      else if (w.perWeek == null) say('One more week of weigh-ins shows your pace.');
      else if (w.way === 'lose') {
        if (w.toGo <= 0) say('Goal reached. From here the job is to hold it.');
        else if (w.perWeek < -w.limit) say(`Fast this week. Once is fine, much of it is water. If it stays above ${lim} next week, eat a little more.`);
        else if (w.perWeek <= -0.2 * k) say(`Good pace. Losing more than ${lim} a week would cost muscle.`);
        else if (w.perWeek <= -0.08 * k) say('Slow, but moving. Good sessions and enough protein matter more than speed.');
        else if (w.perWeek < 0.15 * k) say('Flat right now. Give it 2 to 3 weeks before you change anything.');
        else say('Up a little. Salt, carbs and sore muscles hold water. Watch the average, not the day.');
      } else if (w.way === 'gain') {
        if (w.toGo >= 0) say('Goal reached. From here the job is to hold it.');
        else say(w.perWeek >= 0.05 ? 'Going up slowly. That is the way to add muscle.' : 'Not going up yet. A little more food on training days helps.');
      } else say(Math.abs(w.perWeek) < 0.25 ? 'Steady. That is the goal.' : 'Moving a little. Watch the average over a few weeks.');
      const typ = w.way === 'lose' && w.first.kg - w.goal >= 3 ? G.typicalBody(s, today) : null;
      const typKg = (kg) => (weightLb() ? Math.round(kgShow(-kg)) : round(-kg, 1));
      if (typ) say(`Good progress by week ${typ.week}: ${typ.kg[0] === typ.kg[1] ? `about ${typKg(typ.kg[0])}` : `${typKg(typ.kg[0])} to ${typKg(typ.kg[1])}`} ${kgUnit()} down.`, '', 'target');
      return out;
    }

    function drawWeight() {
      const box = $('#pg-w', root);
      if (!box || !w.n) return;
      const age = diffDays(w.first.d, today);
      const spans = [
        [28, '4 weeks'],
        [84, '12 weeks'],
        [0, 'All'],
      ].filter(([n]) => !n || age > n);
      if (!spans.some(([n]) => n === ui.span)) ui.span = 0;
      const stat = (v, unit, label) => html`<div><b>${v}${unit ? html`<small>${unit}</small>` : ''}</b><span>${label}</span></div>`;
      const u = kgUnit();
      const reached = w.goal && w.way !== 'hold' && (w.way === 'lose' ? w.toGo <= 0 : w.toGo >= 0);
      mount(
        box,
        html`<div class="row between top">
            <div class="pg-read" id="pg-read"></div>
            <button class="btn sm pg-weigh${w.last.d === today ? '' : ' pri'}" data-act="weigh" data-hap>${w.last.d === today ? html`${icon('edit')} Today` : html`${icon('plus')} Weigh in`}</button>
          </div>
          ${spans.length > 1 ? html`<div class="seg pg-seg">${spans.map(([n, t]) => html`<button class="${n === ui.span ? 'on' : ''}" data-act="span" data-n="${n}" aria-pressed="${n === ui.span}" data-hap>${t}</button>`)}</div>` : ''}
          ${w.n > 1 ? html`<div class="pg-chart" id="pg-chart"></div>
          <div class="pg-key"><span><i class="round gray" style="width:7px;height:7px"></i>weigh-in</span>${w.n > 2 ? html`<span><i class="line"></i>7-day average</span>` : ''}${w.goal ? html`<span><i class="dash"></i>goal</span>` : ''}</div>
          <div class="pg-stats">
                ${stat(signed(kgShow(w.change)), u, `since ${day(w.first.d)}`)}
                ${w.perWeek == null ? '' : stat(signed(kgShow(w.perWeek)), u, 'a week')}
                ${w.goal ? (reached ? stat('Done', '', `goal ${one(kgShow(w.goal))} ${u}`) : stat(Math.abs(round(kgShow(w.toGo), 1)), u, w.way === 'hold' ? 'from your goal' : 'to your goal')) : ''}
              </div>` : ''}
          ${weightNotes().map((n) => html`<p class="pg-note ${n.tone}">${icon(n.ic || 'info')}<span>${n.text}</span></p>`)}`,
      );
      drawChart();
      haptics(box);
    }

    function readout(p) {
      const el = $('#pg-read', root);
      if (!el) return;
      const big = (kg) => html`<div class="v">${one(kgShow(kg, 2))}<small>${kgUnit()}</small></div>`;
      if (p) mount(el, html`<div class="eyebrow">${fmtDay(p.d)}</div>${big(p.kg)}<div class="s">average ${one(kgShow(p.avg, 2))} ${kgUnit()}</div>`);
      else
        mount(
          el,
          html`<div class="eyebrow">${w.isAvg ? '7-day average' : 'Last weigh-in'}</div>${big(w.value)}
            <div class="s">${w.isAvg ? `last weigh-in ${one(kgShow(w.last.kg, 2))}, ${w.last.d === today ? 'today' : relDay(w.last.d).toLowerCase() === 'yesterday' ? 'yesterday' : day(w.last.d)}` : w.last.d === today ? 'today' : day(w.last.d)}</div>`,
        );
    }

    let offScrub = null;
    function drawChart() {
      const box = $('#pg-chart', root);
      if (offScrub) offScrub();
      if (!box) return readout();
      const from = ui.span ? addDays(today, -ui.span) : '0000';
      const pts = w.points.filter((p) => p.d >= from);
      readout();
      if (!pts.length) {
        mount(box, html`<p class="muted sm center" style="padding:44px 0">No weigh-ins in this time.</p>`);
        return;
      }
      const c = chart(pts, { width: box.clientWidth, today, goal: w.goal, line: w.n > 2 });
      mount(box, c.svg);
      offScrub = scrub(box, c.xs, {
        pick(i) {
          const g = $('.pg-pick', box);
          g.removeAttribute('hidden');
          g.setAttribute('transform', `translate(${c.xs[i]} 0)`);
          g.querySelector('circle').setAttribute('cy', c.ys[i]);
          readout(pts[i]);
        },
        clear() {
          const g = $('.pg-pick', box);
          if (g) g.setAttribute('hidden', '');
          readout();
        },
      });
    }

    /* -------------------------------------------------------- levels */

    function levelSection() {
      const up = G.levelsGained(lv);
      return html`<section class="pg-sec" id="pg-levels">
        ${head('Strength levels', up > 0 ? `${plural(up, 'level')} up since day 1` : 'Each exercise climbs in small steps')}
        <div id="pg-lv"></div>
      </section>`;
    }

    const areaOf = (id) => G.AREAS.find((a) => a.ladders.includes(id)).id;

    function nearLine() {
      const n = near.needs;
      const goal = near.last.map((_, i) => (i ? n.rest : n.first));
      const unit = near.unit === 'sec' ? 's' : 'reps';
      const what = near.missing ? `Get ${list(goal)} ${unit}.${rest ? '' : ` Last time: ${list(near.last)}.`}` : n.streak ? `Do ${list(near.last)} ${unit} once more.` : 'You have the numbers. Now do them with a little left in the tank.';
      const title = { light: 'Levels rest this week', back: 'Levels rest while you ease in', event: 'Levels rest until your event' }[rest] || 'Closest to a level-up';
      const lead = { light: 'First in line next week: ', back: 'First in line after that: ', event: 'First in line after it: ' }[rest] || '';
      return html`<button class="pg-close" data-act="ladder" data-id="${near.id}">
        <span class="ico${rest ? ' sky' : ''}">${icon(rest ? 'leaf' : 'target')}</span>
        <div class="grow"><div class="b">${title}</div><div class="s">${lead}${near.title}${near.load ? `, ${loadText(near.load)}` : ''}. ${what}</div></div>
        ${icon('right', 'chev')}
      </button>`;
    }

    const stepBar = (x) => html`<div class="pg-steps" role="img" aria-label="Level ${x.step} of ${x.steps}">${Array.from({ length: x.steps }, (_, i) => html`<i class="${i < Math.min(x.from, x.step) ? 'base' : i < x.step ? 'up' : ''}"></i>`)}<em>${x.step} of ${x.steps}</em></div>`;

    function ladderRow(x) {
      if (x.blocked)
        return html`<div class="item pg-lv later">${fig(x.ex)}<div class="grow"><div class="t">Body rows</div><div class="s">Need a door frame or table that passed its check. Backpack rows fill in.</div></div></div>`;
      if (!x.active)
        return html`<button class="item pg-lv later" data-act="ladder" data-id="${x.id}">${fig(x.ex)}<div class="grow"><div class="t">${x.title}</div><div class="s">Starts in week ${x.opens}</div></div>${icon('right', 'chev')}</button>`;
      const sub = x.work ? `${x.range[1]} x ${x.work.on} s on, ${x.work.easy} s easy` : amount(x.range, x.unit, x.perSide);
      return html`<button class="item pg-lv" data-act="ladder" data-id="${x.id}">
        ${fig(x.ex)}
        <div class="grow">
          <div class="t">${x.title}${x.load ? html` <span class="tag lime">${loadText(x.load)}</span>` : ''}${x.stuck ? html` <span class="tag amber">Stuck</span>` : ''}</div>
          <div class="s">${sub}${x.last && x.last.length ? ` · last ${list(x.last)}` : ''}</div>
          ${stepBar(x)}
        </div>
        ${icon('right', 'chev')}
      </button>`;
    }

    function drawLevels() {
      const box = $('#pg-lv', root);
      if (!box) return;
      const area = G.AREAS.find((a) => a.id === (ui.area || (near && areaOf(near.id)) || 'push'));
      const rows = area.ladders.map((id) => lv.find((x) => x.id === id)).sort((a, b) => b.active - a.active);
      const gain = (a) => G.levelsGained(lv.filter((x) => a.ladders.includes(x.id)));
      const stuck = rows.filter((x) => x.stuck);
      mount(
        box,
        html`${near && near.missing <= 8 ? nearLine() : ''}
          <div class="pg-areas">${G.AREAS.map((a) => {
            const g = gain(a);
            const open = lv.some((x) => a.ladders.includes(x.id) && x.active);
            const warn = lv.some((x) => a.ladders.includes(x.id) && x.stuck);
            return html`<button class="${a === area ? 'on' : ''}${warn ? ' warn' : ''}" data-act="area" data-id="${a.id}" aria-pressed="${a === area}" data-hap>${a.name}<span>${open ? signed(g, 0) : 'later'}</span></button>`;
          })}</div>
          <div class="list mt12">${rows.map(ladderRow)}</div>
          ${stuck.length ? html`<p class="pg-note amber">${icon('info')}<span>${stuck.map((x) => x.title).join(' and ')}: no gain in 6 sessions. ${GUIDE.stall_tip.show}</span></p>` : ''}
          <div class="pg-key"><span><i class="dim"></i>level on day 1</span><span><i></i>gained since</span><span><i class="off"></i>still to come</span></div>`,
      );
      drawFigs(box);
      haptics(box);
    }

    /* --------------------------------------------------------- tests */

    function nextTestText() {
      const n = G.nextTest(s, today);
      if (!n) return '';
      if (n.now) return n.late ? 'A test is due. It leads this week.' : 'Next test: this week';
      return n.away === 1 ? 'Next test: next week' : `Next test: week ${n.week}, in ${n.away} weeks`;
    }

    function testSection() {
      const cp = G.checkpoint(s);
      const rows = G.testRows(s, G.STRENGTH_TESTS);
      const mob = G.testRows(s, G.MOBILITY_TESTS);
      const single = s.tests.length === 1;
      const pct = (v, max) => `${round((clamp(v, 0, max) / max) * 100, 1)}%`;
      const row = (r) => {
        const sec = G.testKind(r.id) === 'sec' ? ' s' : '';
        const lo = Math.min(r.first, r.last);
        const z = r.typical && (r.typical.cap ? [r.max * 0.94, r.max] : [r.typical.lo, r.typical.hi]);
        return html`<div class="pg-test">
          <div class="top"><span class="t">${testName(r.id)}</span>
            <span class="v">${r.n > 1 ? html`${r.first}${icon('right')}<b>${r.last}</b>${sec}` : html`<b>${r.last}</b>${sec}`}</span>
            ${r.n > 1 ? html`<span class="pg-delta ${r.change > 0 ? 'up' : ''}">${r.last >= r.max ? 'Max' : signed(r.change, 0)}</span>` : ''}</div>
          <div class="pg-bul${z ? ' band' : ''}" role="img" aria-label="${testName(r.id)}: day 1 ${r.first}, now ${r.last}, test limit ${r.max}">
            <i class="a" style="width:${pct(lo, r.max)}"></i>
            ${r.change > 0 ? html`<i class="b" style="left:${pct(r.first, r.max)};width:${pct(r.change, r.max)}"></i>` : r.change < 0 ? html`<i class="lost" style="left:${pct(r.last, r.max)};width:${pct(-r.change, r.max)}"></i>` : ''}
            ${z ? html`<i class="z" style="left:${pct(z[0], r.max)};width:${pct(z[1] - z[0], r.max)}"></i>` : ''}
          </div>
        </div>`;
      };
      const cell = (r) => {
        const score = G.testKind(r.id) === 'score';
        const n = score ? r.max : 6;
        const on = (v) => (score ? v : Math.round((v / r.max) * n));
        const lo = Math.min(on(r.first), on(r.last));
        return html`<div><div class="l">${testName(r.id).replace(' hold', '')}</div>
          <b>${r.last}<small>${score ? `of ${r.max}` : `of ${r.max} s`}</small></b>
          <div class="pg-pips">${Array.from({ length: n }, (_, i) => html`<i class="${i < lo ? 'base' : i < on(r.last) ? 'up' : ''}"></i>`)}</div>
          <span class="x">${r.n > 1 ? (r.change ? `${signed(r.change, 0)} since day 1` : 'same as day 1') : 'day 1'}</span></div>`;
      };
      return html`<section class="pg-sec" id="pg-tests">
        ${head('Fitness tests', nextTestText(), 'tests', 'All results')}
        <div class="card">
          ${rows.map(row)}
          <div class="pg-key"><span><i class="dim"></i>day 1</span>${single ? '' : html`<span><i></i>gained since</span>`}<span><i class="under"></i>good progress by week ${cp.week}</span></div>
          ${mob.length ? html`<div class="pg-mob">${mob.map(cell)}</div>` : ''}
        </div>
      </section>`;
    }

    /* -------------------------------------------------- measurements */

    function tapeSection() {
      const rows = G.tapeRows(s);
      const waist = rows.find((r) => r.id === 'waist');
      const typ = waist && waist.change != null && w.way === 'lose' && w.first && w.first.kg - w.goal >= 3 ? G.typicalBody(s, today) : null;
      const cm = (v) => round(cmShow(v), 1);
      const moved = rows.filter((r) => r.change != null);
      const same = moved.length && moved.every((r) => r.since === moved[0].since) ? moved[0].since : null;
      const latest = rows.length ? day(rows.reduce((a, r) => (r.d > a ? r.d : a), '')) : '';
      return html`<section class="pg-sec" id="pg-tape">
        ${head('Measurements', same ? `${latest}, compared with ${day(same)}` : latest && `last taken ${latest}`, rows.length ? 'tape' : '', 'Add')}
        ${rows.length
          ? html`<button class="card tap" data-act="tapes" aria-label="All measurements">
              <div class="pg-stats" style="margin:0;padding:0;border:0;grid-auto-flow:row;grid-template-columns:repeat(${Math.min(3, rows.length)},1fr);row-gap:16px">
                ${rows.map((r) => html`<div><span style="margin:0 0 5px">${r.name}</span><b>${cm(r.last)}<small>${cmUnit()}</small></b><span>${r.change == null ? 'first entry' : r.change === 0 ? 'no change' : `${signed(cmShow(r.change))}${same ? '' : ` since ${day(r.since)}`}`}</span></div>`)}
              </div>
              ${typ ? html`<p class="pg-note">${icon('ruler')}<span>Waist, good progress by week ${typ.week}: ${cm(-typ.cm[0])} to ${cm(-typ.cm[1])} ${cmUnit()} smaller.</span></p>` : ''}
            </button>`
          : html`<div class="card row"><span class="ico sky">${icon('ruler')}</span><div class="grow"><div class="b">Tape beats scale</div><div class="sm muted">The waist often shrinks while the scale stands still. Once every 2 to 4 weeks is enough.</div></div><button class="btn sm" data-act="tape" data-hap style="height:44px">Add</button></div>`}
      </section>`;
    }

    /* ------------------------------------------------------- history */

    function historySection() {
      return html`<section class="pg-sec" id="pg-history">
        ${head('History', '', 'sessions', 'All sessions')}
        ${sum.log.length > 2 ? html`<div class="card" id="pg-weeks"></div>` : ''}
        <div id="pg-month"></div>
        <div class="list mt16">${s.sessions.slice(-3).reverse().map(sessionRow)}</div>
      </section>`;
    }

    function sessionRow(x) {
      const ups = (x.ups || []).filter((u) => u.up).length;
      return html`<button class="item" data-act="session" data-id="${x.id}">${badge(x)}<div class="grow"><div class="t">${x.title}</div><div class="s">${[relDay(x.d), minutes(x), ups ? plural(ups, 'level-up') : ''].filter(Boolean).join(' · ')}</div></div>${icon('right', 'chev')}</button>`;
    }

    const weekState = (x) => (x.passed ? 'passed' : x.current ? 'in progress' : x.list.length ? 'not passed, repeated' : 'no training');

    let offCols = null;
    function drawWeeks() {
      const box = $('#pg-weeks', root);
      if (!box) return;
      const cols = sum.log.slice(-12);
      const mins = cols.map((x) => Math.round(x.list.reduce((t, y) => t + (y.sec || 0), 0) / 60));
      const top = Math.max(60, ...mins);
      const say = (i) => {
        const x = cols[i];
        return html`<div class="t">Week ${x.week}${x.attempt > 1 ? ', again' : ''}${x.current ? ' · now' : ''}</div><div class="s">${plural(x.list.length, 'session')}, ${mins[i]} min · ${weekState(x)}</div>`;
      };
      const last = cols.length - 1;
      mount(
        box,
        html`<div class="pg-weeks" id="pg-wk-read">${say(last)}</div>
          <div class="pg-cols" role="img" aria-label="Training minutes of the last ${cols.length} weeks">${cols.map((x, i) => html`<span><i class="${x.passed ? 'ok' : x.current ? 'part' : ''}" style="height:${round((mins[i] / top) * 100, 1)}%"></i></span>`)}</div>
          <div class="pg-colx">${cols.map((x) => html`<span>${x.week}</span>`)}</div>
          <div class="pg-key"><span>Minutes per training week</span><span><i></i>passed</span><span><i class="off"></i>not passed</span></div>`,
      );
      const bars = $('.pg-cols', box);
      const read = $('#pg-wk-read', box);
      const xs = [...bars.children].map((n) => n.offsetLeft + n.offsetWidth / 2);
      if (offCols) offCols();
      offCols = scrub(bars, xs, {
        pick(i) {
          bars.classList.add('pick');
          [...bars.children].forEach((n, j) => n.classList.toggle('on', j === i));
          mount(read, say(i));
        },
        clear() {
          bars.classList.remove('pick');
          mount(read, say(last));
        },
      });
    }

    function drawMonth() {
      const box = $('#pg-month', root);
      if (!box) return;
      const first = s.sessions[0].d.slice(0, 7);
      const now = today.slice(0, 7);
      const m = ui.month && ui.month >= first && ui.month <= now ? ui.month : now;
      const [y, mo] = m.split('-').map(Number);
      const cell = (k) => {
        if (!k) return html`<span class="pg-day"></span>`;
        const o = days[k];
        const cls = `pg-day${k === today ? ' today' : ''}${k > today ? ' fut' : ''}`;
        if (!o) return html`<span class="${cls}"><b>${+k.slice(8)}</b></span>`;
        return html`<button class="${cls} has ${o.mark}${o.easy ? ' dot' : ''}" data-act="day" data-k="${k}" aria-label="${fmtDay(k)}: ${o.list.map((x) => x.title).join(', ')}"><b>${+k.slice(8)}</b></button>`;
      };
      const inMonth = Object.keys(days).filter((k) => k.startsWith(m));
      const n = inMonth.reduce((t, k) => t + days[k].list.filter(G.isCounted).length, 0);
      const has = (f) => inMonth.some((k) => f(days[k]));
      mount(
        box,
        html`<div class="pg-month">
            <button class="iconbtn clear" data-act="month" data-n="-1" aria-label="Month before"${m <= first ? ' disabled' : ''}>${icon('left')}</button>
            <div class="center"><div class="h3">${MONTHS_LONG[mo - 1]} ${y}</div><div class="xs dim">${plural(n, 'session')}</div></div>
            <button class="iconbtn clear" data-act="month" data-n="1" aria-label="Next month"${m >= now ? ' disabled' : ''}>${icon('right')}</button>
          </div>
          <div class="pg-cal">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x) => html`<span class="pg-dow" aria-hidden="true">${x}</span>`)}${G.monthGrid(m).flat().map(cell)}</div>
          <div class="pg-key" style="justify-content:center">
            <span><i class="round"></i>session</span>
            ${has((o) => o.list.some((x) => G.markOf(x) === 'test')) ? html`<span><i class="round sky"></i>test</span>` : ''}
            ${has((o) => o.mark === 'quick') ? html`<span><i class="round hollow"></i>Quick 10</span>` : ''}
            ${has((o) => o.easy) ? html`<span><i class="tiny violet"></i>stretching</span>` : ''}
          </div>`,
      );
    }

    /* ---------------------------------------------------- milestones */

    function badgeSection() {
      const got = all.filter((b) => b.d).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : b.need - a.need));
      const next = G.upcoming(all, 3);
      return html`<section class="pg-sec" id="pg-badges">
        ${head('Milestones', `${got.length} of ${all.length}`, 'badges', 'See all')}
        <div class="pg-medals">
          ${got.slice(0, 8).map(
            (b) => html`<button class="pg-medal" data-act="badges"><span class="p"><span class="pg-badge">${icon(b.icon)}</span>${fresh[b.id] ? html`<span class="new">New</span>` : ''}</span><span class="t">${solid(b.name)}</span><span class="s">${day(b.d)}</span></button>`,
          )}
          ${next.map(
            (b) => html`<button class="pg-medal" data-act="badges"><span class="p">${ring({ size: 66, stroke: 4, pct: b.have / b.need, color: 'var(--lime2)', mid: html`<span class="dim">${icon(b.icon)}</span>` })}</span><span class="t muted">${solid(b.name)}</span><span class="s">${b.have} of ${b.need}</span></button>`,
          )}
        </div>
      </section>`;
    }

    /* ======================================================== sheets */

    function weighIns() {
      let shown = 60;
      const draw = (body) => {
        const pts = G.weightStats(store.state, today).points.slice().reverse();
        mount(
          body,
          html`<div class="row g8"><label class="field grow"><span>Add a day you missed</span><input class="input" type="date" id="pg-date" max="${today}" value="${addDays(today, -1)}" /></label><button class="btn" data-act="add" style="align-self:flex-end">Add</button></div>
            <div class="pl-sec">Weigh-ins <span>tap a row to fix it</span></div>
            <table class="pg-table">
              <tr><th>Day</th><th>Weight</th><th>7-day average</th><th></th></tr>
              ${pts.slice(0, shown).map((p) => html`<tr data-act="edit" data-k="${p.d}"><td>${fmtDay(p.d, { year: p.d.slice(0, 4) !== today.slice(0, 4) })}</td><td class="hot">${one(kgShow(p.kg, 2))}</td><td>${one(kgShow(p.avg, 2))}</td><td style="width:26px"><span class="dim" style="display:inline-block;vertical-align:-4px">${icon('edit', 'ic-s')}</span></td></tr>`)}
            </table>
            ${pts.length > shown ? html`<button class="btn block mt16" data-act="more">Show older</button>` : ''}`,
        );
      };
      const change = (body) => () => {
        draw(body);
        ctx.refresh();
      };
      openSheet({
        title: 'All weigh-ins',
        onMount(body) {
          draw(body);
          on(body, 'click', {
            edit: (t) => weighSheet({ k: t.dataset.k, onDone: change(body) }),
            more: () => {
              shown += 120;
              draw(body);
            },
            add: () => {
              const k = $('#pg-date', body).value;
              if (!k || k > today) return toast('Pick a day up to today.');
              weighSheet({ k, onDone: change(body) });
            },
          });
        },
      });
    }

    function ladderSheet(id) {
      const x = lv.find((y) => y.id === id);
      const n = G.levelUpNeeds(s, id);
      const rungs = G.rungList(s, id).filter((r) => r.state !== 'skipped');
      const hist = G.ladderHistory(s, id, 5);
      const unit = n.unit === 'sec' ? 's' : n.unit;
      const goal = n.unit === 'intervals' ? [n.first] : [n.first, n.rest, n.rest];
      const last = x.last || [];
      const below = x.active && !s.live ? G.levelBelow(s, id) : null; // not in the middle of a session
      const need = x.active
        ? n.waits
          ? html`<p class="sm muted">${n.unit === 'intervals' ? 'The next Engine level opens in the next phase. Until then, make the last interval look as clean as the first.' : 'The next level opens in the next phase. Until then, make every rep look as clean as the first.'}</p>`
          : html`<div class="b">${n.top ? 'Top of this ladder' : 'To level up'}</div>
              <ol>${goal.map((g, i) => html`<li class="${last[i] >= g ? 'hit' : ''}"><b>${g}</b><span>${goal.length > 1 ? `set ${i + 1}, ${unit}` : unit}</span></li>`)}</ol>
              <p class="sm muted mt12">${n.top ? 'Hit these numbers and the range grows a little instead.' : n.streak ? 'You did it once. Do it again, rated solid or easy, and you move up.' : 'Rated easy: you move up at once. Rated solid: do it two sessions in a row.'}${goal.length > 2 ? ' On days with 2 sets, the first two count.' : ''}</p>
              ${rest ? html`<p class="sm mt8">${{ light: 'This is a light week, so levels rest. These numbers count again next week.', back: 'Levels rest while you ease back in. These numbers count again after that.', event: 'Levels rest in the last two weeks before your event.' }[rest]}</p>` : ''}`
        : html`<p class="sm muted">These exercises join in week ${x.opens}. Your start level is set.</p>`;
      const mark = (r) => (r.state === 'done' || r.state === 'below' ? icon('check') : r.state === 'locked' ? icon('lock') : r.r);
      const why = { table_ok: 'needs a table that passed its check', has_step: 'needs a step' };
      openSheet({
        title: x.name.includes(': ') ? x.name.split(': ')[1].replace(/^./, (c) => c.toUpperCase()) : x.name,
        body: html`<div class="pg-now">${fig(x.ex)}<div class="grow">
              <div class="h3">${x.title}${x.load ? `, ${loadText(x.load)}` : ''}</div>
              <div class="sm muted mt4">${x.work ? `${x.range[1]} x ${x.work.on} s on, ${x.work.easy} s easy` : amount(x.range, x.unit, x.perSide)}</div>
              ${stepBar(x)}
            </div></div>
          <button class="btn block mt16" data-act="how" data-ex="${x.ex}">${icon('play')} How to do it</button>
          <div class="pg-need">${need}</div>
          ${x.stuck ? html`<p class="pg-note amber">${icon('info')}<span>No gain in 6 sessions. ${GUIDE.stall_tip.show}</span></p>` : ''}
          ${hist.length
            ? html`<div class="pl-sec">Last sessions</div>
                <table class="pg-table">${hist.map((h) => html`<tr><td>${day(h.d)}</td><td class="hot">${list(h.sets)}</td><td class="dim">${h.light ? 'light' : EFFORT[h.rating] || ''}</td></tr>`)}</table>`
            : ''}
          <div class="pl-sec">All levels${rungs.some((r) => r.on) ? html` <span>date reached</span>` : ''}</div>
          <div class="list">${rungs.map(
            (r, i) => html`<button class="item pg-rung ${r.state}" data-act="how" data-ex="${r.ex}">
              <span class="m">${typeof mark(r) === 'number' ? i + 1 : mark(r)}</span>
              <div class="grow"><div class="t">${r.title}${r.load ? `, ${loadText(r.load)}` : ''}</div><div class="s">${[r.reps ? amount(r.reps, r.unit, r.perSide) : '', r.state === 'locked' ? why[r.why] || '' : oneUnit(r.variant)].filter(Boolean).join(' · ')}</div></div>
              ${r.on ? html`<span class="xs dim nowrap">${day(r.on)}</span>` : ''}
              ${icon('right', 'chev')}
            </button>`,
          )}</div>
          ${below ? html`<button class="btn ghost block mt16" data-act="down">${icon('down')} Go one level down</button><p class="xs dim center mt4">For joint pain, or when clean reps are out of reach.</p>` : ''}`,
        onMount(body, close) {
          drawFigs(body);
          on(body, 'click', {
            how: (t) => ctx.go('ex/' + t.dataset.ex),
            down: async () => {
              const name = `${below.title}${below.load ? `, ${loadText(below.load)}` : ''}`;
              if (!(await confirmSheet({ title: 'One level down?', text: `Your next session uses: ${name}. You climb again the normal way.`, yes: 'Go down', no: 'Stay here' }))) return;
              store.update((st) => G.stepDown(st, id));
              close();
              toast(`Now: ${name}`);
              ctx.refresh();
            },
          });
        },
      });
    }

    function testsSheet() {
      const ids = [...G.STRENGTH_TESTS, ...G.MOBILITY_TESTS].filter((id) => s.tests.some((t) => t[id] != null));
      const cols = s.tests.slice().reverse(); // newest first, day 1 last
      const show = (id, v) => (v == null ? '–' : G.testKind(id) === 'sec' ? `${v} s` : v);
      openSheet({
        title: 'All test results',
        body: html`<div class="pg-scroll"><table class="pg-table pin">
            <tr><th>Test</th>${cols.map((t) => {
              const wk = G.testWeek(s, t);
              return html`<th>${wk ? `Week ${wk}` : ''}<br />${day(t.d)}</th>`;
            })}</tr>
            ${ids.map((id) => html`<tr><td>${testName(id)}</td>${cols.map((t, i) => html`<td class="${i ? '' : 'hot'}">${show(id, t[id])}</td>`)}</tr>`)}
          </table></div>
          <p class="pg-note">${icon('info')}<span>Toe touch is scored 0 to 4 and wall angel 0 to 3. Tests stop at a limit (for example ${G.testMax('chair_squats')} chair squats). After that, your levels show the gains.</span></p>
          <button class="btn block mt16" data-act="guide">How the tests work</button>`,
        onMount(body) {
          on(body, 'click', { guide: () => ctx.go('guide/tests') });
        },
      });
    }

    function tapeSheet(k = today, then = ctx.refresh) {
      const have = s.measures.find((m) => m.d === k) || {};
      const last = Object.fromEntries(G.tapeRows(s).map((r) => [r.id, r.last]));
      const lim = { waist: [45, 220], chest: [50, 220], arm: [15, 80], thigh: [25, 120], hips: [50, 220] };
      openSheet({
        title: k === today ? 'Add measurements' : day(k),
        body: html`<p class="muted sm">Fill in what you measured. Everything is optional.</p>
          <div class="pg-tape mt16">${G.TAPE.map(
            (m, i) => html`<label class="field${i ? '' : ' wide'}"><span>${m.name} (${cmUnit()})</span><input class="input" id="pg-t-${m.id}" inputmode="decimal" autocomplete="off" placeholder="${last[m.id] ? round(cmShow(last[m.id]), 1) : ''}" value="${have[m.id] ? round(cmShow(have[m.id]), 1) : ''}" /></label>`,
          )}</div>
          <p class="pg-note">${icon('ruler')}<span><b>Waist:</b> ${REVIEW.tape} Same time of day, before you eat.</span></p>
          <button class="btn pri lg block mt16" data-act="save" data-hap>Save</button>
          ${Object.keys(have).length ? html`<button class="btn ghost danger block mt8" data-act="remove">Remove this day</button>` : ''}`,
        onMount(body, close) {
          const done = (values) => {
            store.update((st) => G.saveTape(st, k, values));
            close();
            then();
          };
          on(body, 'click', {
            save: () => {
              const values = {};
              for (const m of G.TAPE) {
                const text = $(`#pg-t-${m.id}`, body).value.trim().replace(',', '.');
                if (!text) continue;
                const cm = cmRead(parseFloat(text));
                if (!(cm >= lim[m.id][0] && cm <= lim[m.id][1])) return toast(`${m.name}: check the number.`);
                values[m.id] = cm;
              }
              if (!Object.keys(values).length) return toast('Type at least one number.');
              done(values);
              toast('Saved');
            },
            remove: () => done({}),
          });
          haptics(body);
        },
      });
    }

    function tapesSheet() {
      const ids = G.tapeRows(s).map((r) => r.id);
      openSheet({
        title: 'All measurements',
        body: html`<p class="muted sm">In ${imperial() ? 'inches' : 'centimeters'}. Tap a row to fix it.</p>
          <div class="pg-scroll"><table class="pg-table pin mt8">
            <tr><th>Day</th>${G.TAPE.filter((m) => ids.includes(m.id)).map((m) => html`<th>${m.name}</th>`)}</tr>
            ${s.measures.slice().reverse().map((x) => html`<tr data-act="edit" data-k="${x.d}"><td>${day(x.d)}</td>${G.TAPE.filter((m) => ids.includes(m.id)).map((m) => html`<td>${x[m.id] ? round(cmShow(x[m.id]), 1) : '–'}</td>`)}</tr>`)}
          </table></div>
          <button class="btn pri block mt20" data-act="add">${icon('plus')} Add measurements</button>`,
        onMount(body, close) {
          on(body, 'click', {
            add: () => {
              close();
              tapeSheet();
            },
            edit: (t) => {
              close();
              tapeSheet(t.dataset.k);
            },
          });
        },
      });
    }

    function upRow(u) {
      const name = html`<b>${u.title}${u.load ? `, ${loadText(u.load)}` : ''}</b>`;
      return html`<li class="${u.up ? '' : 'down'}">${icon(u.up ? 'up' : 'down')}<span>${u.wider ? `${u.name}. ${u.title}.` : u.up ? html`Level up: ${name}` : html`Back to ${name} for now`}</span></li>`;
    }

    /** One logged session: what was done, how hard it felt, what moved. */
    function sessionBody(x) {
      const t = x.code === 'TEST' ? s.tests.find((y) => y.d === x.d) : null;
      const prev = t ? s.tests[s.tests.indexOf(t) - 1] : null;
      const ups = x.ups || [];
      const feel = { easy: 'felt easy', good: 'felt good', tough: 'felt tough' }[x.feel] || (x.feel ? `felt ${x.feel}` : '');
      const row = (it) => html`<li class="pg-ex"><div class="grow"><div class="t">${it.swapped ? exName(it.ex) : it.title || exName(it.ex)}${it.load && !it.swapped ? `, ${loadText(it.load)}` : ''}</div><div class="s">${[it.swapped ? 'swapped in' : '', it.unit === 'sec' ? 'seconds' : 'reps', it.rating ? `felt ${EFFORT[it.rating] || it.rating}` : ''].filter(Boolean).join(' · ')}</div></div><span class="sets">${list(it.sets)}</span></li>`;
      return html`<p class="muted sm">${[`${DOW_LONG[weekday(x.d)]}, ${day(x.d)}`, G.isCounted(x) ? `week ${x.week || 1}` : '', minutes(x), feel].filter(Boolean).join(' · ')}</p>
        ${x.light || x.reduced ? html`<div class="mt8"><span class="tag sky">${x.light ? 'Light week' : 'Easier version'}</span></div>` : ''}
        ${ups.length ? html`<ul class="pg-ups${ups.some((u) => u.up) ? '' : ' plain'}">${ups.map(upRow)}</ul>` : ''}
        ${x.items ? html`<ul class="mt12">${x.items.map(row)}</ul>` : ''}
        ${x.engine && x.engine.sets ? html`<ul class="${x.items ? '' : 'mt12'}"><li class="pg-ex${x.items ? ' on' : ''}"><div class="grow"><div class="t">Engine</div><div class="s">${['intervals', x.engine.rating ? `felt ${EFFORT[x.engine.rating] || x.engine.rating}` : ''].filter(Boolean).join(' · ')}</div></div><span class="sets">${list(x.engine.sets)}</span></li></ul>` : ''}
        ${t
          ? html`<ul class="mt12">${[...G.STRENGTH_TESTS, ...G.MOBILITY_TESTS].filter((id) => t[id] != null).map((id) => {
              const d = prev && prev[id] != null ? t[id] - prev[id] : null;
              return html`<li class="pg-ex"><div class="grow t">${testName(id)}</div>${d ? html`<span class="xs ${d > 0 ? 'lime' : 'dim'}">${signed(d, 0)}</span>` : ''}<span class="sets">${t[id]}${G.testKind(id) === 'sec' ? ' s' : ''}</span></li>`;
            })}</ul>`
          : ''}
        ${!x.items && !x.engine && !t ? html`<p class="mt12">${x.code === 'QUICK10' ? 'Ten minutes, start to finish. It counts as a session once a week.' : 'Easy movement. It does not count as a session, but it keeps you loose.'}</p>` : ''}`;
    }

    function sessionsSheet(items) {
      if (items.length === 1) return openSheet({ title: items[0].title, body: sessionBody(items[0]) });
      openSheet({ title: relDay(items[0].d), body: html`${items.map((x, i) => html`<div class="${i ? 'mt24' : ''}"><div class="h3">${x.title}</div>${sessionBody(x)}</div>`)}` });
    }
    const byId = (id) => s.sessions.filter((x) => x.id === id);

    function allSessions() {
      const weeks = sum.log.filter((x) => x.list.length).reverse();
      const loose = s.sessions.filter((x) => !G.isCounted(x));
      const inWeek = (x, i) => {
        const end = i ? weeks[i - 1].start : '9999';
        return s.sessions.filter((y) => y.d >= x.start && y.d < end).reverse();
      };
      let shown = 12;
      const draw = (body) =>
        mount(
          body,
          html`<p class="muted sm">${sum.sessions ? `${plural(sum.sessions, 'session')}, ${dur(sum.sec)}` : ''}${sum.sessions && loose.length ? ', plus ' : ''}${loose.length ? plural(loose.length, 'stretch or mobility routine') : ''}.</p>
            ${weeks.length ? weeks.slice(0, shown).map((x, i) => html`<div class="pl-sec">Week ${x.week}${x.attempt > 1 ? ', again' : ''} <span>${weekState(x)}</span></div><div class="list">${inWeek(x, i).map(sessionRow)}</div>`) : html`<div class="list mt12">${s.sessions.slice().reverse().map(sessionRow)}</div>`}
            ${weeks.length > shown ? html`<button class="btn block mt16" data-act="more">Show older weeks</button>` : ''}`,
        );
      openSheet({
        title: 'All sessions',
        onMount(body) {
          draw(body);
          on(body, 'click', {
            session: (t) => sessionsSheet(byId(t.dataset.id)),
            more: () => {
              shown += 12;
              draw(body);
            },
          });
        },
      });
    }

    function badgesSheet() {
      const row = (b) => html`<div class="item"><span class="pg-badge sm${b.d ? '' : ' off'}">${icon(b.icon)}</span><div class="grow"><div class="t${b.d ? '' : ' muted'}">${b.name}</div><div class="s">${b.how}</div></div><span class="xs ${b.d ? 'lime b' : 'dim'} nowrap">${b.d ? day(b.d) : b.need > 1 && b.have ? `${b.have} of ${b.need}` : ''}</span></div>`;
      const got = all.filter((b) => b.d);
      openSheet({
        title: 'Milestones',
        body: html`${got.length ? html`<div class="list">${got.map(row)}</div>` : ''}<div class="pl-sec">Still to come</div><div class="list">${all.filter((b) => !b.d).map(row)}</div>`,
      });
    }

    /* ======================================================== wiring */

    drawWeight();
    drawLevels();
    drawWeeks();
    drawMonth();
    haptics(root);

    const jump = (id, smooth) => {
      const n = $(`#pg-${id}`, root);
      if (n) n.scrollIntoView({ block: 'start', behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' });
    };

    const off = on(root, 'click', {
      nav: (t) => ctx.go(t.dataset.to),
      jump: (t) => jump(t.dataset.to, true),
      weigh: () => weighSheet({ onDone: () => ctx.refresh() }),
      weighins: weighIns,
      span: (t) => {
        ui.span = +t.dataset.n;
        root.firstElementChild.classList.remove('pg-anim'); // the line draws itself only when the tab opens
        drawWeight();
      },
      area: (t) => {
        ui.area = t.dataset.id;
        drawLevels();
      },
      ladder: (t) => ladderSheet(t.dataset.id),
      tests: testsSheet,
      tape: () => tapeSheet(),
      tapes: tapesSheet,
      month: (t) => {
        ui.month = G.shiftMonth(ui.month || today.slice(0, 7), +t.dataset.n);
        drawMonth();
      },
      day: (t) => sessionsSheet(days[t.dataset.k].list),
      session: (t) => sessionsSheet(byId(t.dataset.id)),
      sessions: allSessions,
      badges: badgesSheet,
    });

    // the chart is drawn in pixels: draw it again when the width changes (rotation, split view)
    let width = root.clientWidth;
    const size = new ResizeObserver(() => {
      if (Math.abs(root.clientWidth - width) < 2) return;
      width = root.clientWidth;
      drawChart();
    });
    size.observe(root);

    const names = all.filter((b) => fresh[b.id]);
    if (names.length === 1) toast(`New milestone: ${names[0].name}`);
    if (ctx.params[0] && root.classList.contains('view-in')) requestAnimationFrame(() => jump(ctx.params[0], false));
    if (ctx.query.measure) {
      history.replaceState(history.state, '', '#/progress'); // once: a refresh or the way back does not open it again
      if (!calm)
        requestAnimationFrame(() => {
          if (!root.isConnected) return;
          jump('tape', false);
          tapeSheet(today, () => ctx.back('progress'));
        });
    }

    return () => {
      off();
      size.disconnect();
      if (offScrub) offScrub();
      if (offCols) offCols();
    };
  },
};

/* ================================================================= charts */

/** Weight chart markup in px: dots for the weigh-ins, a line for the 7-day average, a dashed goal line. Returns { svg, xs, ys }. */
function chart(pts, { width, today, goal, line }) {
  const W = Math.max(240, width);
  const H = 192;
  const m = { l: 30, r: 9, t: 8, b: 24 };
  const show = (kg) => kgShow(kg, 3);
  const dom = G.weightDomain(
    pts.flatMap((p) => (line ? [show(p.kg), show(p.avg)] : [show(p.kg)])),
    goal ? show(goal) : null,
    weightLb() ? 6 : 3,
  );
  const t0 = pts[0].d;
  const t1 = pts.length === 1 ? t0 : today;
  const span = diffDays(t0, t1);
  const px = (n) => round(n, 1);
  const X = (d) => px(span ? m.l + (diffDays(t0, d) / span) * (W - m.l - m.r) : (W + m.l) / 2);
  const Y = (v) => px(m.t + ((dom.hi - v) / (dom.hi - dom.lo)) * (H - m.t - m.b));
  const xs = pts.map((p) => X(p.d));
  const ys = pts.map((p) => Y(show(p.kg)));
  const avg = pts.map((p) => Y(show(p.avg)));

  // the average line; more than two weeks without a weigh-in show as a thin bridge
  let path = '';
  let hops = '';
  pts.forEach((p, i) => {
    if (i && diffDays(pts[i - 1].d, p.d) <= 14) path += `L${xs[i]} ${avg[i]}`;
    else {
      if (i) hops += `M${xs[i - 1]} ${avg[i - 1]}L${xs[i]} ${avg[i]}`;
      path += `M${xs[i]} ${avg[i]}`;
    }
  });
  const n = pts.length;
  const r = n <= 45 ? 3 : n <= 110 ? 2.2 : 1.6;
  const end = n - 1;
  const bottom = H - m.b;
  const g = goal ? show(goal) : null;
  const goalText = g == null ? '' : `Goal ${round(g, 1)}`;
  const label = (t) => (t.month ? MONTHS[+t.d.slice(5, 7) - 1] : `${MONTHS[+t.d.slice(5, 7) - 1]} ${+t.d.slice(8)}`);
  const dates = G.dateTicks(t0, t1);
  const anchor = (x) => (x > W - m.r - 16 ? 'end' : x < m.l + 14 ? 'start' : 'middle');

  const svg = html`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight from ${fmtDay(t0)} to ${fmtDay(pts[end].d)}: ${one(kgShow(pts[0].kg))} to ${one(kgShow(pts[end].kg))} ${kgUnit()}">
    ${G.ticks(dom.lo, dom.hi).map((v) => html`<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" /><text x="${m.l - 7}" y="${px(Y(v) + 4)}" text-anchor="end">${v}</text>`)}
    ${dates.map((t) => html`<text x="${X(t.d)}" y="${H - 5}" text-anchor="${anchor(X(t.d))}">${label(t)}</text>`)}
    ${g != null && !dom.goalSide ? html`<line class="goal" x1="${m.l}" x2="${W - m.r}" y1="${Y(g)}" y2="${Y(g)}" /><text class="goal-t" x="${m.l + 4}" y="${px(Y(g) - 6)}">${goalText}</text>` : ''}
    ${dom.goalSide ? html`<text class="goal-t" x="${m.l + 4}" y="${dom.goalSide === 'below' ? bottom - 7 : m.t + 4}">${goalText} ${dom.goalSide === 'below' ? '\u2193' : '\u2191'}</text>` : ''}
    ${pts.map((p, i) => html`<circle class="raw" cx="${xs[i]}" cy="${ys[i]}" r="${r}" />`)}
    ${line ? html`${hops ? html`<path class="hop" d="${hops}" />` : ''}<path class="avg" d="${path}" pathLength="1" /><circle class="end" cx="${xs[end]}" cy="${avg[end]}" r="5.5" />` : ''}
    <g class="pg-pick" hidden><line class="hair" x1="0" x2="0" y1="${m.t}" y2="${bottom}" /><circle class="pick" cx="0" cy="0" r="6" /></g>
  </svg>`;
  return { svg, xs, ys };
}

/** Slide a finger over a chart: pick(i) gets the nearest mark; clear() runs shortly after the finger is lifted. Vertical swipes still scroll. */
function scrub(box, xs, { pick, clear }) {
  let at = -1;
  let down = false;
  let timer = 0;
  const reset = () => {
    clearTimeout(timer);
    at = -1;
    clear();
  };
  const move = (e) => {
    const x = e.clientX - box.getBoundingClientRect().left;
    let i = 0;
    for (let j = 1; j < xs.length; j++) if (Math.abs(xs[j] - x) < Math.abs(xs[i] - x)) i = j;
    clearTimeout(timer);
    if (i !== at) pick((at = i));
  };
  const h = {
    pointerdown(e) {
      down = true;
      move(e);
    },
    pointermove(e) {
      if (down || e.pointerType === 'mouse') move(e);
    },
    pointerup() {
      down = false;
      timer = setTimeout(reset, 2500);
    },
    pointercancel() {
      down = false;
      reset();
    },
    pointerleave(e) {
      if (e.pointerType === 'mouse') reset();
    },
  };
  for (const [k, f] of Object.entries(h)) box.addEventListener(k, f);
  return () => {
    clearTimeout(timer);
    for (const [k, f] of Object.entries(h)) box.removeEventListener(k, f);
  };
}
