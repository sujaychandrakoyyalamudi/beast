/* Exercise animations for the BEAST rig.
   Every animation is a short loop of keyframes. A keyframe is { p: pose, t: seconds
   to move INTO this pose, hold: seconds to stay there, label, cue, hop }.
   Pose: { hip:[x,y], lean (deg from vertical, + = toward facing) or chest:[x,y] (direction),
           bend (spine flexion, deg), neck, armR/armL, legR/legL }
   R is the near side in side view and screen-right in front view.
   Limb specs: {to:[x,y]} absolute IK target · {a,r} polar from the joint (deg, reach 0..1)
               · {ua,fa} / {ta,sa} explicit FK angles.  Optional: bend (-1..1), hand / foot (deg). */
import { D } from './rig.js';

const RAD = Math.PI / 180;
const H = 49; // standing hip height
const A = D.ankleH; // flat-foot ankle height
const TOE = 9.6; // ankle height when up on the toes (foot ≈ -100°)
const LEG = D.thigh + D.shin;
const BODY = LEG + D.torso;
const T = D.torso;

const P = (base, o) => ({ ...base, ...o });
const dv = (deg, len = 1) => [Math.cos(deg * RAD) * len, Math.sin(deg * RAD) * len];
const add = (p, v) => [p[0] + v[0], p[1] + v[1]];
const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD;
const chord = (beta) => {
  const b = Math.abs(beta) * RAD;
  return b < 1e-4 ? T : (T * Math.sin(b / 2)) / (b / 2);
};

/* A rigid straight body pivoting on a point (ankles or knees) with the shoulders at a given height.
   sign +1: shoulders toward +x, -1: toward -x. */
function lineBody(pivot, len, shoulderY, sign = 1) {
  const dy = shoulderY - pivot[1];
  const dx = sign * Math.sqrt(len * len - dy * dy);
  const sh = [pivot[0] + dx, shoulderY];
  return { sh, hip: [sh[0] - (dx / len) * T, sh[1] - (dy / len) * T], lean: 90 - Math.atan2(dy, dx) / RAD };
}
/* Straight body leaning phi degrees from vertical about the ankles. */
const leanBody = (phi, ankle = [0, A]) => ({ hip: add(ankle, dv(90 - phi, LEG - 0.25)), lean: phi });
/* Spine curl with the pelvis fixed (lower-spine tangent = baseAng). */
const curlFromHip = (hip, baseAng, beta) => ({ hip, lean: 90 - (baseAng - beta / 2), bend: beta });
/* Spine curl with the chest fixed (upper-spine tangent = topAng). */
const curlFromChest = (chest, topAng, beta) => {
  const thc = topAng + beta / 2;
  return { hip: add(chest, dv(thc + 180, chord(beta))), lean: 90 - thc, bend: beta };
};

/* ---- base positions ---- */
const stand = (o) =>
  P({ hip: [0, H], lean: 2, armR: { a: -86, r: 0.985 }, armL: { a: -86, r: 0.985 }, legR: { to: [0, A] }, legL: { to: [0, A] } }, o);

const PLANK_DX = Math.sqrt(BODY * BODY - (31.5 - TOE) * (31.5 - TOE));
/* A pressing arm with the hand planted. Bent elbows point partly toward the camera, so the arm is
   foreshortened as the chest lowers: the elbow stays above the hand instead of dropping to the floor. */
const pressArm = (hx, shoulderY) => {
  const k = Math.min(1, Math.max(0, (shoulderY - 10.5) / 16));
  return { to: [hx, 2.4], hand: 0, s1: 0.6 + 0.4 * k, s2: 0.95 + 0.05 * k };
};
/* High plank / push-up family: toes planted, hands planted under the shoulders. */
const plank = (shoulderY, o, toeX = -50) => {
  const toes = [toeX, TOE];
  const b = lineBody(toes, BODY, shoulderY);
  const hx = toeX + PLANK_DX - 0.6;
  return P(
    { hip: b.hip, lean: b.lean, neck: -8, armR: pressArm(hx, shoulderY), armL: pressArm(hx, shoulderY), legR: { to: toes, foot: -100 }, legL: { to: toes, foot: -100 } },
    o,
  );
};
const forearmPlank = (shoulderY, o) => {
  const b = lineBody([-50, TOE], BODY, shoulderY);
  return P(
    { hip: b.hip, lean: b.lean, neck: -6, armR: { ua: -90, fa: 0, hand: 0 }, armL: { ua: -90, fa: 0, hand: 0 }, legR: { to: [-50, TOE], foot: -100 }, legL: { to: [-50, TOE], foot: -100 } },
    o,
  );
};
const KNEE = [-28, 4.7];
const KNEE_HX = lineBody(KNEE, D.thigh + T, 31.5).sh[0] - 0.6;
const kneePlank = (shoulderY, o) => {
  const b = lineBody(KNEE, D.thigh + T, shoulderY);
  const ta = ang(b.hip, KNEE);
  return P(
    { hip: b.hip, lean: b.lean, neck: -8, armR: pressArm(KNEE_HX, shoulderY), armL: pressArm(KNEE_HX, shoulderY), legR: { ta, sa: 158, foot: 150 }, legL: { ta, sa: 158, foot: 150 } },
    o,
  );
};

/* Lying on the back, head toward -x, knees bent with feet flat. */
const supine = (o) =>
  P({ hip: [0, 6.5], lean: -91.5, neck: 2, armR: { to: [0.3, 2.6], hand: 0, bend: 1 }, armL: { to: [0.3, 2.6], hand: 0, bend: 1 }, legR: { to: [27, A] }, legL: { to: [27, A] } }, o);
const SUP_CHEST = add([0, 6.5], dv(181.5, T));

/* Lying face down, head toward +x. */
const prone = (o) =>
  P(
    { hip: [0, 6.2], lean: 90, neck: -6, armR: { a: -3, r: 1 }, armL: { a: -3, r: 1 }, legR: { a: 183, r: 1, foot: 184 }, legL: { a: 183, r: 1, foot: 184 } },
    o,
  );

/* Hands and knees. */
const quad = (o) =>
  P(
    { hip: [0, 27.7], chest: [29, 31], neck: -4, armR: { to: [28.4, 2.4], hand: 0 }, armL: { to: [28.4, 2.4], hand: 0 }, legR: { ta: -90, sa: 180, foot: 181 }, legL: { ta: -90, sa: 180, foot: 181 } },
    o,
  );

/* Sitting on a chair whose seat spans x -12..9 (back at -12). */
const seated = (o) =>
  P({ hip: [-5.5, 29.3], lean: 1, armR: { ua: -84, fa: -22 }, armL: { ua: -84, fa: -22 }, legR: { to: [17, A] }, legL: { to: [17, A] } }, o);
const SEAT = { t: 'chair', x: 9, dir: -1 };

const squatBottom = (o) =>
  P({ hip: [-12.5, 24.6], lean: 38, neck: -22, armR: { a: -6, r: 0.97 }, armL: { a: -6, r: 0.97 }, legR: { to: [0, A] }, legL: { to: [0, A] } }, o);
const deepSquat = (o) =>
  P({ hip: [-13, 14], lean: 24, neck: -14, armR: { to: [5, 29], bend: -1 }, armL: { to: [5, 29], bend: -1 }, legR: { to: [0, A] }, legL: { to: [0, A] } }, o);

const MAT = (x0 = -62, x1 = 46) => ({ t: 'mat', x0, x1 });

/* ---- a few solved setups reused below ---- */
const PIKE_TOP = { hip: [-20.5, 53], lean: 150.6, neck: 0, armR: { to: [8, 2.4], hand: 0 }, armL: { to: [8, 2.4], hand: 0 }, legR: { to: [-30, TOE], foot: -100 }, legL: { to: [-30, TOE], foot: -100 } };
const BRIDGE_UP = { hip: [-4.3, 21], lean: -121.6, neck: 31 };
const ROW_HEEL = [45, 3.6];
const rowBody = (y) => lineBody(ROW_HEEL, BODY, y, -1);
const RP_HEEL = [48, 3.6];
const HT_PIVOT = [-25.5, 26.5];
const hipThrust = (hy, neck) => {
  const th = Math.asin((hy - HT_PIVOT[1]) / T) / RAD;
  const hip = add(HT_PIVOT, dv(th, T));
  return { hip, lean: 90 - (th + 180), neck, armR: { to: [hip[0] - 5, hip[1] + 8] }, armL: { to: [hip[0] - 5, hip[1] + 8] }, legR: { to: [26, A] }, legL: { to: [26, A] } };
};
const crunchUp = curlFromHip([0, 6.5], 181.5, 44);
const revCrunch = curlFromChest(SUP_CHEST, 181.5, 40);
const cobraUp = curlFromHip([0, 6.2], 0, -50);

