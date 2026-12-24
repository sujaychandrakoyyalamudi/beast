/* Sound, voice, haptics and screen wake lock — all best-effort, and all need a tap first on iPhone.
   Rule for callers: the Start button does everything at once, with no await in between:
     unlockAudio(); beep('go'); say("Let's go"); keepAwake(true); */
import { store } from './store.js';

/* ------------------------------------------------------------------ beeps */

let ctx = null;
let keep = null;

/** Call synchronously inside a tap. settings.loud = audible in Silent Mode too (but it pauses other apps' music). */
export function unlockAudio() {
  const loud = !!store.state.settings.loud;
  try {
    if ('audioSession' in navigator) navigator.audioSession.type = loud ? 'playback' : 'ambient';
  } catch {
    /* not supported */
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    if (!ctx || ctx.state === 'closed') {
      ctx = new AC();
      keep = null;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {}); // "suspended" and WebKit's "interrupted"
    if (!keep) {
      // a silent loop: an idle context gets interrupted when a music app is playing
      keep = ctx.createBufferSource();
      keep.buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      keep.loop = true;
      keep.connect(ctx.destination);
      keep.start();
    }
  } catch {
    ctx = null;
    keep = null;
  }
  return ctx;
}

function tone(freq, delay, len, gain = 0.4, type = 'sine') {
  const t = ctx.currentTime + 0.01 + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.setValueAtTime(gain, t + Math.max(0.02, len - 0.05));
  g.gain.linearRampToValueAtTime(0, t + len);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + len + 0.03);
}

const SOUNDS = {
  tick: () => tone(880, 0, 0.11, 0.34),
  go: () => {
    tone(1320, 0, 0.36, 0.42);
    tone(1980, 0, 0.3, 0.12);
  },
  half: () => tone(990, 0, 0.09, 0.26, 'triangle'),
  done: () => {
    tone(784, 0, 0.15, 0.4);
    tone(1047, 0.14, 0.28, 0.4);
  },
  rest: () => {
    tone(659, 0, 0.16, 0.34);
    tone(523, 0.16, 0.28, 0.34);
  },
  win: () => {
    [523, 659, 784, 1047].forEach((fq, i) => tone(fq, i * 0.11, 0.3, 0.36));
    tone(1319, 0.44, 0.6, 0.3);
  },
};

export function beep(name = 'tick') {
  if (!store.state.settings.sound || !ctx) return;
  try {
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    (SOUNDS[name] || SOUNDS.tick)();
  } catch {
    /* ignore */
  }
}

/** After returning to the app: true if the audio clock is really moving. If false, rebuild inside the next tap. */
export async function audioAlive() {
  if (!ctx || ctx.state !== 'running') return false;
  const t = ctx.currentTime;
  await new Promise((r) => setTimeout(r, 250));
  return !!ctx && ctx.currentTime > t;
}

export function resetAudio() {
  try {
    ctx?.close();
  } catch {
    /* ignore */
  }
  ctx = null;
  keep = null;
}

/** Stop the keep-alive loop when a workout ends. */
export function stopAudio() {
  try {
    keep?.stop();
  } catch {
    /* ignore */
  }
  keep = null;
  try {
    ctx?.suspend().catch(() => {});
  } catch {
    /* ignore */
  }
}

/* ------------------------------------------------------------------ voice */

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i;
let voice = null;
let lastUtterance = null;
let saySeq = 0;

function pickVoice() {
  try {
    const us = (synth?.getVoices() || []).filter((v) => v.lang.replace('_', '-') === 'en-US');
    voice = us.find((v) => v.name.includes('Samantha')) || us.find((v) => !NOVELTY.test(v.name)) || us[0] || null;
  } catch {
    voice = null;
  }
  return voice;
}
if (synth) {
  pickVoice();
  synth.addEventListener?.('voiceschanged', () => pickVoice());
}

