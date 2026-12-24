/* Exercise look-ups: names, coaching content and the animation to draw. */
import { EXERCISES } from '../data/exercises.js';
import { ANIMS } from '../rig/anims.js';

const title = (id) =>
  String(id || '')
    .split('-')
    .map((w, i) => (i ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');

/** Coaching content for an exercise id, or null. */
export const exInfo = (id) => EXERCISES[id] || null;

/** Display name. */
export const exName = (id) => (EXERCISES[id] && EXERCISES[id].name) || title(id);

/** Animation definition for an exercise id (some exercises borrow another one's figure), or null. */
export function exAnim(id) {
  const e = EXERCISES[id];
  return ANIMS[(e && e.anim) || id] || ANIMS[id] || null;
}

/** Up to n short coaching cues. */
export const exCues = (id, n = 3) => ((EXERCISES[id] && EXERCISES[id].cues) || []).slice(0, n);

/** True when the exercise has a page in the library. */
export const hasEx = (id) => !!EXERCISES[id];
