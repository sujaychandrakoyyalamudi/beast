// tools/make-cal.mjs — writes the reminder calendar files (cal/HHMM.ics), one per half hour.
// Run once, or again after changing the wording:  node tools/make-cal.mjs
// The files are public and generic: one repeating daily event with an alert at that time.
import { mkdirSync, writeFileSync } from 'node:fs';
import { makeICS } from '../js/core/device.js';

mkdirSync(new URL('../cal/', import.meta.url), { recursive: true });
const from = new Date(2026, 0, 1, 0, 0, 0); // fixed start so the files do not change on every run
let n = 0;
for (let m = 5 * 60; m <= 22 * 60 + 30; m += 30) {
  const hour = Math.floor(m / 60);
  const minute = m % 60;
  const id = `${String(hour).padStart(2, '0')}${String(minute).padStart(2, '0')}`;
  const text = makeICS([{ id: `daily-${id}`, title: 'BEAST: today\'s session', notes: 'Open BEAST for today\'s plan. Ten minutes still counts.', hour, minute, minutes: 30 }], { from });
  writeFileSync(new URL(`../cal/${id}.ics`, import.meta.url), text.replace(/DTSTAMP:\d{8}T\d{6}Z/, 'DTSTAMP:20260101T000000Z'));
  n++;
}
console.log(`${n} calendar files written to cal/`);