export const ANIMS = {
  /* ================================================================ PUSH */
  'wall-pushup': {
    view: 'side',
    hl: ['chest', 'triceps', 'shoulders'],
    props: [{ t: 'wall', x: 45 }],
    frames: [
      { p: P(leanBody(12), { neck: -4, armR: { to: [42.5, 74], hand: 90 }, armL: { to: [42.5, 74], hand: 90 }, legR: { to: [0, A] }, legL: { to: [0, A] } }), t: 1.0, hold: 0.3, label: 'Arms long, body straight', cue: 'Push the wall away' },
      { p: P(leanBody(27), { neck: -8, armR: { to: [42.5, 74], hand: 90, s1: 0.6, s2: 0.95 }, armL: { to: [42.5, 74], hand: 90, s1: 0.6, s2: 0.95 }, legR: { to: [0, A] }, legL: { to: [0, A] } }), t: 1.6, hold: 0.2, label: 'Chest toward the wall', cue: 'Lean in as one plank' },
    ],
  },

  'incline-pushup': {
    view: 'side',
    hl: ['chest', 'triceps', 'shoulders'],
    props: [{ t: 'box', x0: 10, x1: 62, h: 23, soft: true }],
    frames: [
      { p: plank(54, { armR: { to: [15, 25.5], hand: 0 }, armL: { to: [15, 25.5], hand: 0 }, neck: -6 }), t: 1.0, hold: 0.3, label: 'Hands on the edge, body straight', cue: 'Press back to straight arms' },
      { p: plank(33.5, { armR: { to: [15, 25.5], hand: 0, s1: 0.6, s2: 0.95 }, armL: { to: [15, 25.5], hand: 0, s1: 0.6, s2: 0.95 }, neck: -10 }), t: 1.7, hold: 0.2, label: 'Chest to the edge', cue: 'Elbows about 45° from your ribs' },
    ],
  },

  'knee-pushup': {
    view: 'side',
    hl: ['chest', 'triceps', 'shoulders'],
    props: [MAT(-56, 44)],
    frames: [
      { p: kneePlank(31.5), t: 1.0, hold: 0.3, label: 'Straight line, knees to shoulders', cue: 'Press the floor away' },
      { p: kneePlank(10.5, { neck: -12 }), t: 1.7, hold: 0.2, label: 'Chest just above the floor', cue: 'Hips and chest move together' },
    ],
  },

  pushup: {
    view: 'side',
    hl: ['chest', 'triceps', 'shoulders'],
    props: [MAT(-62, 44)],
    frames: [
      { p: plank(31.5), t: 1.0, hold: 0.3, label: 'Top: one straight line', cue: 'Press the floor away' },
      { p: plank(10.5, { neck: -12 }), t: 1.7, hold: 0.2, label: 'Chest just above the floor', cue: 'Lower as one piece' },
    ],
  },

  'negative-pushup': {
    view: 'side',
    hl: ['chest', 'triceps', 'shoulders'],
    props: [MAT(-62, 44)],
    frames: [
      { p: plank(31.5), t: 0.9, hold: 0.5, label: 'Start at the top', cue: 'Reset to the top' },
      { p: plank(10.5, { neck: -12 }), t: 4.0, hold: 0.3, label: 'Lower for a slow 4 count', cue: 'Fight gravity all the way down' },
      { p: kneePlank(10.5, { neck: -12 }), t: 0.5, hold: 0.1, label: 'Knees down', cue: 'Drop the knees' },
      { p: kneePlank(31.5), t: 0.9, hold: 0.2, label: 'Press up from the knees', cue: 'Press up from the knees' },
    ],
  },

  'decline-pushup': {
    view: 'side',
    hl: ['chest', 'shoulders', 'triceps'],
    props: [{ t: 'box', x0: -68, x1: -40, h: 23 }],
    frames: (() => {
      const toes = [-50, 23 + TOE];
      const mk = (y, neck) => {
        const b = lineBody(toes, BODY, y);
        const arm = { to: [21.2, 2.4], hand: 0, s1: y < 20 ? 0.6 : 1, s2: y < 20 ? 0.94 : 1 };
        return { hip: b.hip, lean: b.lean, neck, armR: arm, armL: arm, legR: { to: toes, foot: -100 }, legL: { to: toes, foot: -100 } };
      };
      return [
        { p: mk(31.5, -8), t: 1.0, hold: 0.3, label: 'Feet up, body straight', cue: 'Press the floor away' },
        { p: mk(13.5, -20), t: 1.8, hold: 0.2, label: 'Lower your chest', cue: 'Keep your hips from sagging' },
      ];
    })(),
  },

  'pike-hold': {
    view: 'side',
    hl: ['shoulders', 'triceps'],
    props: [MAT(-42, 24)],
    frames: [{ p: PIKE_TOP, label: 'Hips high, arms by your ears', cue: 'Push the floor away, hips to the sky' }],
  },

  'pike-pushup': {
    view: 'side',
    hl: ['shoulders', 'triceps'],
    props: [MAT(-42, 24)],
    frames: [
      { p: PIKE_TOP, t: 1.0, hold: 0.3, label: 'Hips high, arms straight', cue: 'Press back up to the pike' },
      { p: P(PIKE_TOP, { hip: [0.7, 43.9], lean: 150.4, neck: 0, armR: { to: [8, 2.4], hand: 0, bend: -0.85 }, armL: { to: [8, 2.4], hand: 0, bend: -0.85 } }), t: 1.7, hold: 0.2, label: 'Head toward the floor, ahead of your hands', cue: 'Elbows back, stop just above the floor' },
    ],
  },

  'chair-dip': {
    view: 'side',
    hl: ['triceps', 'shoulders', 'chest'],
    props: [{ t: 'chair', x: -2, dir: -1 }],
    frames: [
      { p: { hip: [2, 26], chest: [-4, 54.4], neck: 8, armR: { to: [-4, 25.5], hand: 0 }, armL: { to: [-4, 25.5], hand: 0 }, legR: { to: [25, A] }, legL: { to: [25, A] } }, t: 1.0, hold: 0.3, label: 'Arms straight, hips just off the seat', cue: 'Press up without shrugging' },
      { p: { hip: [3, 14.5], chest: [-3, 43], neck: 8, armR: { to: [-4, 25.5], hand: 0 }, armL: { to: [-4, 25.5], hand: 0 }, legR: { to: [25, A] }, legL: { to: [25, A] } }, t: 1.6, hold: 0.2, label: 'Elbows to about 90°', cue: 'Elbows straight back, stop at 90°' },
    ],
  },

  'plank-to-pushup': {
    view: 'side',
    hl: ['triceps', 'shoulders', 'abs'],
    props: [MAT(-62, 46)],
    frames: [
      { p: forearmPlank(18.9), t: 0.7, hold: 0.25, label: 'Forearm plank', cue: 'Back down to the forearms' },
      { p: P(plank(19.6), { armL: { ua: -90, fa: 0, hand: 0 } }), t: 0.7, hold: 0.05, label: 'Plant one hand', cue: 'One hand, then the other' },
      { p: plank(31.5), t: 0.7, hold: 0.25, label: 'High plank', cue: 'Hips stay square' },
      { p: P(plank(19.6), { armR: { ua: -90, fa: 0, hand: 0 } }), t: 0.7, hold: 0.05, label: 'Lower one forearm', cue: 'Control it down' },
    ],
  },

  /* ================================================================ PULL */
  superman: {
    view: 'side',
    hl: ['lowerBack', 'glutes', 'upperBack'],
    props: [MAT(-56, 66)],
    frames: [
      { p: prone(), t: 1.3, hold: 0.4, label: 'Lie long, arms overhead', cue: 'Lower slowly' },
      { p: prone({ lean: 84, bend: -22, neck: -10, armR: { a: 14, r: 1 }, armL: { a: 14, r: 1 }, legR: { a: 170, r: 1, foot: 172 }, legL: { a: 170, r: 1, foot: 172 } }), t: 1.1, hold: 1.0, label: 'Lift chest, arms and legs', cue: 'Reach long, squeeze glutes' },
    ],
  },

  'superman-pull': {
    view: 'side',
    hl: ['upperBack', 'lowerBack', 'shoulders'],
    props: [MAT(-56, 66)],
    frames: [
      { p: prone({ lean: 84, bend: -20, neck: -8, armR: { a: 12, r: 1, bend: 0.45 }, armL: { a: 12, r: 1, bend: 0.45 } }), t: 1.2, hold: 0.3, label: 'Chest up, arms long', cue: 'Reach forward again' },
      { p: prone({ lean: 82, bend: -25, neck: -8, armR: { to: [25, 13.4], bend: 0.45 }, armL: { to: [25, 13.4], bend: 0.45 } }), t: 1.1, hold: 0.8, label: 'Pull elbows to your ribs', cue: 'Squeeze shoulder blades down and back' },
    ],
  },

  'reverse-snow-angel': {
    view: 'side',
    hl: ['upperBack', 'shoulders', 'lowerBack'],
    props: [MAT(-56, 66)],
    frames: (() => {
      const base = { lean: 86, bend: -14, neck: -6, legR: { a: 181, r: 1, foot: 183 }, legL: { a: 181, r: 1, foot: 183 } };
      const arms = (x, y) => ({ armR: { to: [x, y], bend: 0 }, armL: { to: [x, y], bend: 0 } });
      return [
        { p: prone(P(base, arms(57.7, 13.3))), t: 1.0, hold: 0.3, label: 'Arms overhead, hovering', cue: 'Sweep back overhead' },
        { p: prone(P(base, arms(30, 12.4))), t: 1.0, hold: 0, ease: 'lin', label: 'Sweep wide like a snow angel', cue: 'Thumbs up, arms off the floor' },
        { p: prone(P(base, arms(0.6, 13.2))), t: 1.0, hold: 0.5, ease: 'lin', label: 'Hands to your hips', cue: 'Squeeze shoulder blades together' },
        { p: prone(P(base, arms(30, 12.4))), t: 1.0, hold: 0, ease: 'lin', label: 'Sweep back out', cue: 'Stay lifted' },
      ];
    })(),
  },

  'prone-y-raise': {
    view: 'side',
    hl: ['upperBack', 'shoulders'],
    props: [MAT(-56, 66)],
    frames: [
      { p: prone({ neck: -2 }), t: 1.2, hold: 0.3, label: 'Arms in a Y, forehead down', cue: 'Lower with control' },
      { p: prone({ lean: 88, bend: -8, neck: -4, armR: { a: 15, r: 1 }, armL: { a: 15, r: 1 } }), t: 1.0, hold: 0.9, label: 'Lift your arms, thumbs up', cue: 'Lift from the shoulder blades, not the low back' },
    ],
  },

  'doorframe-row': {
    view: 'side',
    hl: ['upperBack', 'biceps'],
    props: [{ t: 'door', x: 30.6 }],
    frames: (() => {
      const mk = (phi, neck) => P(leanBody(phi, [22, A]), { neck, armR: { to: [28, 70], hand: 90 }, armL: { to: [28, 70], hand: 90 }, legR: { to: [22, A] }, legL: { to: [22, A] } });
      return [
        { p: mk(-17, 4), t: 1.5, hold: 0.3, label: 'Lean back, arms long', cue: 'Lower slowly to straight arms' },
        { p: mk(-4, 2), t: 1.0, hold: 0.5, label: 'Pull your chest to the frame', cue: 'Drive elbows back, squeeze shoulder blades' },
      ];
    })(),
  },

  'table-row': {
    view: 'side',
    hl: ['upperBack', 'biceps'],
    props: [{ t: 'table', x0: -22, x1: 56, h: 38.5 }],
    frames: (() => {
      const mk = (y, neck) => {
        const b = rowBody(y);
        return { hip: b.hip, lean: b.lean, neck, armR: { to: [-20.4, 37.6], hand: 70 }, armL: { to: [-20.4, 37.6], hand: 70 }, legR: { to: ROW_HEEL, foot: 78 }, legL: { to: ROW_HEEL, foot: 78 } };
      };
      return [
        { p: mk(10.5, 0), t: 1.6, hold: 0.3, label: 'Hang with a straight body', cue: 'Lower until arms are straight' },
        { p: mk(30, 6), t: 1.0, hold: 0.5, label: 'Pull your chest to the edge', cue: 'Body stays a plank, elbows to ribs' },
      ];
    })(),
  },

  'backpack-row': {
    view: 'side',
    hl: ['upperBack', 'biceps', 'lowerBack'],
    props: [{ t: 'chair', x: 22, dir: 1 }, { t: 'bag', hand: 'R' }],
    frames: (() => {
      const base = { hip: [-10, 45], lean: 76, neck: -14, armL: { to: [26, 25.6], hand: -15 }, legR: { to: [-2, A] }, legL: { to: [-2, A] } };
      return [
        { p: { ...base, armR: { a: -89, r: 0.985 } }, t: 1.5, hold: 0.3, label: 'Hand on a chair, back flat, arm long', cue: 'Lower slowly' },
        { p: { ...base, armR: { to: [9, 41] } }, t: 1.0, hold: 0.5, label: 'Row the pack to your ribs', cue: 'Elbow brushes your side' },
      ];
    })(),
  },

  'backpack-curl': {
    view: 'side',
    hl: ['biceps', 'forearms'],
    props: [{ t: 'bag' }],
    frames: [
      { p: stand({ armR: { ua: -86, fa: -78 }, armL: { ua: -86, fa: -78 } }), t: 1.6, hold: 0.3, label: 'Arms long, elbows by your ribs', cue: 'Lower slowly all the way' },
      { p: stand({ armR: { ua: -86, fa: 64 }, armL: { ua: -86, fa: 64 } }), t: 1.1, hold: 0.4, label: 'Curl to your chest', cue: 'Elbows stay pinned, no swinging' },
    ],
  },

  'reverse-plank': {
    view: 'side',
    hl: ['glutes', 'hamstrings', 'upperBack', 'shoulders'],
    props: [MAT(-34, 62)],
    frames: (() => {
      const top = lineBody(RP_HEEL, BODY, 31.4, -1);
      const arms = { armR: { to: [-21.5, 2.4], hand: 0 }, armL: { to: [-21.5, 2.4], hand: 0 } };
      return [
        { p: { hip: [3.2, 6.5], lean: -40, neck: 14, ...arms, legR: { to: RP_HEEL, foot: 72 }, legL: { to: RP_HEEL, foot: 72 } }, t: 1.4, hold: 0.4, label: 'Sit tall, hands behind your hips', cue: 'Lower your hips with control' },
        { p: { hip: top.hip, lean: top.lean, neck: 6, ...arms, legR: { to: RP_HEEL, foot: 30 }, legL: { to: RP_HEEL, foot: 30 } }, t: 1.2, hold: 1.2, label: 'Lift hips to a straight line', cue: 'Chest open, squeeze your glutes' },
      ];
    })(),
  },

  'elbow-press': {
    view: 'side',
    hl: ['upperBack', 'shoulders'],
    props: [MAT(-50, 46)],
    frames: [
      { p: supine({ armR: { ua: -4, fa: 90 }, armL: { ua: -4, fa: 90 } }), t: 1.2, hold: 0.3, label: 'Elbows at your sides, forearms up', cue: 'Lower with control' },
      { p: supine({ lean: -84, bend: -9, neck: 0, armR: { ua: -19, fa: 90 }, armL: { ua: -19, fa: 90 } }), t: 1.0, hold: 1.0, label: 'Drive elbows down, chest rises', cue: 'Pinch shoulder blades, lift your upper back' },
    ],
  },

  /* ================================================================ LEGS */
  'chair-squat': {
    view: 'side',
    hl: ['quads', 'glutes'],
    props: [{ t: 'chair', x: -9, dir: -1 }],
    frames: [
      { p: stand({ hip: [5, H], armR: { a: -30, r: 0.92 }, armL: { a: -30, r: 0.92 }, legR: { to: [6, A] }, legL: { to: [6, A] } }), t: 0.9, hold: 0.3, label: 'Stand tall', cue: 'Stand all the way up' },
      { p: { hip: [-13, 31.5], lean: 38, neck: -22, armR: { a: -8, r: 0.97 }, armL: { a: -8, r: 0.97 }, legR: { to: [6, A] }, legL: { to: [6, A] } }, t: 1.4, hold: 0, label: 'Reach hips back to the seat', cue: 'Hips back, find the chair' },
      { p: { hip: [-16, 29.3], lean: 10, neck: -6, armR: { a: -12, r: 0.95 }, armL: { a: -12, r: 0.95 }, legR: { to: [6, A] }, legL: { to: [6, A] } }, t: 0.5, hold: 0.4, label: 'Sit lightly', cue: 'Touch down softly, stay tight' },
      { p: { hip: [-13, 31.5], lean: 40, neck: -22, armR: { a: -8, r: 0.97 }, armL: { a: -8, r: 0.97 }, legR: { to: [6, A] }, legL: { to: [6, A] } }, t: 0.5, hold: 0, label: 'Lean forward and drive up', cue: 'Nose over toes, push the floor' },
    ],
  },

  squat: {
    view: 'side',
    hl: ['quads', 'glutes'],
    frames: [
      { p: stand({ armR: { a: -62, r: 0.95 }, armL: { a: -62, r: 0.95 } }), t: 1.1, hold: 0.35, label: 'Stand tall', cue: 'Drive up through the whole foot' },
      { p: squatBottom(), t: 1.7, hold: 0.25, label: 'Sit back and down', cue: 'Hips back, chest proud' },
    ],
  },

  'pause-squat': {
    view: 'side',
    hl: ['quads', 'glutes'],
    frames: [
      { p: stand({ armR: { a: -62, r: 0.95 }, armL: { a: -62, r: 0.95 } }), t: 1.1, hold: 0.35, label: 'Stand tall', cue: 'Drive up without bouncing' },
      { p: squatBottom(), t: 2.0, hold: 2.0, label: 'Pause at the bottom', cue: 'Hold 2 seconds, stay tight' },
    ],
  },

  'jump-squat': {
    view: 'side',
    hl: ['quads', 'glutes', 'calves'],
    frames: [
      { p: P(squatBottom(), { hip: [-10.5, 28.5], lean: 36, armR: { a: -15, r: 0.95 }, armL: { a: -15, r: 0.95 } }), t: 0.55, hold: 0.1, label: 'Dip to a half squat', cue: 'Load the legs' },
      { p: { hip: [0, 59], lean: 0, armR: { a: -104, r: 0.98 }, armL: { a: -104, r: 0.98 }, legR: { a: -88, r: 1, foot: -55 }, legL: { a: -88, r: 1, foot: -55 } }, t: 0.3, ease: 'o', label: 'Jump tall', cue: 'Explode up' },
      { p: stand({ hip: [-2, 45.5], lean: 12, armR: { a: -66, r: 0.95 }, armL: { a: -66, r: 0.95 } }), t: 0.27, ease: 'i', label: 'Land soft and quiet', cue: 'Land softly, knees bent' },
    ],
  },

  'split-squat': {
    view: 'side',
    hl: ['quads', 'glutes'],
    frames: [
      { p: { hip: [-8, 43], lean: 5, armR: { a: -84, r: 0.92 }, armL: { a: -84, r: 0.92 }, legR: { to: [14, A] }, legL: { to: [-30, TOE], foot: -100 } }, t: 1.0, hold: 0.3, label: 'Long split stance', cue: 'Push through the front heel' },
      { p: { hip: [-8, 28.3], lean: 7, armR: { a: -84, r: 0.9 }, armL: { a: -84, r: 0.9 }, legR: { to: [14, A] }, legL: { to: [-30, TOE], foot: -100 } }, t: 1.6, hold: 0.2, label: 'Back knee toward the floor', cue: 'Drop straight down, torso tall' },
    ],
  },

  'reverse-lunge': {
    view: 'side',
    alt: true,
    hl: ['quads', 'glutes'],
    frames: [
      { p: stand({ armR: { a: -84, r: 0.93 }, armL: { a: -84, r: 0.93 } }), t: 1.0, hold: 0.25, label: 'Stand tall', cue: 'Push through the front heel' },
      { p: { hip: [-22, 28.3], lean: 7, neck: -4, armR: { a: -84, r: 0.9 }, armL: { a: -84, r: 0.9 }, legR: { to: [0, A] }, legL: { to: [-44, TOE], foot: -100 } }, t: 1.3, hold: 0.2, label: 'Step back, both knees to 90°', cue: 'Drop straight down' },
    ],
  },

  'forward-lunge': {
    view: 'side',
    alt: true,
    hl: ['quads', 'glutes'],
    frames: [
      { p: stand({ armR: { a: -84, r: 0.93 }, armL: { a: -84, r: 0.93 } }), t: 0.9, hold: 0.25, label: 'Stand tall', cue: 'Push back to standing' },
      { p: { hip: [9, 45], lean: 4, armR: { a: -84, r: 0.92 }, armL: { a: -84, r: 0.92 }, legR: { to: [24, 11], foot: 12 }, legL: { to: [-0.5, 5], foot: -20 } }, t: 0.45, hold: 0, ease: 'i', label: 'Step forward', cue: 'Long step forward' },
      { p: { hip: [20.5, 28.3], lean: 7, neck: -4, armR: { a: -84, r: 0.9 }, armL: { a: -84, r: 0.9 }, legR: { to: [42.5, A] }, legL: { to: [-1.5, TOE], foot: -100 } }, t: 0.75, hold: 0.25, ease: 'o', label: 'Both knees to 90°', cue: 'Front knee over the ankle' },
      { p: { hip: [9, 44], lean: 4, armR: { a: -84, r: 0.92 }, armL: { a: -84, r: 0.92 }, legR: { to: [22, 9], foot: 5 }, legL: { to: [-0.5, 4.6], foot: -10 } }, t: 0.6, hold: 0, label: 'Drive back', cue: 'Push off the front foot' },
    ],
  },

  'side-lunge': {
    view: 'front',
    alt: true,
    hl: ['quads', 'glutes'],
    frames: (() => {
      // the trailing leg is polar (angle + reach), so it stays straight while the hips travel
      const wide = { hip: [20.7, 44.5], armR: { to: [22.9, 61], bend: 1 }, armL: { to: [18.5, 61], bend: -1 }, legR: { to: [46, A] }, legL: { a: 243.3, r: 0.9987 } };
      return [
        { p: { hip: [0, H], armR: { a: -80, r: 0.96 }, armL: { a: 260, r: 0.96 }, legR: { to: [4.6, A] }, legL: { to: [-4.6, A] } }, t: 0.8, hold: 0.25, label: 'Feet together', cue: 'Stand tall' },
        { p: wide, t: 0.7, label: 'Step wide', cue: 'Toes forward' },
        { p: { hip: [34.7, 33.5], lean: 5, armR: { to: [37.9, 55], bend: 1 }, armL: { to: [33.5, 55], bend: -1 }, legR: { to: [46, A] }, legL: { a: 221.1, r: 1 } }, t: 0.9, hold: 0.3, label: 'Sit into one hip', cue: 'Hips back, other leg long' },
        { p: wide, t: 0.8, label: 'Push back up', cue: 'Push off the bent leg' },
      ];
    })(),
  },

  'bulgarian-split-squat': {
    view: 'side',
    hl: ['quads', 'glutes'],
    props: [{ t: 'box', x0: -58, x1: -32, h: 23 }],
    frames: [
      { p: { hip: [-8, 44.5], lean: 8, armR: { a: -84, r: 0.92 }, armL: { a: -84, r: 0.92 }, legR: { to: [10, A] }, legL: { to: [-37, 26.4], foot: 188 } }, t: 1.0, hold: 0.3, label: 'Back foot on the chair', cue: 'Drive up through the front heel' },
      { p: { hip: [-8, 29], lean: 14, neck: -6, armR: { a: -84, r: 0.9 }, armL: { a: -84, r: 0.9 }, legR: { to: [10, A] }, legL: { to: [-37, 26.4], foot: 188 } }, t: 1.7, hold: 0.2, label: 'Sink straight down', cue: 'Front shin stays tall' },
    ],
  },

  'step-up': {
    view: 'side',
    hl: ['quads', 'glutes'],
    props: [{ t: 'box', x0: 12, x1: 40, h: 16 }],
    frames: [
      { p: { hip: [5, 47], lean: 12, armR: { a: -70, r: 0.9 }, armL: { a: -100, r: 0.92 }, legR: { to: [20, 16 + A], foot: 0 }, legL: { to: [0, A] } }, t: 1.2, hold: 0.2, label: 'One foot on the step', cue: 'Lower slowly, tap the floor' },
      { p: { hip: [20, 16 + H], lean: 3, armR: { a: -96, r: 0.92 }, armL: { a: -72, r: 0.9 }, legR: { to: [20, 16 + A], foot: 0 }, legL: { a: -62, r: 0.62 } }, t: 1.0, hold: 0.35, label: 'Stand tall on top', cue: 'Push through the top heel' },
    ],
  },

  'wall-sit': {
    view: 'side',
    hl: ['quads', 'glutes'],
    props: [{ t: 'wall', x: -7.2, side: -1 }],
    frames: [{ p: { hip: [-0.6, 27.6], lean: 0, neck: 0, armR: { ua: -82, fa: -14 }, armL: { ua: -82, fa: -14 }, legR: { to: [22.4, A] }, legL: { to: [22.4, A] } }, label: 'Back flat, knees at 90°', cue: 'Press your back into the wall, breathe' }],
  },

  'glute-bridge': {
    view: 'side',
    hl: ['glutes', 'hamstrings'],
    props: [MAT(-50, 44)],
    frames: [
      { p: supine(), t: 1.4, hold: 0.3, label: 'Feet flat, knees bent', cue: 'Lower with control' },
      { p: supine(BRIDGE_UP), t: 1.1, hold: 0.9, label: 'Hips up, squeeze', cue: 'Drive through your heels' },
    ],
  },

  'single-leg-glute-bridge': {
    view: 'side',
    hl: ['glutes', 'hamstrings'],
    props: [MAT(-50, 54)],
    frames: [
      { p: supine({ legL: { a: 22, r: 1 } }), t: 1.4, hold: 0.3, label: 'One leg long', cue: 'Lower with control' },
      { p: supine({ ...BRIDGE_UP, legL: { a: 31, r: 1 } }), t: 1.1, hold: 0.9, label: 'Drive hips up on one leg', cue: 'Hips stay level' },
    ],
  },

  'hip-thrust': {
    view: 'side',
    hl: ['glutes', 'hamstrings'],
    props: [{ t: 'box', x0: -56, x1: -24, h: 23, soft: true }],
    frames: [
      { p: hipThrust(10.5, 24), t: 1.4, hold: 0.3, label: 'Upper back on the sofa edge', cue: 'Lower your hips slowly' },
      { p: hipThrust(25, 30), t: 1.0, hold: 0.9, label: 'Hips up to a table-top', cue: 'Chin tucked, squeeze hard' },
    ],
  },

  'hamstring-walkout': {
    view: 'side',
    hl: ['hamstrings', 'glutes'],
    props: [MAT(-50, 58)],
    frames: [
      { p: supine(BRIDGE_UP), t: 0.6, hold: 0.3, label: 'Start in a bridge', cue: 'Hips stay high' },
      { p: supine({ hip: [-3.6, 19.5], lean: -118.2, neck: 28, legR: { to: [35, 3.6], foot: 45 } }), t: 0.6, hold: 0, label: 'Walk one heel out', cue: 'Small steps on your heels' },
      { p: supine({ hip: [-2.05, 16.5], lean: -111.65, neck: 22, legR: { to: [41, 3.6], foot: 55 }, legL: { to: [39.5, 3.6], foot: 55 } }), t: 0.6, hold: 0.4, label: 'Legs almost straight', cue: 'Keep your hips off the floor' },
      { p: supine({ hip: [-3.6, 19.5], lean: -118.2, neck: 28, legR: { to: [41, 3.6], foot: 55 }, legL: { to: [31, A] } }), t: 0.6, hold: 0, label: 'Walk back in', cue: 'Walk the heels back' },
    ],
  },

  'good-morning': {
    view: 'side',
    hl: ['hamstrings', 'glutes', 'lowerBack'],
    frames: [
      { p: stand({ lean: 3, armR: { to: [5.5, 70], bend: -1 }, armL: { to: [5.5, 70], bend: -1 } }), t: 1.1, hold: 0.3, label: 'Stand tall, arms crossed on your chest', cue: 'Squeeze glutes to stand' },
      { p: { hip: [-8, 47], lean: 62, neck: -12, armR: { to: [12.4, 53.3], bend: -1 }, armL: { to: [12.4, 53.3], bend: -1 }, legR: { to: [0, A] }, legL: { to: [0, A] } }, t: 1.7, hold: 0.3, label: 'Hinge: hips back, back flat', cue: 'Push hips back, soft knees' },
    ],
  },

  'single-leg-rdl': {
    view: 'side',
    hl: ['hamstrings', 'glutes'],
    frames: [
      { p: stand({ legL: { to: [-3, 5.5], foot: -18 } }), t: 1.2, hold: 0.3, label: 'Stand on one leg', cue: 'Stand tall, squeeze the glute' },
      { p: { hip: [-4, 47.4], lean: 76, neck: -14, armR: { a: -89, r: 0.99 }, armL: { a: -89, r: 0.99 }, legR: { to: [0, A] }, legL: { a: 170, r: 0.995, foot: 200 } }, t: 1.8, hold: 0.4, label: 'Hinge until your hamstring feels tight', cue: 'Hips square, back leg long' },
    ],
  },

  'calf-raise': {
    view: 'side',
    hl: ['calves'],
    frames: [
      { p: stand({ lean: 1 }), t: 1.4, hold: 0.3, label: 'Stand tall', cue: 'Lower slowly' },
      { p: stand({ hip: [2.4, H + 4.1], lean: 1, legR: { to: [2.4, 8], foot: -32 }, legL: { to: [2.4, 8], foot: -32 } }), t: 0.9, hold: 0.8, label: 'Rise onto your toes', cue: 'Squeeze at the top' },
    ],
  },

  'skater-hop': {
    view: 'front',
    alt: true,
    hl: ['glutes', 'quads', 'calves'],
    frames: [
      { p: { hip: [14, 42], lean: 7, armR: { a: -58, r: 0.8 }, armL: { to: [21, 53], bend: -1 }, legR: { to: [18, A], s1: 0.86, s2: 0.84 }, legL: { ta: -84, sa: -75, s1: 0.95, s2: 0.3 } }, t: 0.5, hold: 0.25, hop: 3.5, label: 'Bound sideways, land on one leg', cue: 'Stick the landing softly' },
    ],
  },

  /* ================================================================ CORE */
  'dead-bug': {
    view: 'side',
    alt: true,
    hl: ['abs'],
    props: [MAT(-62, 52)],
    frames: [
      { p: supine({ neck: 4, armR: { a: 90, r: 1 }, armL: { a: 90, r: 1 }, legR: { ta: 90, sa: 0 }, legL: { ta: 90, sa: 0 } }), t: 1.3, hold: 0.25, label: 'Arms up, knees over hips', cue: 'Low back stays heavy' },
      { p: supine({ neck: 4, armR: { a: 174, r: 1 }, armL: { a: 90, r: 1 }, legR: { ta: 90, sa: 0 }, legL: { a: 4, r: 0.99 } }), t: 1.5, hold: 0.4, label: 'Reach opposite arm and leg', cue: 'Exhale as you reach long' },
    ],
  },

  plank: {
    view: 'side',
    hl: ['abs', 'shoulders'],
    props: [MAT(-62, 46)],
    frames: [{ p: forearmPlank(18.9), label: 'Hold a straight line', cue: 'Squeeze glutes, ribs down' }],
  },

  'high-plank': {
    view: 'side',
    hl: ['abs', 'shoulders'],
    props: [MAT(-62, 44)],
    frames: [{ p: plank(31.5), label: 'Hands under shoulders, body straight', cue: 'Push the floor away, squeeze glutes' }],
  },

  'plank-shoulder-tap': {
    view: 'side',
    alt: true,
    hl: ['abs', 'shoulders', 'obliques'],
    props: [MAT(-62, 44)],
    frames: [
      { p: plank(31.5), t: 0.6, hold: 0.25, label: 'High plank, feet wide', cue: 'Hips stay still' },
      { p: plank(31.5, { armR: { to: [20.3, 29.6], bend: 1, s1: 0.55, s2: 0.5, hand: 110 } }), t: 0.6, hold: 0.3, label: 'Tap the opposite shoulder', cue: "Don't let your hips rock" },
    ],
  },

  'side-plank': {
    view: 'front',
    hl: ['obliques', 'abs', 'shoulders'],
    props: [MAT(-50, 50)],
    frames: [
      { p: { hip: [-2, 20.1], lean: -73.6, neck: 0, armL: { ua: -90, fa: 200, s2: 0.3, hand: 200 }, armR: { to: [-8, 31], bend: 1 }, legL: { to: [40.2, 2.6] }, legR: { to: [42, 8] } }, label: 'Elbow under shoulder, hips lifted', cue: 'Straight line from head to heels' },
    ],
  },

  'bird-dog': {
    view: 'side',
    alt: true,
    hl: ['abs', 'lowerBack', 'glutes'],
    props: [MAT(-56, 66)],
    frames: [
      { p: quad(), t: 1.2, hold: 0.3, label: 'Hands under shoulders, knees under hips', cue: 'Return with control' },
      { p: quad({ armR: { a: 5, r: 0.99 }, legL: { a: 177, r: 0.995, foot: 180 } }), t: 1.3, hold: 0.8, label: 'Reach opposite arm and leg', cue: 'Hips square to the floor' },
    ],
  },

  crunch: {
    view: 'side',
    hl: ['abs'],
    props: [MAT(-50, 44)],
    frames: [
      { p: supine({ armR: { to: [5, 12] }, armL: { to: [5, 12] } }), t: 1.3, hold: 0.25, label: 'Knees bent, hands on thighs', cue: 'Lower slowly' },
      { p: supine({ ...crunchUp, neck: 10, armR: { to: [13, 22] }, armL: { to: [13, 22] } }), t: 1.1, hold: 0.5, label: 'Curl up, slide hands to knees', cue: 'Ribs to hips, chin off your chest' },
    ],
  },

  'reverse-crunch': {
    view: 'side',
    hl: ['abs'],
    props: [MAT(-50, 44)],
    frames: [
      { p: supine({ legR: { ta: 92, sa: 2 }, legL: { ta: 92, sa: 2 } }), t: 1.4, hold: 0.25, label: 'Knees over hips', cue: 'Lower slowly, no swinging' },
      { p: supine({ ...revCrunch, neck: 2, legR: { ta: 128, sa: 28 }, legL: { ta: 128, sa: 28 } }), t: 1.1, hold: 0.5, label: 'Curl hips off the floor', cue: 'Roll your hips up, knees to chest' },
    ],
  },

  'leg-raise': {
    view: 'side',
    hl: ['abs', 'hipFlexors'],
    props: [MAT(-50, 56)],
    frames: [
      { p: supine({ legR: { a: 6, r: 1, foot: 60 }, legL: { a: 6, r: 1, foot: 60 } }), t: 1.8, hold: 0.2, label: 'Legs long, hovering', cue: 'Lower slowly, back stays flat' },
      { p: supine({ legR: { a: 86, r: 1 }, legL: { a: 86, r: 1 } }), t: 1.3, hold: 0.3, label: 'Lift legs to vertical', cue: 'Exhale on the way up' },
    ],
  },

  'flutter-kick': {
    view: 'side',
    alt: true,
    hl: ['abs', 'hipFlexors'],
    props: [MAT(-50, 56)],
    frames: [{ p: supine({ neck: 6, legR: { a: 24, r: 1, foot: 40 }, legL: { a: 8, r: 1, foot: 28 } }), t: 0.3, hold: 0, ease: 'lin', label: 'Small fast kicks, back flat', cue: 'Low back glued to the floor' }],
  },

  'bicycle-crunch': {
    view: 'side',
    alt: true,
    hl: ['abs', 'obliques'],
    props: [MAT(-50, 56)],
    frames: [
      {
        p: supine({ ...curlFromHip([0, 6.5], 181.5, 34), neck: 8, armR: { ua: 96, fa: 208 }, armL: { ua: 96, fa: 208 }, legR: { ta: 112, sa: 14 }, legL: { a: 12, r: 1, foot: 30 } }),
        t: 0.9,
        hold: 0.2,
        label: 'Elbow toward the opposite knee',
        cue: 'Rotate ribs, not just elbows',
      },
    ],
  },

  'hollow-hold': {
    view: 'side',
    hl: ['abs'],
    props: [MAT(-66, 56)],
    frames: [{ p: { hip: [0, 7.4], lean: -90, bend: 30, neck: 8, armR: { a: 162, r: 1 }, armL: { a: 162, r: 1 }, legR: { a: 15, r: 1, foot: 22 }, legL: { a: 15, r: 1, foot: 22 } }, label: 'Low back pressed down, arms and legs long', cue: 'Press your low back into the floor' }],
  },

  'mountain-climber': {
    view: 'side',
    alt: true,
    hl: ['abs', 'shoulders', 'hipFlexors'],
    props: [MAT(-62, 44)],
    frames: [
      { p: plank(32), t: 0.3, hold: 0.02, label: 'Strong high plank', cue: 'Hips level, hands under shoulders' },
      { p: plank(32, { legR: { to: [-11, 9.4], foot: -62 } }), t: 0.3, hold: 0.02, label: 'Drive a knee to your chest', cue: 'Quick feet, quiet hips' },
    ],
  },

  'bear-hold': {
    view: 'side',
    hl: ['abs', 'shoulders', 'quads'],
    props: [MAT(-34, 46)],
    frames: [{ p: { hip: [0, 31], chest: [29, 31.2], neck: -4, armR: { to: [28.6, 2.4], hand: 0 }, armL: { to: [28.6, 2.4], hand: 0 }, legR: { ta: -80, sa: 176, foot: -100 }, legL: { ta: -80, sa: 176, foot: -100 } }, label: 'Knees hover just off the floor', cue: 'Flat back, knees an inch up' }],
  },

  'tuck-up': {
    view: 'side',
    hl: ['abs', 'hipFlexors'],
    props: [MAT(-44, 58)],
    frames: [
      { p: { hip: [0, 7], lean: -62, bend: 14, neck: 10, armR: { a: 6, r: 0.96 }, armL: { a: 6, r: 0.96 }, legR: { a: 12, r: 1, foot: 20 }, legL: { a: 12, r: 1, foot: 20 } }, t: 1.4, hold: 0.25, label: 'Lean back, legs long and hovering', cue: 'Extend slowly' },
      { p: { hip: [0, 7], lean: -26, bend: 24, neck: 6, armR: { a: 0, r: 0.9 }, armL: { a: 0, r: 0.9 }, legR: { ta: 56, sa: -24 }, legL: { ta: 56, sa: -24 } }, t: 1.0, hold: 0.3, label: 'Pull knees to chest', cue: 'Balance on your sit bones' },
    ],
  },

  /* ============================================== WARM-UP / CONDITIONING */
  march: {
    view: 'side',
    alt: true,
    hl: ['hipFlexors', 'quads'],
    frames: [
      { p: stand({ armR: { ua: -88, fa: -70 }, armL: { ua: -88, fa: -70 } }), t: 0.34, hold: 0.04, label: 'Stand tall', cue: 'Stand tall, drive the knee' },
      { p: stand({ armR: { ua: -112, fa: -62 }, armL: { ua: -58, fa: 18 }, legR: { ta: -2, sa: -88 } }), t: 0.36, hold: 0.14, label: 'Knee to hip height, opposite arm up', cue: 'Knee up, opposite arm swings' },
    ],
  },

  'high-knees': {
    view: 'side',
    alt: true,
    hl: ['hipFlexors', 'quads', 'calves'],
    frames: [
      { p: stand({ hip: [0, H + 1.2], lean: 5, armR: { ua: -120, fa: -40 }, armL: { ua: -50, fa: 40 }, legR: { ta: 4, sa: -84 }, legL: { to: [0, 6.2], foot: -24 } }), t: 0.24, hold: 0, hop: 2.4, ease: 'lin', label: 'Run in place, knees high', cue: 'Fast and light on your toes' },
    ],
  },

  'butt-kicks': {
    view: 'side',
    alt: true,
    hl: ['hamstrings', 'calves'],
    frames: [
      { p: stand({ hip: [0, H + 0.8], lean: 6, armR: { ua: -64, fa: 24 }, armL: { ua: -118, fa: -50 }, legR: { ta: -94, sa: 142 }, legL: { to: [0, 6], foot: -22 } }), t: 0.24, hold: 0, hop: 2.0, ease: 'lin', label: 'Jog in place, heels to glutes', cue: 'Quick heels, tall chest' },
    ],
  },

  'jumping-jack': {
    view: 'front',
    hl: ['calves', 'shoulders'],
    frames: [
      { p: { hip: [0, H], armR: { a: -80, r: 0.98 }, armL: { a: 260, r: 0.98 }, legR: { to: [4.6, A] }, legL: { to: [-4.6, A] } }, t: 0.36, hold: 0.03, hop: 2.6, label: 'Feet together, arms down', cue: 'Land softly' },
      { p: { hip: [0, 46.6], armR: { a: 60, r: 0.97 }, armL: { a: 120, r: 0.97 }, legR: { to: [17, A] }, legL: { to: [-17, A] } }, t: 0.36, hold: 0.03, hop: 2.6, label: 'Jump feet wide, arms overhead', cue: 'Stay light on your toes' },
    ],
  },

  'step-jack': {
    view: 'front',
    alt: true,
    hl: ['calves', 'shoulders'],
    frames: [
      { p: { hip: [0, H], armR: { a: -80, r: 0.98 }, armL: { a: 260, r: 0.98 }, legR: { to: [4.6, A] }, legL: { to: [-4.6, A] } }, t: 0.42, hold: 0.04, label: 'Feet together, arms down', cue: 'Step back in' },
      { p: { hip: [7, 47.6], armR: { a: 62, r: 0.97 }, armL: { a: 118, r: 0.97 }, legR: { to: [21, A] }, legL: { to: [-4.6, A] } }, t: 0.42, hold: 0.04, label: 'Step one foot out, arms overhead', cue: 'No jumping, keep it smooth' },
    ],
  },

  'arm-circles': {
    view: 'side',
    hl: ['shoulders'],
    frames: [
      { p: stand({ armR: { a: -90, r: 1 }, armL: { a: -90, r: 1 } }), t: 0, hold: 0, ease: 'lin', label: 'Arms long', cue: 'Big smooth circles' },
      { p: stand({ armR: { a: 0, r: 1 }, armL: { a: 0, r: 1 } }), t: 0.5, ease: 'lin', label: 'Forward' },
      { p: stand({ armR: { a: 90, r: 1 }, armL: { a: 90, r: 1 } }), t: 0.5, ease: 'lin', label: 'Overhead', cue: 'Reach as high as you can' },
      { p: stand({ armR: { a: 180, r: 1 }, armL: { a: 180, r: 1 } }), t: 0.5, ease: 'lin', label: 'Behind' },
      { p: stand({ armR: { a: 270, r: 1 }, armL: { a: 270, r: 1 } }), t: 0.5, ease: 'lin', label: 'Around' },
    ],
  },

  'torso-twist': {
    view: 'front',
    alt: true,
    hl: ['obliques'],
    frames: [
      { p: { hip: [0, H], armR: { to: [4, 69], bend: 1 }, armL: { to: [-4, 69], bend: -1 }, legR: { to: [8, A] }, legL: { to: [-8, A] } }, t: 0.45, hold: 0.05, label: 'Fists at chest, feet apart', cue: 'Rotate through the ribs' },
      { p: { hip: [0, H], lean: 2, armR: { to: [17, 69], bend: 0.5 }, armL: { to: [9, 69], bend: -1 }, legR: { to: [8, A] }, legL: { to: [-8, A] } }, t: 0.45, hold: 0.1, label: 'Turn chest to one side', cue: 'Hips stay facing forward' },
    ],
  },

  'leg-swing': {
    view: 'side',
    hl: ['hipFlexors', 'hamstrings', 'glutes'],
    props: [{ t: 'door', x: 13 }],
    frames: [
      { p: stand({ armR: { a: -50, r: 0.9 }, armL: { to: [11.6, 60], hand: 70 }, legR: { a: -128, r: 0.98 }, legL: { to: [0, A] } }), t: 0.7, hold: 0.05, label: 'Swing the leg back', cue: 'Loose leg, tall body' },
      { p: stand({ armR: { a: -110, r: 0.9 }, armL: { to: [11.6, 60], hand: 70 }, legR: { a: -42, r: 0.99 }, legL: { to: [0, A] } }), t: 0.7, hold: 0.05, label: 'Swing it forward', cue: 'Hold something for balance' },
    ],
  },

  'hip-circle': {
    view: 'front',
    hl: ['obliques', 'glutes'],
    frames: (() => {
      const mk = (x, y, lean) => ({ hip: [x, y], lean, armR: { to: [x + 9, y + 4], bend: 1 }, armL: { to: [x - 9, y + 4], bend: -1 }, legR: { to: [9, A] }, legL: { to: [-9, A] } });
      return [
        { p: mk(6, 47.5, -9), t: 0.6, ease: 'lin', label: 'Hands on hips, big circles', cue: 'Draw a big circle with your hips' },
        { p: mk(0, 46.2, 0), t: 0.6, ease: 'lin' },
        { p: mk(-6, 47.5, 9), t: 0.6, ease: 'lin' },
        { p: mk(0, 48.8, 0), t: 0.6, ease: 'lin' },
      ];
    })(),
  },

  inchworm: {
    view: 'side',
    hl: ['abs', 'shoulders', 'hamstrings'],
    props: [MAT(-10, 92)],
    frames: [
      { p: stand(), t: 0.9, hold: 0.3, label: 'Stand tall', cue: 'Roll up to standing' },
      { p: { hip: [-5, 46.5], lean: 145.7, bend: 30, neck: 6, armR: { to: [19, 2.4], hand: 0 }, armL: { to: [19, 2.4], hand: 0 }, legR: { to: [0, A] }, legL: { to: [0, A] } }, t: 0.9, hold: 0.1, label: 'Fold, hands to the floor', cue: 'Bend your knees if you need to' },
      { p: { hip: [9, 46], lean: 123, neck: 0, armR: { to: [38, 2.4], hand: 0 }, armL: { to: [41, 2.4], hand: 0 }, legR: { to: [0, 5.4], foot: -12 }, legL: { to: [0, 5.4], foot: -12 } }, t: 0.7, hold: 0, label: 'Walk your hands out', cue: 'Small hand steps, legs long' },
      { p: plank(31.5, {}, 0), t: 0.8, hold: 0.5, label: 'Reach a strong plank', cue: 'Hold the plank for a breath' },
      { p: { hip: [9, 46], lean: 123, neck: 0, armR: { to: [41, 2.4], hand: 0 }, armL: { to: [38, 2.4], hand: 0 }, legR: { to: [0, 5.4], foot: -12 }, legL: { to: [0, 5.4], foot: -12 } }, t: 0.8, hold: 0, label: 'Walk your hands back', cue: 'Hips high as you walk back' },
      { p: { hip: [-5, 46.5], lean: 145.7, bend: 30, neck: 6, armR: { to: [19, 2.4], hand: 0 }, armL: { to: [19, 2.4], hand: 0 }, legR: { to: [0, A] }, legL: { to: [0, A] } }, t: 0.7, hold: 0.1, label: 'Fold', cue: 'Hands to your feet' },
    ],
  },

  'worlds-greatest-stretch': {
    view: 'side',
    hl: ['hipFlexors', 'hamstrings', 'upperBack'],
    props: [MAT(-70, 40)],
    frames: [
      { p: { hip: [-14, 22], lean: 74, neck: -10, armR: { to: [12, 2.4], hand: 0 }, armL: { to: [15, 2.4], hand: 0 }, legR: { to: [13, A] }, legL: { to: [-57.5, TOE], foot: -100 } }, t: 1.4, hold: 0.8, label: 'Deep lunge, hands inside the front foot', cue: 'Sink your hips, back leg long' },
      { p: { hip: [-14, 22], lean: 72, neck: -34, look: 14, armR: { a: 97, r: 1 }, armL: { to: [15, 2.4], hand: 0 }, legR: { to: [13, A] }, legL: { to: [-57.5, TOE], foot: -100 } }, t: 1.4, hold: 1.2, label: 'Rotate and reach to the sky', cue: 'Follow your hand with your eyes' },
    ],
  },

  'cat-cow': {
    view: 'side',
    hl: ['lowerBack', 'abs'],
    props: [MAT(-34, 46)],
    frames: [
      { p: quad({ bend: 40, neck: 30 }), t: 1.8, hold: 0.6, label: 'Cat: round your back up', cue: 'Exhale, push the floor away' },
      { p: quad({ bend: -26, neck: -28 }), t: 1.8, hold: 0.6, label: 'Cow: chest forward, tail up', cue: 'Inhale, let your belly drop' },
    ],
  },

  'scap-pushup': {
    view: 'side',
    hl: ['upperBack', 'shoulders', 'chest'],
    props: [MAT(-62, 44)],
    frames: [
      { p: plank(31.5, { bend: 10 }), t: 1.0, hold: 0.5, label: 'Push away: spread your shoulder blades', cue: 'Arms stay straight, push the floor away' },
      { p: plank(28.7, { bend: -3, sho: [-0.8, 2.8] }), t: 1.0, hold: 0.4, label: 'Sink: pinch your shoulder blades', cue: 'Let your chest sink between your arms' },
    ],
  },

  'wall-angel': {
    view: 'front',
    hl: ['shoulders', 'upperBack'],
    frames: [
      { p: { hip: [0, H], armR: { ua: -8, fa: 88 }, armL: { ua: 188, fa: 92 }, legR: { to: [6, A] }, legL: { to: [-6, A] } }, t: 1.6, hold: 0.5, label: 'Goalpost arms against the wall', cue: 'Elbows and wrists stay on the wall' },
      { p: { hip: [0, H], armR: { ua: 58, fa: 78 }, armL: { ua: 122, fa: 102 }, legR: { to: [6, A] }, legL: { to: [-6, A] } }, t: 1.6, hold: 0.5, label: 'Slide your arms overhead', cue: 'Ribs down, low back near the wall' },
    ],
  },

  'squat-to-stand': {
    view: 'side',
    hl: ['hamstrings', 'glutes', 'quads'],
    frames: [
      { p: { hip: [-5, 46.5], lean: 148, bend: 32, neck: 6, armR: { to: [9, 5] }, armL: { to: [9, 5] }, legR: { to: [0, A] }, legL: { to: [0, A] } }, t: 1.5, hold: 0.6, label: 'Fold and hold your toes', cue: 'Lift your hips, legs straighten' },
      { p: deepSquat({ armR: { to: [9, 5.5], bend: -0.4 }, armL: { to: [9, 5.5], bend: -0.4 } }), t: 1.5, hold: 0.9, label: 'Drop into a deep squat, chest up', cue: 'Pull your chest tall, knees out' },
    ],
  },

  'shadow-box': {
    view: 'side',
    hl: ['shoulders', 'abs'],
    frames: (() => {
      const guard = { ua: -62, fa: 72 };
      const base = { hip: [0, 46.5], lean: 6, legR: { to: [-11, A] }, legL: { to: [9, A] } };
      return [
        { p: { ...base, armR: guard, armL: guard }, t: 0.22, hold: 0.12, hop: 0.8, label: 'Guard up, knees soft', cue: 'Stay light on your feet' },
        { p: { ...base, lean: 8, armR: guard, armL: { a: 4, r: 1 } }, t: 0.16, hold: 0.06, label: 'Jab', cue: 'Snap it out and back' },
        { p: { ...base, armR: guard, armL: guard }, t: 0.2, hold: 0.1, hop: 0.8, label: 'Guard' },
        { p: { ...base, lean: 11, armR: { a: 2, r: 1 }, armL: guard }, t: 0.18, hold: 0.06, label: 'Cross', cue: 'Turn your hips into it' },
      ];
    })(),
  },

  'jump-rope': {
    view: 'side',
    hl: ['calves', 'shoulders'],
    frames: [
      { p: stand({ hip: [0, 48.4], armR: { ua: -98, fa: -28 }, armL: { ua: -98, fa: -28 }, legR: { to: [0, 5.2], foot: -14 }, legL: { to: [0, 5.2], foot: -14 } }), t: 0.22, hop: 2.6, ease: 'lin', label: 'Small quick hops', cue: 'Tiny hops, wrists turn the rope' },
      { p: stand({ hip: [0, 48.0], armR: { ua: -98, fa: -12 }, armL: { ua: -98, fa: -12 }, legR: { to: [0, 5.2], foot: -14 }, legL: { to: [0, 5.2], foot: -14 } }), t: 0.22, hop: 2.6, ease: 'lin', label: 'Stay on the balls of your feet', cue: 'Soft knees, quiet landings' },
    ],
  },

  'squat-thrust': {
    view: 'side',
    hl: ['quads', 'abs', 'shoulders'],
    props: [MAT(-70, 30)],
    frames: (() => {
      const crouch = { hip: [-12, 17], lean: 62.5, neck: -16, armR: { to: [14, 2.4], hand: 0 }, armL: { to: [14, 2.4], hand: 0 }, legR: { to: [0, 5.2], foot: -30 }, legL: { to: [0, 5.2], foot: -30 } };
      const pl = plank(31.5, {}, 14 + 0.6 - PLANK_DX);
      return [
        { p: stand(), t: 0.5, hold: 0.2, label: 'Stand tall', cue: 'Stand all the way up' },
        { p: crouch, t: 0.5, hold: 0.05, label: 'Squat, hands to the floor', cue: 'Hands down' },
        { p: pl, t: 0.4, hold: 0.25, label: 'Step back to a plank', cue: 'Strong plank, no sagging' },
        { p: crouch, t: 0.4, hold: 0.05, label: 'Feet back in', cue: 'Feet to hands' },
      ];
    })(),
  },

  burpee: {
    view: 'side',
    hl: ['quads', 'chest', 'abs', 'shoulders'],
    props: [MAT(-70, 30)],
    frames: (() => {
      const crouch = { hip: [-12, 17], lean: 62.5, neck: -16, armR: { to: [14, 2.4], hand: 0 }, armL: { to: [14, 2.4], hand: 0 }, legR: { to: [0, 5.2], foot: -30 }, legL: { to: [0, 5.2], foot: -30 } };
      const pl = plank(31.5, {}, 14 + 0.6 - PLANK_DX);
      return [
        { p: stand({ hip: [-1, 46.5], lean: 8 }), t: 0.28, hold: 0.12, ease: 'i', label: 'Land soft', cue: 'Land softly' },
        { p: crouch, t: 0.45, hold: 0.05, label: 'Squat, hands to the floor', cue: 'Hands down' },
        { p: pl, t: 0.35, hold: 0.2, label: 'Jump back to a plank', cue: 'Tight plank' },
        { p: crouch, t: 0.35, hold: 0.05, label: 'Jump feet in', cue: 'Feet to hands' },
        { p: { hip: [0, 60], lean: 0, armR: { a: 84, r: 0.98 }, armL: { a: 84, r: 0.98 }, legR: { a: -88, r: 1, foot: -55 }, legL: { a: -88, r: 1, foot: -55 } }, t: 0.42, ease: 'o', label: 'Jump and reach', cue: 'Jump tall' },
      ];
    })(),
  },

  'brisk-walk': {
    view: 'side',
    alt: true,
    hl: ['calves', 'glutes', 'quads'],
    frames: [
      { p: { hip: [0, 47.6], lean: 4, armR: { ua: -122, fa: -78 }, armL: { ua: -64, fa: -4 }, legR: { to: [15, 4.4], foot: 14 }, legL: { to: [-15, 6.6], foot: -36 } }, t: 0.3, ease: 'lin', label: 'Heel strike, opposite arm forward', cue: 'Tall posture, brisk pace' },
      { p: { hip: [0, 48.8], lean: 4, armR: { ua: -96, fa: -60 }, armL: { ua: -86, fa: -44 }, legR: { to: [0, A] }, legL: { ta: -72, sa: -128 } }, t: 0.3, ease: 'lin', label: 'Roll through, swing the back leg', cue: 'Push off your back toes' },
    ],
  },

  /* ============================================================ MOBILITY */
  'childs-pose': {
    view: 'side',
    hl: ['lowerBack', 'upperBack'],
    props: [MAT(-30, 56)],
    frames: [
      { p: { hip: [-12, 11.5], lean: 94, bend: 28, neck: 2, armR: { to: [44.5, 2.4], hand: 0 }, armL: { to: [44.5, 2.4], hand: 0 }, legR: { ta: -18.8, sa: 178, foot: 182 }, legL: { ta: -18.8, sa: 178, foot: 182 } }, label: 'Hips to heels, arms long, forehead down', cue: 'Breathe into your back' },
    ],
    breath: 1.2,
  },

  cobra: {
    view: 'side',
    hl: ['abs', 'hipFlexors', 'lowerBack'],
    props: [MAT(-56, 44)],
    frames: [
      { p: prone({ armR: { to: [22, 2.4], hand: 0 }, armL: { to: [22, 2.4], hand: 0 } }), t: 1.6, hold: 0.5, label: 'Hands under shoulders', cue: 'Lower slowly' },
      { p: prone({ ...cobraUp, neck: -14, armR: { to: [22, 2.4], hand: 0 }, armL: { to: [22, 2.4], hand: 0 } }), t: 1.6, hold: 2.0, label: 'Press your chest up, hips stay down', cue: 'Shoulders away from your ears' },
    ],
  },

  'down-dog': {
    view: 'side',
    hl: ['hamstrings', 'calves', 'shoulders'],
    props: [MAT(-44, 40)],
    frames: [
      { p: { hip: [-13.95, 46.26], lean: 139.1, neck: 4, armR: { to: [24, 2.4], hand: 0 }, armL: { to: [24, 2.4], hand: 0 }, legR: { to: [-30, A] }, legL: { to: [-30, A] } }, t: 1.2, hold: 1.4, label: 'Hips high, heels reaching down', cue: 'Push the floor away, long spine' },
      { p: { hip: [-13.2, 45.6], lean: 138.4, neck: 4, armR: { to: [24, 2.4], hand: 0 }, armL: { to: [24, 2.4], hand: 0 }, legR: { to: [-30, 7.2], foot: -26 }, legL: { to: [-30, A] } }, t: 1.2, hold: 0.6, label: 'Pedal your heels', cue: 'Bend one knee, then the other' },
    ],
  },

  'hip-flexor-stretch': {
    view: 'side',
    hl: ['hipFlexors', 'quads'],
    props: [MAT(-40, 34)],
    frames: [
      { p: { hip: [-5, 27.4], lean: -1, armR: { to: [10, 30] }, armL: { to: [10, 30] }, legR: { ta: -98, sa: 180, foot: 182 }, legL: { to: [16, A] } }, t: 1.6, hold: 0.6, label: 'Half-kneel, tall', cue: 'Tuck your tailbone under' },
      { p: { hip: [1, 25.6], lean: -5, bend: -8, neck: -6, armR: { a: 94, r: 1 }, armL: { to: [12, 30] }, legR: { ta: -113, sa: 180, foot: 182 }, legL: { to: [16, A] } }, t: 1.6, hold: 2.4, label: 'Glide hips forward, reach up', cue: 'Squeeze the glute of the back leg' },
    ],
  },

  'forward-fold': {
    view: 'side',
    hl: ['hamstrings', 'lowerBack'],
    frames: [
      { p: stand(), t: 1.6, hold: 0.5, label: 'Stand tall', cue: 'Roll up slowly' },
      { p: { hip: [-6, 46.6], lean: 122, bend: 30, neck: 8, armR: { a: -89, r: 0.9, hand: -90 }, armL: { a: -89, r: 0.9, hand: -90 }, legR: { to: [0, A] }, legL: { to: [0, A] } }, t: 1.8, hold: 2.5, label: 'Hinge and hang', cue: 'Soft knees, let your head hang' },
    ],
  },

  'supine-hamstring-stretch': {
    view: 'side',
    hl: ['hamstrings', 'calves'],
    props: [MAT(-50, 44)],
    frames: [
      { p: supine({ armR: { to: [-1, 14.5] }, armL: { to: [-1, 14.5] }, legR: { a: 74, r: 1 }, legL: { to: [27, A] } }), t: 1.6, hold: 0.6, label: 'One leg up, hands behind the thigh', cue: 'Ease off a little' },
      { p: supine({ armR: { to: [-4, 15] }, armL: { to: [-4, 15] }, legR: { a: 97, r: 1 }, legL: { to: [27, A] } }), t: 1.6, hold: 2.4, label: 'Gently draw the leg toward you', cue: 'Leg as straight as you can, breathe' },
    ],
  },

  'figure-4-stretch': {
    view: 'side',
    hl: ['glutes'],
    props: [MAT(-50, 34)],
    frames: [
      { p: supine({ neck: 6, armR: { to: [-3.5, 18] }, armL: { to: [-3.5, 18] }, legL: { ta: 104, sa: 4 }, legR: { to: [-3.5, 27], bend: 0.55, foot: 120 } }), label: 'Ankle over the opposite knee, pull the thigh in', cue: 'Pull in until the hip opens, breathe' },
    ],
    breath: 1.2,
  },

  'quad-stretch': {
    view: 'side',
    hl: ['quads', 'hipFlexors'],
    props: [{ t: 'wall', x: 31 }],
    frames: [
      { p: stand({ lean: 1, armR: { to: [-8.9, 50.5] }, armL: { to: [28.6, 71], hand: 80 }, legR: { ta: -100, sa: 105, foot: 150 }, legL: { to: [0, A] } }), label: 'Heel to glute, knees together', cue: 'Stand tall, tuck your tailbone' },
    ],
  },

  'calf-stretch': {
    view: 'side',
    hl: ['calves'],
    props: [{ t: 'wall', x: 42 }],
    frames: [
      { p: { hip: [9, 45.6], lean: 12, armR: { to: [39.5, 68], hand: 90 }, armL: { to: [39.5, 68], hand: 90 }, legR: { to: [-8, A] }, legL: { to: [22, A] } }, t: 1.5, hold: 0.5, label: 'Hands on the wall, one leg back', cue: 'Ease off' },
      { p: { hip: [12, 43.5], lean: 15, armR: { to: [39.5, 68], hand: 90 }, armL: { to: [39.5, 68], hand: 90 }, legR: { to: [-8, A] }, legL: { to: [22, A] } }, t: 1.5, hold: 2.5, label: 'Lean in, back heel down', cue: 'Back leg straight, heel heavy' },
    ],
  },

  'chest-doorway-stretch': {
    view: 'side',
    hl: ['chest', 'shoulders'],
    props: [{ t: 'door', x: -5 }],
    frames: [
      { p: stand({ hip: [-4, H], lean: 1, armR: { ua: 180, fa: 90, s1: 0.12, hand: 90 }, armL: { ua: 180, fa: 90, s1: 0.12, hand: 90 }, legR: { to: [-8, A] }, legL: { to: [0, A] } }), t: 1.5, hold: 0.5, label: 'Forearms on the door frame', cue: 'Ease back' },
      { p: stand({ hip: [3, 48.4], lean: 4, armR: { ua: 180, fa: 90, s1: 0.66, hand: 90 }, armL: { ua: 180, fa: 90, s1: 0.66, hand: 90 }, legR: { to: [-10, 4.6], foot: -8 }, legL: { to: [10, A] } }), t: 1.5, hold: 2.5, label: 'Step through until your chest opens', cue: 'Chest forward, shoulders down' },
    ],
  },

  'thread-the-needle': {
    view: 'side',
    hl: ['upperBack', 'shoulders'],
    props: [MAT(-34, 46)],
    frames: [
      { p: quad({ chest: [28, 19], neck: 6, armR: { to: [9, 4], hand: 180 } }), t: 1.6, hold: 1.4, label: 'Thread one arm under your chest', cue: 'Shoulder toward the floor' },
      { p: quad({ neck: -24, armR: { a: 98, r: 1 } }), t: 1.6, hold: 1.0, label: 'Open up and reach to the sky', cue: 'Follow your hand with your eyes' },
    ],
  },

  'chin-tuck': {
    view: 'side',
    hl: ['neck'],
    props: [SEAT],
    frames: [
      { p: seated({ bend: 5, neck: 24, look: 21 }), t: 1.2, hold: 0.6, label: 'Head drifts forward', cue: 'Relax' },
      { p: seated({ bend: 0, neck: -5, look: -4 }), t: 1.2, hold: 1.6, label: 'Glide your head straight back', cue: 'Make a double chin, eyes level' },
    ],
  },

  'neck-side-stretch': {
    view: 'front',
    alt: true,
    hl: ['neck'],
    frames: [
      { p: { hip: [0, H], armR: { a: -84, r: 0.98 }, armL: { a: 264, r: 0.98 }, legR: { to: [6, A] }, legL: { to: [-6, A] } }, t: 1.4, hold: 0.3, label: 'Stand tall, shoulders down', cue: 'Back to center' },
      { p: { hip: [0, H], neck: 30, armR: { a: -84, r: 0.98 }, armL: { a: 258, r: 0.99 }, legR: { to: [6, A] }, legL: { to: [-6, A] } }, t: 1.4, hold: 2.2, label: 'Ear toward your shoulder', cue: 'Opposite shoulder stays heavy' },
    ],
  },

  'cross-body-shoulder-stretch': {
    view: 'front',
    hl: ['shoulders', 'upperBack'],
    frames: [
      { p: { hip: [0, H], armR: { to: [-13, 72], bend: 0.25 }, armL: { ua: 268, fa: 62 }, legR: { to: [6, A] }, legL: { to: [-6, A] } }, label: 'Arm across your chest, hug it in', cue: 'Shoulder down, gentle pull' },
    ],
  },

  'overhead-triceps-stretch': {
    view: 'front',
    hl: ['biceps', 'shoulders'],
    frames: [
      { p: { hip: [0, H], lean: -2, armR: { ua: 82, fa: 236 }, armL: { to: [11, 91], bend: -1 }, legR: { to: [6, A] }, legL: { to: [-6, A] } }, label: 'Elbow up, hand down your back', cue: 'Gently press the elbow back' },
    ],
  },

  'side-bend': {
    view: 'front',
    alt: true,
    hl: ['obliques'],
    frames: [
      { p: { hip: [0, H], armR: { a: 88, r: 0.99 }, armL: { a: 264, r: 0.98 }, legR: { to: [9, A] }, legL: { to: [-9, A] } }, t: 1.4, hold: 0.3, label: 'One arm overhead', cue: 'Reach up first' },
      { p: { hip: [3, 48.6], lean: -10, bend: -34, neck: -8, armR: { a: 128, r: 0.99 }, armL: { a: 262, r: 0.98 }, legR: { to: [9, A] }, legL: { to: [-9, A] } }, t: 1.4, hold: 2.0, label: 'Reach up and over', cue: 'Long side body, no twisting' },
    ],
  },

  'deep-squat-hold': {
    view: 'side',
    hl: ['glutes', 'quads', 'calves'],
    frames: [{ p: deepSquat(), label: 'Sit deep, heels down, chest up', cue: 'Elbows press your knees out' }],
    breath: 1.1,
  },

  'butterfly-stretch': {
    view: 'front',
    hl: ['quads'],
    props: [MAT(-34, 34)],
    frames: [
      { p: { hip: [0, 7.4], armR: { to: [3.4, 6.6], bend: 1 }, armL: { to: [-3.4, 6.6], bend: -1 }, legR: { ta: 20, sa: 206 }, legL: { ta: 160, sa: -26 } }, t: 1.4, hold: 0.8, label: 'Soles together, sit tall', cue: 'Tall spine' },
      { p: { hip: [0, 7.4], armR: { to: [3.4, 6.6], bend: 1 }, armL: { to: [-3.4, 6.6], bend: -1 }, legR: { ta: 9, sa: 197 }, legL: { ta: 171, sa: -17 } }, t: 1.4, hold: 2.0, label: 'Let your knees fall open', cue: 'Relax your hips, no bouncing' },
    ],
  },

  'thoracic-extension-chair': {
    view: 'side',
    hl: ['upperBack', 'chest'],
    props: [{ ...SEAT, backH: 25.5 }],
    frames: [
      { p: seated({ armR: { ua: 52, fa: 186 }, armL: { ua: 52, fa: 186 } }), t: 1.5, hold: 0.5, label: 'Sit tall, hands behind your head', cue: 'Come back to tall' },
      { p: seated({ ub: -36, neck: -10, armR: { ua: 88, fa: 222 }, armL: { ua: 88, fa: 222 } }), t: 1.5, hold: 1.8, label: 'Arch your upper back over the chair', cue: 'Open your chest to the ceiling' },
    ],
  },

  kegel: {
    view: 'side',
    hl: ['pelvicFloor'],
    props: [SEAT],
    frames: [{ p: seated(), label: 'Sit tall and relaxed', cue: 'Lift, then let go completely. Keep breathing.' }],
    breath: 0.6,
  },
};

