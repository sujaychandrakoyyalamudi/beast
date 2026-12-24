/* Me: profile, sound, weather, reminders, backup and restore, about. */
import { store, protectStorage, readSetupCode } from '../core/store.js';
import { html, mount, on, $ } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { dayKey, diffDays, fmtDay, fmtTime, hmToMin, minToHm, DOW } from '../core/dates.js';
import { heightText, kgText, weightLb } from '../core/units.js';
import { unlockAudio, beep, say, haptics } from '../core/audio.js';
import { exportFile, readPickedFile, copyText, openInSafari, isStandalone, isIOS, appVersion } from '../core/device.js';
import { openSheet, confirmSheet, toast } from '../ui/sheet.js';
import { getWeather, findPlaces, roundPos } from '../logic/weather.js';
import { isCalm } from '../logic/nutrition.js';

const SLOTS = Array.from({ length: 36 }, (_, i) => minToHm(5 * 60 + i * 30)); // 05:00 ... 22:30, one calendar file each
const nearestSlot = (hm) => SLOTS.reduce((a, b) => (Math.abs(hmToMin(b) - hmToMin(hm)) < Math.abs(hmToMin(a) - hmToMin(hm)) ? b : a));

export const view = {
  tab: 'me',
  render(ctx) {
    const s = store.state;
    const p = s.profile;
    const set = s.settings;
    let alive = true;

    ctx.setTop({ title: 'Me' });

    const sw = (id, label, sub, checked) => html`<label class="item"><div class="grow"><div class="t">${label}</div>${sub ? html`<div class="s">${sub}</div>` : ''}</div><span class="switch"><input type="checkbox" data-set="${id}" ${checked ? html`checked` : ''} /><i></i></span></label>`;
    const nav = (to, ic, color, title, sub) => html`<button class="item" data-act="nav" data-to="${to}"><span class="ico ${color}">${icon(ic)}</span><div class="grow"><div class="t">${title}</div>${sub ? html`<div class="s">${sub}</div>` : ''}</div>${icon('right', 'chev')}</button>`;
    const act = (name, ic, color, title, sub) => html`<button class="item" data-act="${name}"><span class="ico ${color}">${icon(ic)}</span><div class="grow"><div class="t">${title}</div>${sub ? html`<div class="s">${sub}</div>` : ''}</div>${icon('right', 'chev')}</button>`;

    const backupAge = s.meta.lastBackup ? diffDays(s.meta.lastBackup, dayKey()) : null;
    const slot = nearestSlot(s.meta.remindAt || p.trainTime || '18:00');
    const h = s.health;
    const healthLine = !h.done ? 'Not answered yet' : h.flags.stop || h.flags.doctor ? (h.cleared ? `Cleared by a doctor on ${fmtDay(h.cleared, { dow: false })}` : 'Waiting for a doctor to clear you') : 'All clear';

    mount(
      ctx.root,
      html`<button class="card tap" data-act="nav" data-to="welcome?edit=1">
          <div class="row g12">
            <span class="me-avatar">${(p.name || 'B').trim().charAt(0).toUpperCase()}</span>
            <div class="grow"><div class="h3">${p.name || 'Your profile'}</div>
              <div class="sm muted mt4">${p.age} · ${heightText(p.heightCm)}${isCalm(s) ? '' : ` · goal ${kgText(p.goalKg, 0)}`}</div>
              <div class="sm muted">${(p.trainDays || []).map((d) => DOW[d]).join(', ')} at ${fmtTime(p.trainTime)}</div></div>
            ${icon('right', 'chev')}
          </div>
        </button>

        <div class="pl-sec">Sound</div>
        <div class="list">
          ${sw('sound', 'Timer sounds', 'Beeps for 3-2-1, go and done', set.sound)}
          ${sw('voice', 'Voice', 'Says the next exercise out loud', set.voice)}
          ${sw('loud', 'Play in Silent Mode', 'Also sounds with the ring switch off. Pauses your music while a session runs.', set.loud)}
          ${sw('haptics', 'Tap feedback', 'A light tick on the main buttons (recent iPhones). Switch it off if taps ever feel odd.', set.haptics !== false)}
          <button class="item" data-act="test"><span class="ico gray">${icon('volume')}</span><div class="grow"><div class="t">Test the sound</div><div class="s">Nothing? Check the ring switch and the volume.</div></div></button>
        </div>

        <div class="pl-sec">Units</div>
        <div class="seg"><button class="${p.units === 'imperial' ? 'on' : ''}" data-act="units" data-v="imperial">ft, oz, °F</button><button class="${p.units === 'metric' ? 'on' : ''}" data-act="units" data-v="metric">cm, ml, °C</button></div>
        <div class="row between g12 mt12"><span class="sm muted">Body weight and loads in</span><div class="seg me-seg2"><button class="${weightLb() ? 'on' : ''}" data-act="wunit" data-v="lb">lb</button><button class="${weightLb() ? '' : 'on'}" data-act="wunit" data-v="kg">kg</button></div></div>

        <div class="pl-sec">Weather and heat advice</div>
        <div class="list">
          ${sw('weather', 'Show local weather', set.weather ? (set.place ? `For ${set.place}` : set.lat != null ? 'Location set' : 'Choose a place below') : 'Off. Nothing is sent anywhere.', set.weather)}
          ${set.weather ? act('place', 'target', 'sky', set.place || 'Choose a place', 'Search for a town, or use where you are now') : ''}
        </div>
        ${set.weather ? html`<p class="xs dim mt8 me-note">The forecast comes from Open-Meteo. Only a position rounded to about 1 km is sent, never your name or data.</p>` : ''}

        <div class="pl-sec">Daily reminder</div>
        <div class="card">
          <p class="sm muted">A web app cannot send notifications on its own, so the reminder lives in your calendar: one repeating event with an alert.</p>
          <div class="row g8 mt12">
            <select class="input grow" id="me-slot" aria-label="Reminder time">${SLOTS.map((t) => html`<option value="${t}" ${t === slot ? html`selected` : ''}>${fmtTime(t)}</option>`)}</select>
            <button class="btn pri" data-act="remind">${icon('bell')} Add</button>
          </div>
          <p class="xs dim mt12">Opens Safari with a calendar file. Tap "Add All". No luck? In the Reminders app, add "BEAST workout" and set it to repeat daily.</p>
        </div>

        <div class="pl-sec">Your data <span>${backupAge == null ? 'never backed up' : backupAge === 0 ? 'backed up today' : `backed up ${backupAge} days ago`}</span></div>
        <div class="list">
          ${act('export', 'download', '', 'Back up now', 'Saves one file. Keep it in Files or iCloud Drive.')}
          ${act('import', 'upload', 'sky', 'Restore from a backup', 'Replaces everything on this phone with the file')}
          ${act('snaps', 'refresh', 'violet', 'Go back a few days', 'The app keeps a copy of each of the last 7 days')}
        </div>
        <p class="xs dim mt8 me-note" id="me-store">Everything stays on this phone. There is no account and no server, so the backup file is your safety net.</p>

        <div class="pl-sec">Health and equipment</div>
        <div class="list">
          ${nav('welcome?edit=health', 'heart', 'rose', 'Health questions', healthLine)}
          ${nav('welcome?edit=gear', 'sliders', 'gray', 'Equipment and safety checks', `Door frame: ${s.program.flags.doorframe_ok ? 'passed' : 'not used'}`)}
          ${nav('guide/help', 'sos', 'rose', 'Stop and get help', 'When to stop a session and when to call 911')}
        </div>

        <div class="pl-sec">Setup code</div>
        <div class="list">
          ${s.local ? act('local', 'lock', 'gray', s.local.place ? `Local tips for ${s.local.place}` : 'Local tips loaded', 'From your setup code. Stored only on this phone. Tap to remove.') : ''}
          ${act('code', 'spark', 'gray', s.local ? 'Use another setup code' : 'Enter a setup code', 'Adds local tips and your weather location in one paste')}
        </div>

        <div class="pl-sec">About</div>
        <div class="list">
          ${nav('guide', 'book', 'gray', 'Guide', 'How the program works, and why')}
          ${act('update', 'refresh', 'gray', 'Check for updates', html`Version <span id="me-ver">...</span>`)}
          ${isStandalone() ? '' : nav('install', 'phone', 'gray', 'Install on the Home Screen', 'Full screen, offline, safer storage')}
          ${act('reset', 'trash', 'rose', 'Erase everything', 'Deletes all data on this phone')}
        </div>
        <p class="xs dim mt16 me-note">BEAST gives general fitness and nutrition guidance. It is not medical advice. Stop any exercise that causes sharp pain, chest pain or dizziness, and see a doctor.</p>`,
    );
    haptics(ctx.root);

    appVersion().then((v) => {
      const n = $('#me-ver', ctx.root);
      if (alive && n) n.textContent = v || 'not cached yet';
    });
    protectStorage().then((ok) => {
      const n = $('#me-store', ctx.root);
      if (alive && n && ok) n.textContent += ' iOS has marked this data as protected.';
    });

    /* ------------------------------------------------------- actions */

    async function doExport() {
      const text = store.exportText();
      const name = `beast-backup-${dayKey()}.json`;
      const res = await exportFile(text, name);
      if (res === 'cancelled') return;
      if (res === 'manual') {
        openSheet({
          title: 'Copy your backup',
          body: html`<p class="muted sm">Sharing a file is not available here. Copy the text and paste it into a note or a file.</p>
            <textarea class="input mt12" rows="6" readonly id="me-bk"></textarea>
            <button class="btn pri block mt12" data-act="copy">${icon('download')} Copy</button>`,
          onMount(body, close) {
            $('#me-bk', body).value = text;
            on(body, 'click', {
              copy: async () => {
                const ok = await copyText(text);
                toast(ok ? 'Copied' : 'Select the text and copy it');
                if (ok) {
                  store.update((x) => (x.meta.lastBackup = dayKey()));
                  close();
                  ctx.refresh();
                }
              },
            });
          },
        });
        return;
      }
      store.update((x) => (x.meta.lastBackup = dayKey()));
      toast(res === 'shared' ? 'Backup saved' : 'Backup downloaded');
      ctx.refresh();
    }

    function doImport() {
      const picker = $('#import-file');
      picker.onchange = async () => {
        picker.onchange = null;
        let text;
        try {
          text = await readPickedFile(picker);
        } catch {
          return toast('That file could not be read. If it is in iCloud, open it once in Files first.');
        }
        if (!text) return;
        let when = '';
        try {
          const obj = JSON.parse(text);
          if (obj.exportedAt) when = ` from ${fmtDay(dayKey(new Date(obj.exportedAt)), { year: true, dow: false })}`;
        } catch {
          return toast('That file is not a BEAST backup.');
        }
        if (!(await confirmSheet({ title: 'Restore this backup?', text: `Everything on this phone is replaced with the backup${when}.`, yes: 'Restore', no: 'Cancel', danger: true }))) return;
        try {
          store.importText(text);
          toast('Backup restored');
          ctx.go('', { replace: true });
        } catch {
          toast('That file is not a BEAST backup.');
        }
      };
      picker.click();
    }

    async function snapshots() {
      const days = (await store.snapshotDays()).reverse();
      openSheet({
        title: 'Go back a few days',
        body: days.length
          ? html`<p class="muted sm">Pick a day to bring back the app exactly as it was that evening. Back up first if you are unsure.</p>
              <div class="list mt12">${days.map((d) => html`<button class="item" data-act="snap" data-d="${d}"><div class="grow"><div class="t">${fmtDay(d, { year: true })}</div><div class="s">${d === dayKey() ? 'Earlier today' : `${diffDays(d, dayKey())} days ago`}</div></div>${icon('right', 'chev')}</button>`)}</div>`
          : html`<p class="muted">No daily copies yet. They appear after the first day of use.</p>`,
        onMount(body, close) {
          on(body, 'click', {
            snap: async (t) => {
              if (!(await confirmSheet({ title: `Restore ${fmtDay(t.dataset.d)}?`, text: 'Everything logged after that day is removed.', yes: 'Restore', no: 'Cancel', danger: true }))) return;
              try {
                const doc = await store.loadSnapshot(t.dataset.d);
                store.importText(doc);
                close();
                toast('Restored');
                ctx.go('', { replace: true });
              } catch {
                toast('That copy could not be read.');
              }
            },
          });
        },
      });
    }

    function placeSheet() {
      openSheet({
        title: 'Weather location',
        body: html`<button class="btn block" data-act="here">${icon('target')} Use where I am now</button>
          <div class="pl-sec">Or search</div>
          <div class="row g8"><input class="input grow" id="me-q" placeholder="Town or city" autocapitalize="words" autocomplete="off" enterkeyhint="search" /><button class="btn pri" data-act="find">${icon('search')}</button></div>
          <div id="me-res" class="mt12"></div>`,
        onMount(body, close) {
          const res = $('#me-res', body);
          const pick = (place, lat, lon) => {
            store.update((x) => Object.assign(x.settings, { weather: true, place, lat: roundPos(lat), lon: roundPos(lon) }));
            close();
            getWeather(store.state.settings, { force: true }).finally(() => alive && ctx.refresh());
          };
          const find = async () => {
            const q = $('#me-q', body).value.trim();
            if (q.length < 2) return;
            mount(res, html`<p class="muted sm">Searching...</p>`);
            try {
              const list = await findPlaces(q);
              mount(res, list.length ? html`<div class="list">${list.map((x, i) => html`<button class="item" data-act="res" data-i="${i}"><div class="grow"><div class="t">${x.name}</div><div class="s">${[x.region, x.country].filter(Boolean).join(', ')}</div></div></button>`)}</div>` : html`<p class="muted sm">Nothing found. Try the nearest larger town.</p>`);
              res.onclick = (e) => {
                const t = e.target.closest('[data-act="res"]');
                if (!t) return;
                const x = list[+t.dataset.i];
                pick([x.name, x.region].filter(Boolean).join(', '), x.lat, x.lon);
              };
            } catch {
              mount(res, html`<p class="muted sm">The search needs an internet connection.</p>`);
            }
          };
          on(body, 'click', {
            find,
            here: () => {
              if (!navigator.geolocation) return toast('Location is not available here.');
              mount(res, html`<p class="muted sm">Asking iOS for your location...</p>`);
              navigator.geolocation.getCurrentPosition(
                (pos) => pick('My location', pos.coords.latitude, pos.coords.longitude),
                () => mount(res, html`<p class="muted sm">No location. Search for your town instead.</p>`),
                { enableHighAccuracy: false, timeout: 15000, maximumAge: 3600e3 },
              );
            },
          });
          $('#me-q', body).addEventListener('keydown', (e) => {
            if (e.key === 'Enter') find();
          });
        },
      });
    }

    function codeSheet() {
      openSheet({
        title: 'Setup code',
        body: html`<p class="muted sm">Paste the code that starts with BEAST1. It can hold local tips (nearby stores, walking spots) and a weather location. Your profile and your logs are not changed.</p>
          <textarea class="input mt12" id="me-code" rows="4" placeholder="BEAST1...." autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></textarea>
          <p class="ob-err" id="me-code-err" hidden>That does not look like a setup code. Copy all of it and try again.</p>
          <button class="btn pri block mt12" data-act="apply">Use this code</button>`,
        onMount(body, close) {
          on(body, 'click', {
            apply: () => {
              const data = readSetupCode($('#me-code', body).value);
              if (!data) {
                $('#me-code-err', body).hidden = false;
                return;
              }
              store.update((x) => {
                if (data.local && typeof data.local === 'object') x.local = data.local;
                const w = data.settings || {};
                if (typeof w.lat === 'number' && typeof w.lon === 'number') Object.assign(x.settings, { weather: w.weather !== false, place: String(w.place || ''), lat: roundPos(w.lat), lon: roundPos(w.lon) });
              });
              close();
              toast('Setup code applied');
              ctx.refresh();
            },
          });
        },
      });
    }

    function remind() {
      const t = $('#me-slot', ctx.root).value;
      store.update((x) => (x.meta.remindAt = t), { silent: true });
      const url = new URL(`./cal/${t.replace(':', '')}.ics`, location.href).href;
      if (isIOS() && isStandalone()) {
        openSheet({
          title: 'Add to Calendar',
          body: html`<p class="muted sm">Safari opens with the event for ${fmtTime(t)}. Tap "Add All", then come back here.</p>
            <button class="btn pri block mt16" data-act="open">Open in Safari</button>
            <p class="xs dim mt16">Nothing happened? Copy the address and paste it into Safari.</p>
            <div class="row g8 mt8"><input class="input grow" readonly value="${url}" style="font-size:16px" /><button class="btn" data-act="copy">Copy</button></div>`,
          onMount(body) {
            on(body, 'click', {
              open: () => openInSafari(url),
              copy: async () => toast((await copyText(url)) ? 'Copied' : 'Select the address and copy it'),
            });
          },
        });
      } else location.href = url;
    }

    const off = on(ctx.root, 'click', {
      nav: (t) => ctx.go(t.dataset.to),
      test: () => {
        unlockAudio();
        beep('go');
        say('Sound works. Three, two, one, go.');
        toast(set.sound || set.voice ? 'Playing the test sound' : 'Sound and voice are both off');
      },
      units: (t) => {
        store.update((x) => {
          x.profile.units = t.dataset.v;
          x.profile.weightUnit = '';
        });
        ctx.refresh();
      },
      wunit: (t) => {
        store.update((x) => (x.profile.weightUnit = t.dataset.v));
        ctx.refresh();
      },
      place: placeSheet,
      remind,
      export: doExport,
      import: doImport,
      snaps: snapshots,
      code: codeSheet,
      local: async () => {
        if (!(await confirmSheet({ title: 'Remove the local tips?', text: 'Nearby stores and walking spots from your setup code are deleted from this phone.', yes: 'Remove', no: 'Keep', danger: true }))) return;
        store.update((x) => (x.local = null));
        ctx.refresh();
      },
      update: async () => {
        try {
          const reg = await navigator.serviceWorker?.getRegistration();
          if (!reg) return toast('Updates work once the app is installed.');
          await reg.update();
          toast(reg.waiting || reg.installing ? 'Update found. It installs when you close the app.' : 'You have the latest version.');
          if (reg.waiting) reg.waiting.postMessage('SKIP_WAITING');
        } catch {
          toast('Could not check. Are you online?');
        }
      },
      reset: async () => {
        if (!(await confirmSheet({ title: 'Erase everything?', text: 'All sessions, weights, food logs and settings on this phone are deleted. This cannot be undone.', yes: 'Erase', no: 'Cancel', danger: true }))) return;
        if (!(await confirmSheet({ title: 'Really erase?', text: 'Last chance. A backup file is the only way back.', yes: 'Yes, erase it all', no: 'Cancel', danger: true }))) return;
        await store.reset();
        ctx.go('welcome', { replace: true });
      },
    });

    const onChange = (e) => {
      const id = e.target.dataset?.set;
      if (!id) return;
      const v = e.target.checked;
      store.update((x) => (x.settings[id] = v));
      if (id === 'weather') {
        if (v && store.state.settings.lat == null) placeSheet();
        ctx.refresh();
      }
      if (id === 'sound' && v) {
        unlockAudio();
        beep('tick');
      }
    };
    ctx.root.addEventListener('change', onChange);

    return () => {
      alive = false;
      off();
      ctx.root.removeEventListener('change', onChange);
    };
  },
};