/** Spoken cue. The FIRST call must happen inside a tap, otherwise iOS drops every later call silently. */
export function say(text) {
  if (!store.state.settings.voice || !synth || !text) return;
  const seq = ++saySeq;
  const go = (retry) => {
    if (seq !== saySeq) return; // a newer cue replaced this one
    try {
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'en-US';
      if (voice) u.voice = voice;
      u.rate = 1.02;
      let started = false;
      u.onstart = () => {
        started = true;
      };
      lastUtterance = u; // keep a reference so it is not garbage collected mid-speech
      if (synth.paused) synth.resume();
      synth.speak(u);
      setTimeout(() => {
        // watchdog for a stuck synthesizer
        if (started || lastUtterance !== u) return;
        synth.cancel();
        if (retry) setTimeout(() => go(false), 120);
      }, 1500);
    } catch {
      /* ignore */
    }
  };
  if (synth.speaking || synth.pending) {
    synth.cancel(); // never cancel() + speak() back to back on older iOS
    setTimeout(() => go(true), 120);
  } else go(true);
}

export function hush() {
  saySeq++;
  try {
    synth?.cancel();
  } catch {
    /* ignore */
  }
}

if (typeof document !== 'undefined' && synth) {
  document.addEventListener('visibilitychange', () => {
    try {
      if (document.visibilityState === 'hidden') synth.cancel();
      else synth.resume();
    } catch {
      /* ignore */
    }
  });
}

/* ---------------------------------------------------------------- haptics */

/** Give an element a light system tick on every tap (recent iOS: a real finger on a native switch control).
    The element still receives its click exactly once. Returns false where unsupported. */
export function addHaptic(el) {
  try {
    const sw = document.createElement('input');
    sw.type = 'checkbox';
    if (!('switch' in sw) || el.querySelector(':scope > [data-haptic]')) return false;
    sw.setAttribute('switch', '');
    sw.tabIndex = -1;
    sw.style.cssText = 'position:absolute;margin:0;width:1px;height:1px;visibility:hidden';
    sw.addEventListener('click', (e) => e.stopPropagation()); // the label's synthetic click must not fire el twice
    const label = document.createElement('label');
    label.dataset.haptic = '';
    label.setAttribute('aria-hidden', 'true');
    label.style.cssText = 'position:absolute;inset:0;touch-action:manipulation;-webkit-tap-highlight-color:transparent';
    label.append(sw);
    if (!/relative|absolute|fixed|sticky/.test(getComputedStyle(el).position)) el.style.position = 'relative';
    el.append(label);
    return true;
  } catch {
    return false;
  }
}

/** Add haptic ticks to every [data-hap] element under root. */
export function haptics(root) {
  if (store.state.settings.haptics === false) return;
  for (const n of root.querySelectorAll('[data-hap]')) addHaptic(n);
}

/* ------------------------------------------------------------- wake lock */

let sentinel = null;
let wantAwake = false;

/** First call must be made in a tap, with no await before it. Resolves true if the screen will stay on. */
export async function keepAwake(on) {
  wantAwake = on;
  if (!on) {
    const s = sentinel;
    sentinel = null;
    await s?.release().catch(() => {});
    return false;
  }
  if (!('wakeLock' in navigator)) return false;
  if (sentinel) return true;
  try {
    const s = await navigator.wakeLock.request('screen');
    if (!wantAwake) {
      s.release().catch(() => {});
      return false;
    }
    sentinel = s;
    s.addEventListener('release', () => {
      if (sentinel === s) sentinel = null;
    });
    return true;
  } catch {
    return false;
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (wantAwake && document.visibilityState === 'visible') keepAwake(true);
  });
}

/* ------------------------------------------------------------------ timer */

/** Countdown based on wall-clock end times, so it is still right after the phone was locked. */
export class Countdown {
  constructor(seconds) {
    this.total = seconds * 1000;
    this.left = this.total;
    this.endsAt = 0;
  }
  start() {
    if (!this.endsAt) this.endsAt = Date.now() + this.left;
    return this;
  }
  pause() {
    if (this.endsAt) {
      this.left = this.remaining();
      this.endsAt = 0;
    }
    return this;
  }
  add(seconds) {
    if (this.endsAt) this.endsAt += seconds * 1000;
    else this.left += seconds * 1000;
    this.total += seconds * 1000;
    return this;
  }
  get running() {
    return !!this.endsAt;
  }
  /** milliseconds left */
  remaining() {
    return this.endsAt ? Math.max(0, this.endsAt - Date.now()) : this.left;
  }
}