/* Exercises that reuse another animation. */
ANIMS['tempo-pushup'] = { ...ANIMS.pushup, frames: [{ ...ANIMS.pushup.frames[0], t: 1.0, hold: 0.3 }, { ...ANIMS.pushup.frames[1], t: 3.0, hold: 1.0, label: 'Lower for 3, pause for 1' }] };
ANIMS['diamond-pushup'] = ANIMS.pushup;
ANIMS['wide-pushup'] = ANIMS.pushup;
/* One hand pulls, the other rests on the hip. */
ANIMS['one-arm-doorframe-row'] = {
  view: 'side',
  hl: ['upperBack', 'biceps'],
  props: [{ t: 'door', x: 30.6 }],
  frames: (() => {
    const mk = (phi, neck) => P(leanBody(phi, [22, A]), { neck, armR: { to: [28, 70], hand: 90 }, armL: { ua: -112, fa: -52, hand: -40 }, legR: { to: [22, A] }, legL: { to: [22, A] } });
    return [
      { p: mk(-17, 4), t: 1.5, hold: 0.3, label: 'Lean back on one straight arm', cue: 'Lower slowly, hips square to the frame' },
      { p: mk(-4, 2), t: 1.0, hold: 0.5, label: 'Pull your chest to the frame', cue: 'Elbow back, do not twist' },
    ];
  })(),
};
ANIMS['one-arm-backpack-curl'] = {
  view: 'side',
  hl: ['biceps', 'forearms'],
  props: [{ t: 'bag', hand: 'R' }],
  frames: [
    { p: stand({ armR: { ua: -86, fa: -78 }, armL: { ua: -112, fa: -52, hand: -40 } }), t: 1.6, hold: 0.3, label: 'One arm long, elbow by your ribs', cue: 'Lower slowly all the way' },
    { p: stand({ armR: { ua: -86, fa: 64 }, armL: { ua: -112, fa: -52, hand: -40 } }), t: 1.1, hold: 0.4, label: 'Curl to your shoulder', cue: 'Elbow stays pinned, no leaning back' },
  ],
};
/* Towel looped around a post: the hands stay at the towel's end and the body comes to them. */
ANIMS['towel-row'] = {
  view: 'side',
  hl: ['upperBack', 'biceps'],
  props: [{ t: 'post', x: 35.4, h: 98 }, { t: 'towel', x: 33.9, y: 70.4 }],
  frames: (() => {
    const mk = (phi, neck) => P(leanBody(phi, [22, A]), { neck, armR: { to: [20.5, 70.5], hand: 0 }, armL: { to: [20.5, 70.5], hand: 0 }, legR: { to: [22, A] }, legL: { to: [22, A] } });
    return [
      { p: mk(-24, 4), t: 1.5, hold: 0.3, label: 'Lean back, arms long', cue: 'Lean back slowly to straight arms' },
      { p: mk(-8, 2), t: 1.0, hold: 0.5, label: 'Pull your hands to your ribs', cue: 'Drive elbows back, squeeze shoulder blades' },
    ];
  })(),
};
/* Seen from a camera that walks along: the feet split and meet again, the body never steps back. */
ANIMS['walking-lunge'] = {
  view: 'side',
  alt: true,
  hl: ['quads', 'glutes'],
  frames: (() => {
    const arms = (r) => ({ armR: { a: -84, r }, armL: { a: -84, r } });
    return [
      { p: stand(arms(0.93)), t: 0.5, hold: 0.15, label: 'Feet together', cue: 'Bring the back foot up to meet the front' },
      { p: { hip: [0, 44], lean: 4, ...arms(0.92), legR: { to: [13, 9], foot: 12 }, legL: { to: [-10, 4.6], foot: -15 } }, t: 0.45, hold: 0, ease: 'i', label: 'Long step forward', cue: 'Long step forward' },
      { p: { hip: [0, 28.3], lean: 7, neck: -4, ...arms(0.9), legR: { to: [22, A] }, legL: { to: [-22, TOE], foot: -100 } }, t: 0.7, hold: 0.25, ease: 'o', label: 'Both knees to 90°', cue: 'Front knee over the ankle' },
      { p: { hip: [0, 43], lean: 5, ...arms(0.92), legR: { to: [9, A] }, legL: { to: [-9, 10], foot: -40 } }, t: 0.6, hold: 0, label: 'Push through the front foot', cue: 'Back foot comes forward' },
    ];
  })(),
};
/* One foot works; the other rests behind the ankle, fingertips on a wall. */
ANIMS['single-leg-calf-raise'] = {
  view: 'side',
  hl: ['calves'],
  props: [{ t: 'wall', x: 27 }],
  frames: [
    { p: stand({ lean: 1, armR: { to: [24.6, 66], hand: 70 }, armL: { to: [24.6, 68], hand: 70 }, legL: { to: [-7, 9], foot: -60 } }), t: 1.4, hold: 0.3, label: 'One foot, fingertips on the wall', cue: 'Lower slowly' },
    { p: stand({ hip: [2.4, H + 4.1], lean: 1, armR: { to: [24.6, 69], hand: 70 }, armL: { to: [24.6, 71], hand: 70 }, legR: { to: [2.4, 8], foot: -32 }, legL: { to: [-4.6, 13.1], foot: -60 } }), t: 0.9, hold: 0.8, label: 'Rise as high as you can', cue: 'Squeeze at the top' },
  ],
};
ANIMS['stair-climb'] = {
  view: 'side',
  alt: true,
  hl: ['quads', 'glutes', 'calves'],
  props: [{ t: 'box', x0: 12, x1: 40, h: 16 }],
  frames: [
    { p: { hip: [5, 47], lean: 12, armR: { a: -70, r: 0.9 }, armL: { a: -100, r: 0.92 }, legR: { to: [20, 16 + A], foot: 0 }, legL: { to: [0, A] } }, t: 0.8, hold: 0.1, label: 'Whole foot on the step', cue: 'Step down, switch legs' },
    { p: { hip: [20, 16 + H], lean: 2, armR: { a: -96, r: 0.92 }, armL: { a: -78, r: 0.9 }, legR: { to: [20, 16 + A], foot: 0 }, legL: { to: [20, 16 + A], foot: 0 } }, t: 0.8, hold: 0.15, label: 'Stand tall on top', cue: 'Push through the whole foot' },
  ],
};
