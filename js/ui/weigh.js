/* Shared "log your weight" sheet, used by Today and Progress. */
import { store } from '../core/store.js';
import { html, on, $, round } from '../core/dom.js';
import { dayKey, fmtDay } from '../core/dates.js';
import { kgShow, kgRead, kgUnit, kgText } from '../core/units.js';
import { openSheet, confirmSheet, toast } from './sheet.js';
import { weighCheck } from '../logic/nutrition.js';

/** Insert or replace the weigh-in for a day. state.weights stays sorted oldest first. Call inside store.update. */
export function saveWeight(state, kg, k = dayKey()) {
  const w = state.weights;
  const row = { d: k, kg: round(kg, 2) };
  const i = w.findIndex((x) => x.d === k);
  if (i >= 0) w[i] = row;
  else {
    w.push(row);
    w.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  }
}

export const weightOn = (state, k = dayKey()) => (state.weights.find((x) => x.d === k) || {}).kg ?? null;

/** Opens the sheet. onDone(kg | null) runs after a save or a removal. */
export function weighSheet({ k = dayKey(), onDone = () => {} } = {}) {
  const s = store.state;
  const have = weightOn(s, k);
  const last = s.weights.length ? s.weights[s.weights.length - 1].kg : s.profile.weightKg;
  const start = have ?? last ?? null;
  openSheet({
    title: k === dayKey() ? 'Weigh in' : `Weight on ${fmtDay(k)}`,
    body: html`<p class="muted sm">Best after waking, after the bathroom, before you eat or drink. Same scale, same spot.</p>
      <div class="row g8 mt16">
        <input class="input grow" id="w-val" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="${start != null ? kgShow(start) : ''}" value="${have != null ? kgShow(have) : ''}" aria-label="Weight in ${kgUnit()}" style="font-size:28px;font-weight:800;text-align:center;height:64px" />
        <span class="h3 muted" style="min-width:34px">${kgUnit()}</span>
      </div>
      <p class="xs dim mt8">One number is noise. The app follows your 7-day average.</p>
      <button class="btn pri lg block mt16" data-act="save" data-hap>Save</button>
      ${have != null ? html`<button class="btn ghost danger block mt8" data-act="remove">Remove this entry</button>` : ''}`,
    onMount(body, close) {
      const input = $('#w-val', body);
      const save = async () => {
        const v = parseFloat(String(input.value).replace(',', '.'));
        if (!Number.isFinite(v)) return toast('Type your weight first.');
        const kg = kgRead(v);
        if (kg < 30 || kg > 300) return toast('That does not look right. Check the number.');
        const ask = weighCheck(store.state, kg, k);
        if (ask && !(await confirmSheet({ title: kgText(kg), text: ask, yes: 'Yes, save it', no: 'Fix it' }))) return;
        store.update((st) => saveWeight(st, kg, k));
        close();
        toast('Saved');
        onDone(kg);
      };
      on(body, 'click', {
        save,
        remove: () => {
          store.update((st) => {
            st.weights = st.weights.filter((x) => x.d !== k);
          });
          close();
          onDone(null);
        },
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') save();
      });
    },
  });
}
