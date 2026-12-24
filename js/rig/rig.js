/* BEAST rig — a procedural 2D exercise figure.
   No image assets, no dependencies: every demo is a few keyframes solved with
   two-bone IK and drawn as tapered capsules.

   Coordinates are y-up "rig units": a standing figure is ~94 units tall, the
   floor is y = 0, and a figure "faces" +x in the side view. */

const SVGNS = 'http://www.w3.org/2000/svg';
const RAD = Math.PI / 180;
const cosd = (d) => Math.cos(d * RAD);
const sind = (d) => Math.sin(d * RAD);
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const f = (v) => Math.round(v * 100) / 100;
const angle = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax) / RAD;
const lerpAng = (a, b, k) => a + (((((b - a + 180) % 360) + 360) % 360) - 180) * k;

/** Body dimensions (rig units). */
export const D = {
  torso: 29,
  neck: 4.4,
  headR: 6.1,
  upperArm: 15.5,
  forearm: 13.8,
  hand: 4.6,
  thigh: 23,
  shin: 22.5,
  ankleH: 3.9, // ankle height when the foot is flat on the floor
  shHalf: 10.2, // front view: half shoulder width
  hipHalf: 4.9, // front view: half hip-joint width
  depth: [1.5, 0.45], // side view: offset of the far-side limbs
};

const EASE = {
  lin: (k) => k,
  io: (k) => k * k * (3 - 2 * k),
  io3: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  i: (k) => k * k,
  o: (k) => 1 - (1 - k) * (1 - k),
};

/* ------------------------------------------------------------------ poses */

const ARM_DEFAULT = { a: -88, r: 0.985 };
const LEG_DEFAULT = { a: -90, r: 0.995 };

/* Limb modes: 0 = absolute target (IK), 1 = polar from the root joint (IK), 2 = FK angles. */
function normLimb(spec, kind) {
  const s = spec || (kind === 'arm' ? ARM_DEFAULT : LEG_DEFAULT);
  const end = (kind === 'arm' ? s.hand : s.foot) ?? null;
  const s1 = s.s1 ?? 1; // foreshortening of the upper / lower segment (a limb angled toward the camera)
  const s2 = s.s2 ?? 1;
  if (s.to) return { m: 0, x: s.to[0], y: s.to[1], bend: s.bend ?? null, end, s1, s2 };
  if (s.ua !== undefined || s.ta !== undefined) return { m: 2, p: s.ua ?? s.ta, q: s.fa ?? s.sa, bend: null, end, s1, s2 };
  return { m: 1, a: s.a ?? -90, r: s.r ?? 1, bend: s.bend ?? null, end, s1, s2 };
}

export function normPose(p) {
  let lean = p.lean ?? 0;
  if (p.chest) lean = 90 - angle(p.hip[0], p.hip[1], p.chest[0], p.chest[1]);
  return {
    hx: p.hip[0],
    hy: p.hip[1],
    lean,
    bend: p.bend ?? 0,
    neck: p.neck ?? 0,
    ub: p.ub ?? 0, // extra flexion of the upper half of the spine only (- = arch the upper back)
    look: p.look ?? 0, // head tilt relative to the neck (+ = chin up in side view)
    sx: p.sho ? p.sho[0] : 0, // shoulder joints offset from the top of the spine (shoulder blades moving)
    sy: p.sho ? p.sho[1] : 0,
    armR: normLimb(p.armR, 'arm'),
    armL: normLimb(p.armL, 'arm'),
    legR: normLimb(p.legR, 'leg'),
    legL: normLimb(p.legL, 'leg'),
  };
}

function swapSides(N) {
  return { ...N, armR: N.armL, armL: N.armR, legR: N.legL, legL: N.legR };
}

function mirrorFront(N) {
  const neg = (v) => (v == null ? null : -v);
  const flip = (v) => (v == null ? null : 180 - v);
  const m = (L) =>
    L.m === 0
      ? { ...L, x: -L.x, bend: neg(L.bend), end: flip(L.end) }
      : L.m === 1
        ? { ...L, a: 180 - L.a, bend: neg(L.bend), end: flip(L.end) }
        : { ...L, p: 180 - L.p, q: 180 - L.q, end: flip(L.end) };
  return {
    hx: -N.hx,
    hy: N.hy,
    lean: -N.lean,
    bend: -N.bend,
    neck: -N.neck,
    ub: -N.ub,
    look: -N.look,
    sx: -N.sx,
    sy: N.sy,
    armR: m(N.armL),
    armL: m(N.armR),
    legR: m(N.legL),
    legL: m(N.legR),
  };
}

/* ----------------------------------------------------------------- solver */

function limb(root, L, a, b, defBend, far) {
  let mid, end, sb;
  a *= L.s1 ?? 1;
  b *= L.s2 ?? 1;
  if (L.m === 2) {
    mid = [root[0] + a * cosd(L.p), root[1] + a * sind(L.p)];
    end = [mid[0] + b * cosd(L.q), mid[1] + b * sind(L.q)];
    const dx = end[0] - root[0];
    const dy = end[1] - root[1];
    const d = Math.hypot(dx, dy) || 1;
    const c = (dx * (mid[1] - root[1]) - dy * (mid[0] - root[0])) / d;
    sb = Math.abs(c) < 0.3 ? defBend : Math.sign(c);
  } else {
    let tx, ty;
    if (L.m === 0) {
      tx = L.x;
      ty = L.y;
      if (far && !L.raw) {
        tx += D.depth[0];
        ty += D.depth[1];
      }
    } else {
      const R = (a + b) * clamp(L.r, 0.08, 1);
      tx = root[0] + R * cosd(L.a);
      ty = root[1] + R * sind(L.a);
    }
    sb = L.bend ?? defBend;
    let dx = tx - root[0];
    let dy = ty - root[1];
    let d = Math.hypot(dx, dy);
    if (d < 1e-6) {
      dx = 0;
      dy = -1;
      d = 1;
    }
    const ux = dx / d;
    const uy = dy / d;
    const dc = clamp(d, Math.abs(a - b) + 0.05, a + b - 0.02);
    const xx = (a * a - b * b + dc * dc) / (2 * dc);
    const h = Math.sqrt(Math.max(0, a * a - xx * xx));
    mid = [root[0] + ux * xx - uy * h * sb, root[1] + uy * xx + ux * h * sb];
    end = [root[0] + ux * dc, root[1] + uy * dc];
  }
  return {
    root,
    mid,
    end,
    pa: angle(root[0], root[1], mid[0], mid[1]),
    qa: angle(mid[0], mid[1], end[0], end[1]),
    sb,
  };
}

function autoFoot(L) {
  const w = clamp((L.end[1] - D.ankleH - 0.6) / 7, 0, 1);
  return lerpAng(0, L.qa + 80, w);
}

const SPINE_N = 8;

/** Solve a normalized pose into joint positions. */
export function solve(P, front) {
  const N = SPINE_N;
  const seg = D.torso / N;
  const thc = 90 - P.lean;
  const beta = P.bend;
  const ub = P.ub || 0;
  const tangent = (t) => thc - (t - 0.5) * beta - (t > 0.5 ? (t - 0.5) * 2 * ub : 0);
  const sp = [[P.hx, P.hy]];
  const ang = [];
  let x = P.hx;
  let y = P.hy;
  for (let i = 0; i < N; i++) {
    const th = tangent((i + 0.5) / N);
    x += seg * cosd(th);
    y += seg * sind(th);
    sp.push([x, y]);
  }
  for (let i = 0; i <= N; i++) ang.push(tangent(i / N));
  const hip = sp[0];
  const chest = sp[N];
  const thN = ang[N] - P.neck;
  const hr = D.neck + D.headR;
  const head = [chest[0] + hr * cosd(thN), chest[1] + hr * sind(thN)];
  const S = { sp, ang, hip, chest, head, thN, thH: thN + (P.look || 0), front };
  const sx = P.sx || 0;
  const sy = P.sy || 0;

  let shR, shL, hpR, hpL;
  if (front) {
    const wx = cosd(ang[N] - 90);
    const wy = sind(ang[N] - 90);
    const vx = cosd(ang[0] - 90);
    const vy = sind(ang[0] - 90);
    shR = [chest[0] + wx * D.shHalf + sx, chest[1] + wy * D.shHalf + sy];
    shL = [chest[0] - wx * D.shHalf + sx, chest[1] - wy * D.shHalf + sy];
    hpR = [hip[0] + vx * D.hipHalf, hip[1] + vy * D.hipHalf];
    hpL = [hip[0] - vx * D.hipHalf, hip[1] - vy * D.hipHalf];
  } else {
    shR = sx || sy ? [chest[0] + sx, chest[1] + sy] : chest;
    shL = [chest[0] + sx + D.depth[0], chest[1] + sy + D.depth[1]];
    hpR = hip;
    hpL = [hip[0] + D.depth[0], hip[1] + D.depth[1]];
  }
  S.armR = limb(shR, P.armR, D.upperArm, D.forearm, front ? 1 : -1, false);
  S.armL = limb(shL, P.armL, D.upperArm, D.forearm, -1, !front);
  S.legR = limb(hpR, P.legR, D.thigh, D.shin, 1, false);
  S.legL = limb(hpL, P.legL, D.thigh, D.shin, front ? -1 : 1, !front);
  for (const k of ['armR', 'armL']) {
    const L = S[k];
    L.ea = P[k].end ?? L.qa;
    L.tip = [L.end[0] + D.hand * cosd(L.ea), L.end[1] + D.hand * sind(L.ea)];
  }
  for (const k of ['legR', 'legL']) {
    const L = S[k];
    L.ea = P[k].end ?? (front ? -90 : autoFoot(L));
  }
  return S;
}

/* ----------------------------------------------------------- interpolation */

function mixLimb(A, B, SA, SB, k) {
  let end = null;
  if (A.end != null || B.end != null) end = lerpAng(SA.ea, SB.ea, k);
  const bend = A.bend == null && B.bend == null ? null : lerp(A.bend ?? SA.sb, B.bend ?? SB.sb, k);
  const s1 = lerp(A.s1 ?? 1, B.s1 ?? 1, k);
  const s2 = lerp(A.s2 ?? 1, B.s2 ?? 1, k);
  if (A.m === B.m) {
    if (A.m === 0) return { m: 0, x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k), bend, end, raw: A.raw && B.raw, s1, s2 };
    if (A.m === 1) return { m: 1, a: lerp(A.a, B.a, k), r: lerp(A.r, B.r, k), bend, end, s1, s2 };
    return { m: 2, p: lerp(A.p, B.p, k), q: lerp(A.q, B.q, k), bend: null, end, s1, s2 };
  }
  return {
    m: 0,
    x: lerp(SA.end[0], SB.end[0], k),
    y: lerp(SA.end[1], SB.end[1], k),
    bend: lerp(SA.sb, SB.sb, k),
    end,
    raw: true,
    s1,
    s2,
  };
}

function mixPose(FA, FB, k) {
  const A = FA.N;
  const B = FB.N;
  return {
    hx: lerp(A.hx, B.hx, k),
    hy: lerp(A.hy, B.hy, k),
    lean: lerp(A.lean, B.lean, k),
    bend: lerp(A.bend, B.bend, k),
    neck: lerp(A.neck, B.neck, k),
    ub: lerp(A.ub, B.ub, k),
    look: lerp(A.look, B.look, k),
    sx: lerp(A.sx, B.sx, k),
    sy: lerp(A.sy, B.sy, k),
    armR: mixLimb(A.armR, B.armR, FA.S.armR, FB.S.armR, k),
    armL: mixLimb(A.armL, B.armL, FA.S.armL, FB.S.armL, k),
    legR: mixLimb(A.legR, B.legR, FA.S.legR, FB.S.legR, k),
    legL: mixLimb(A.legL, B.legL, FA.S.legL, FB.S.legL, k),
  };
}

/* ---------------------------------------------------------------- compile */

function bboxOf(frames, props) {
  const bb = { minX: Infinity, maxX: -Infinity, minY: 0, maxY: -Infinity };
  const add = (x, y, r = 0) => {
    if (x - r < bb.minX) bb.minX = x - r;
    if (x + r > bb.maxX) bb.maxX = x + r;
    if (y - r < bb.minY) bb.minY = y - r;
    if (y + r > bb.maxY) bb.maxY = y + r;
  };
  for (const fr of frames) {
    const S = fr.S;
    const lift = fr.hop || 0;
    add(S.head[0], S.head[1] + lift, D.headR + 0.5);
    for (const p of S.sp) add(p[0], p[1] + lift, 6.5);
    for (const k of ['armR', 'armL']) {
      add(S[k].mid[0], S[k].mid[1] + lift, 4);
      add(S[k].tip[0], S[k].tip[1] + lift, 2.5);
    }
    for (const k of ['legR', 'legL']) {
      add(S[k].mid[0], S[k].mid[1] + lift, 5);
      add(S[k].end[0], S[k].end[1], 5);
      const a = S[k].ea;
      add(S[k].end[0] + 9 * cosd(a), S[k].end[1] + 9 * sind(a), 2);
    }
  }
  for (const p of props || []) {
    if (p.t === 'mat') {
      add(p.x0, 0);
      add(p.x1, 0);
    } else if (p.t === 'wall') {
      add(p.x + (p.side || 1) * 5, 0);
      add(p.x, Math.min(bb.maxY + 4, p.h || 104));
    } else if (p.t === 'box') {
      add(p.x0, 0);
      add(p.x1, p.h);
    } else if (p.t === 'chair') {
      const dirn = p.dir || 1;
      add(p.x, 0);
      add(p.x + dirn * 22, 0);
      add(p.x + dirn * 22, p.back === false ? 23 : 23 + (p.backH || 24));
    } else if (p.t === 'table') {
      add(p.x0, 0);
      add(p.x1, p.h || 38.5);
    } else if (p.t === 'door') {
      add(p.x - 1.5, 0);
      add(p.x + 1.5, Math.max(bb.maxY + 3, 60));
    } else if (p.t === 'post') {
      add(p.x - 2, 0);
      add(p.x + 2, p.h || 96);
    }
  }
  return bb;
}

const cache = new WeakMap();

/** Compile an animation definition (see anims.js) into solved frames + a timeline. */
export function compile(def) {
  let c = cache.get(def);
  if (c) return c;
  const front = def.view === 'front';
  let frames = def.frames.map((fr) => ({ ...fr, N: normPose(fr.p) }));
  if (def.alt) {
    const other = frames.map((fr) => ({ ...fr, N: (front ? mirrorFront : swapSides)(fr.N), second: true }));
    frames = frames.concat(other);
  }
  for (const fr of frames) {
    fr.S = solve(fr.N, front);
    if (fr.t == null) fr.t = 1;
    if (fr.hold == null) fr.hold = 0;
  }
  const segs = [];
  let t = 0;
  const n = frames.length;
  for (let i = 0; i < n; i++) {
    const h = frames[i].hold;
    if (h > 0 || n === 1) {
      const d = h > 0 ? h : 4;
      segs.push({ a: i, b: i, t0: t, d, hold: true });
      t += d;
    }
    if (n > 1) {
      const j = (i + 1) % n;
      const d = frames[j].t;
      if (d > 0) {
        segs.push({ a: i, b: j, t0: t, d, hold: false });
        t += d;
      }
    }
  }
  c = {
    def,
    front,
    frames,
    segs,
    total: t || 1,
    props: def.props || [],
    dyn: { bag: (def.props || []).find((p) => p.t === 'bag') || null, towel: (def.props || []).find((p) => p.t === 'towel') || null },
    hl: def.hl || [],
    breath: def.breath ?? (n === 1 ? 1 : 0),
  };
  c.bbox = bboxOf(frames, c.props);
  cache.set(def, c);
  return c;
}

function segAt(c, time) {
  const tt = ((time % c.total) + c.total) % c.total;
  const segs = c.segs;
  for (let i = segs.length - 1; i >= 0; i--) if (tt >= segs[i].t0) return [segs[i], tt - segs[i].t0, i];
  return [segs[0], 0, 0];
}

/** Solved skeleton at a time (seconds) in the loop. */
export function skeletonAt(c, time) {
  const [sg, local] = segAt(c, time);
  let N;
  let hop = 0;
  if (sg.hold) {
    N = c.frames[sg.a].N;
  } else {
    const fb = c.frames[sg.b];
    const k0 = clamp(local / sg.d, 0, 1);
    const k = (EASE[fb.ease] || EASE.io)(k0);
    N = mixPose(c.frames[sg.a], fb, k);
    if (fb.hop) hop = fb.hop * 4 * k0 * (1 - k0);
  }
  if (c.breath) {
    const w = Math.sin((time * 2 * Math.PI) / 3.8);
    N = { ...N, bend: N.bend + c.breath * 1.4 * w, neck: N.neck - c.breath * 0.6 * w };
  }
  const S = solve(N, c.front);
  if (hop) lift(S, hop);
  return S;
}

function lift(S, dy) {
  for (const p of S.sp) p[1] += dy;
  S.head[1] += dy;
  for (const k of ['armR', 'armL', 'legR', 'legL']) {
    const L = S[k];
    if (L.root !== S.hip && L.root !== S.chest) L.root[1] += dy;
    L.mid[1] += dy;
    L.end[1] += dy;
    if (L.tip) L.tip[1] += dy;
  }
}

/* ------------------------------------------------------------ path makers */

function capsule(ax, ay, ra, bx, by, rb) {
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.hypot(dx, dy);
  if (d < 1e-3 || d <= Math.abs(ra - rb) + 1e-3) {
    const r = Math.max(ra, rb);
    const cx = ra >= rb ? ax : bx;
    const cy = ra >= rb ? ay : by;
    return `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
  }
  const phi = Math.atan2(dy, dx);
  const al = Math.acos((ra - rb) / d);
  const c1 = Math.cos(phi + al);
  const s1 = Math.sin(phi + al);
  const c2 = Math.cos(phi - al);
  const s2 = Math.sin(phi - al);
  const la = 2 * Math.PI - 2 * al > Math.PI ? 1 : 0;
  const lb = 2 * al > Math.PI ? 1 : 0;
  return (
    `M${f(ax + ra * c1)} ${f(ay + ra * s1)}A${f(ra)} ${f(ra)} 0 ${la} 1 ${f(ax + ra * c2)} ${f(ay + ra * s2)}` +
    `L${f(bx + rb * c2)} ${f(by + rb * s2)}A${f(rb)} ${f(rb)} 0 ${lb} 1 ${f(bx + rb * c1)} ${f(by + rb * s1)}Z`
  );
}

function circle(cx, cy, r) {
  return `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
}

function profile(pts) {
  return (t) => {
    if (t <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (t <= pts[i][0]) {
        const [t0, w0] = pts[i - 1];
        const [t1, w1] = pts[i];
        const k = (t - t0) / (t1 - t0);
        return lerp(w0, w1, k * k * (3 - 2 * k));
      }
    }
    return pts[pts.length - 1][1];
  };
}
const W_SIDE_F = profile([[0, 5.2], [0.3, 4.9], [0.72, 6.6], [1, 5.1]]);
const W_SIDE_B = profile([[0, 6.2], [0.12, 6.5], [0.4, 4.7], [0.8, 5.8], [1, 5.0]]);
const W_FRONT = profile([[0, 8.3], [0.34, 7.2], [0.78, 9.5], [1, 10.4]]);

function spineAt(S, t) {
  const u = clamp(t, 0, 1) * SPINE_N;
  const i = Math.min(SPINE_N - 1, Math.floor(u));
  const k = u - i;
  return [lerp(S.sp[i][0], S.sp[i + 1][0], k), lerp(S.sp[i][1], S.sp[i + 1][1], k), lerp(S.ang[i], S.ang[i + 1], k)];
}

/* Polygon between two signed offsets from the spine (positive = toward the body's front). */
function band(S, t0, t1, offA, offB, steps = 6) {
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = lerp(t0, t1, i / steps);
    const [x, y, a] = spineAt(S, t);
    const o = offA(t);
    d += `${i ? 'L' : 'M'}${f(x + cosd(a - 90) * o)} ${f(y + sind(a - 90) * o)}`;
  }
  for (let i = steps; i >= 0; i--) {
    const t = lerp(t0, t1, i / steps);
    const [x, y, a] = spineAt(S, t);
    const o = offB(t);
    d += `L${f(x + cosd(a - 90) * o)} ${f(y + sind(a - 90) * o)}`;
  }
  return d + 'Z';
}

function torsoPath(S, wf, wb, capTop, capBot) {
  const n = SPINE_N;
  let d = '';
  const F = [];
  const K = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = S.ang[i] - 90;
    F.push([S.sp[i][0] + cosd(a) * wf(t), S.sp[i][1] + sind(a) * wf(t)]);
    K.push([S.sp[i][0] - cosd(a) * wb(t), S.sp[i][1] - sind(a) * wb(t)]);
  }
  d += `M${f(F[0][0])} ${f(F[0][1])}`;
  for (let i = 1; i <= n; i++) d += `L${f(F[i][0])} ${f(F[i][1])}`;
  const tx = cosd(S.ang[n]) * capTop;
  const ty = sind(S.ang[n]) * capTop;
  d += `C${f(F[n][0] + tx)} ${f(F[n][1] + ty)} ${f(K[n][0] + tx)} ${f(K[n][1] + ty)} ${f(K[n][0])} ${f(K[n][1])}`;
  for (let i = n - 1; i >= 0; i--) d += `L${f(K[i][0])} ${f(K[i][1])}`;
  const bx = -cosd(S.ang[0]) * capBot;
  const by = -sind(S.ang[0]) * capBot;
  d += `C${f(K[0][0] + bx)} ${f(K[0][1] + by)} ${f(F[0][0] + bx)} ${f(F[0][1] + by)} ${f(F[0][0])} ${f(F[0][1])}Z`;
  return d;
}

/* Half of a limb segment (for muscle highlights): side +1 = CCW side of a→b. */
function halfLimb(ax, ay, bx, by, ra, rb, side, t0 = 0.08, t1 = 0.92) {
  const a = Math.atan2(by - ay, bx - ax);
  const nx = -Math.sin(a) * side;
  const ny = Math.cos(a) * side;
  const x0 = lerp(ax, bx, t0);
  const y0 = lerp(ay, by, t0);
  const x1 = lerp(ax, bx, t1);
  const y1 = lerp(ay, by, t1);
  const r0 = lerp(ra, rb, t0) - 0.9;
  const r1 = lerp(ra, rb, t1) - 0.9;
  const c = -0.5;
  return (
    `M${f(x0 + nx * c)} ${f(y0 + ny * c)}L${f(x0 + nx * r0)} ${f(y0 + ny * r0)}` +
    `L${f(x1 + nx * r1)} ${f(y1 + ny * r1)}L${f(x1 + nx * c)} ${f(y1 + ny * c)}Z`
  );
}

const R = {
  thighA: 6.3,
  thighB: 4.7,
  shinA: 4.5,
  shinB: 2.9,
  uarmA: 4.5,
  uarmB: 3.5,
  farmA: 3.4,
  farmB: 2.5,
  handA: 2.5,
  handB: 1.9,
};

function footPath(L, front, sideSign) {
  const [ax, ay] = L.end;
  if (front) return capsule(ax, ay - 1.2, 2.3, ax + sideSign * 3.2, ay - 1.9, 2.0);
  const a = L.ea;
  const fx = cosd(a);
  const fy = sind(a);
  const dx = cosd(a - 90);
  const dy = sind(a - 90);
  return capsule(ax - fx * 2.2 + dx * 1.55, ay - fy * 2.2 + dy * 1.55, 2.35, ax + fx * 8.4 + dx * 2.1, ay + fy * 8.4 + dy * 2.1, 1.8);
}

function armPaths(out, key, L) {
  out['ua' + key] = capsule(L.root[0], L.root[1], R.uarmA, L.mid[0], L.mid[1], R.uarmB);
  out['fa' + key] = capsule(L.mid[0], L.mid[1], R.farmA, L.end[0], L.end[1], R.farmB);
  out['hd' + key] = capsule(L.end[0], L.end[1], R.handA, L.tip[0], L.tip[1], R.handB);
}

function legPaths(out, key, L, front, sideSign) {
  const [hx, hy] = L.root;
  const [kx, ky] = L.mid;
  out['th' + key] = capsule(hx, hy, R.thighA, kx, ky, R.thighB);
  out['sn' + key] = capsule(kx, ky, R.shinA, L.end[0], L.end[1], R.shinB);
  out['ft' + key] = footPath(L, front, sideSign);
  if (!front) {
    // calf: a soft bulge on the back of the shin
    const bx = cosd(L.qa - 90) * 1.25;
    const by = sind(L.qa - 90) * 1.25;
    const ex = L.end[0];
    const ey = L.end[1];
    out['cf' + key] = capsule(lerp(kx, ex, 0.1) + bx, lerp(ky, ey, 0.1) + by, 3.5, lerp(kx, ex, 0.56) + bx * 0.5, lerp(ky, ey, 0.56) + by * 0.5, 2.5);
  }
  const s = front ? 0.36 : 0.33;
  out['so' + key] = capsule(hx, hy, R.thighA + 0.25, lerp(hx, kx, s), lerp(hy, ky, s), lerp(R.thighA, R.thighB, s) + 0.25);
}

/** Build every path's `d` for a solved skeleton. `hl` = Set of highlighted muscle groups. */
export function drawPaths(S, hl, dyn) {
  const out = {};
  const front = S.front;
  const wf = front ? W_FRONT : W_SIDE_F;
  const wb = front ? W_FRONT : W_SIDE_B;
  armPaths(out, 'R', S.armR);
  armPaths(out, 'L', S.armL);
  legPaths(out, 'R', S.legR, front, 1);
  legPaths(out, 'L', S.legL, front, -1);
  out.torso = torsoPath(S, wf, wb, front ? 3.4 : 3.0, front ? 3.6 : 2.6);
  out.shorts = band(S, 0, front ? 0.17 : 0.15, (t) => wf(t) + 0.25, (t) => -(wb(t) + 0.25), 3) + torsoCapBottom(S, wf, wb, front);
  const nb = spineAt(S, 0.97);
  out.neck = capsule(nb[0], nb[1], 3.3, S.head[0], S.head[1], 2.9);
  out.head = circle(S.head[0], S.head[1], D.headR);
  // hair: a circular segment over the crown (and the back of the head in side view)
  const hr = D.headR + 0.15;
  const thH = S.thH ?? S.thN;
  const a0 = thH - (front ? 68 : 52);
  const a1 = thH + (front ? 68 : 138);
  out.hair =
    `M${f(S.head[0] + hr * cosd(a0))} ${f(S.head[1] + hr * sind(a0))}` +
    `A${f(hr)} ${f(hr)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${f(S.head[0] + hr * cosd(a1))} ${f(S.head[1] + hr * sind(a1))}Z`;
  if (!front) {
    const ex = S.head[0] + cosd(thH - 90) * 3.5 + cosd(thH) * 0.5;
    const ey = S.head[1] + sind(thH - 90) * 3.5 + sind(thH) * 0.5;
    out.eye = circle(ex, ey, 0.85);
  } else {
    out.eye = '';
  }

  // ---- muscle highlights
  const H = {};
  const on = (k) => hl && hl.has(k);
  if (hl && hl.size) {
    const A = S.armR;
    const G = S.legR;
    if (front) {
      const B = S.armL;
      const J = S.legL;
      if (on('chest')) H.chest = band(S, 0.62, 0.95, (t) => wf(t) - 1.1, (t) => -(wf(t) - 1.1));
      if (on('abs')) H.abs = band(S, 0.1, 0.6, () => 3.7, () => -3.7);
      if (on('obliques'))
        H.obliques = band(S, 0.12, 0.56, (t) => wf(t) - 0.9, () => 3.9) + band(S, 0.12, 0.56, () => -3.9, (t) => -(wf(t) - 0.9));
      if (on('upperBack')) H.upperBack = band(S, 0.6, 0.97, (t) => wf(t) - 1.1, (t) => -(wf(t) - 1.1));
      if (on('lowerBack')) H.lowerBack = band(S, 0.1, 0.4, () => 3.7, () => -3.7);
      if (on('glutes')) H.glutes = circle(S.legR.root[0] + 1.2, S.legR.root[1], 4.4) + circle(S.legL.root[0] - 1.2, S.legL.root[1], 4.4);
      if (on('pelvicFloor')) H.pelvicFloor = circle(S.hip[0] - cosd(S.ang[0]) * 3.4, S.hip[1] - sind(S.ang[0]) * 3.4, 2.5);
      const full = (L, ra, rb, from, to) =>
        capsule(lerp(L.root[0], L.mid[0], from), lerp(L.root[1], L.mid[1], from), ra - 1, lerp(L.root[0], L.mid[0], to), lerp(L.root[1], L.mid[1], to), rb - 1);
      const lower = (L, ra, rb) =>
        capsule(lerp(L.mid[0], L.end[0], 0.08), lerp(L.mid[1], L.end[1], 0.08), ra - 0.9, lerp(L.mid[0], L.end[0], 0.9), lerp(L.mid[1], L.end[1], 0.9), rb - 0.9);
      if (on('quads') || on('hamstrings') || on('adductors'))
        H.quads = full(G, R.thighA - 0.4, R.thighB, 0.42, 0.95) + full(J, R.thighA - 0.4, R.thighB, 0.42, 0.95);
      if (on('calves')) H.calves = lower(G, R.shinA, R.shinB) + lower(J, R.shinA, R.shinB);
      if (on('shoulders')) H.shoulders = circle(A.root[0], A.root[1], 4.3) + circle(B.root[0], B.root[1], 4.3);
      if (on('biceps') || on('triceps')) H.biceps = full(A, R.uarmA, R.uarmB, 0.2, 0.92) + full(B, R.uarmA, R.uarmB, 0.2, 0.92);
      if (on('forearms')) H.forearms = lower(A, R.farmA, R.farmB) + lower(B, R.farmA, R.farmB);
    } else {
      if (on('chest')) H.chest = band(S, 0.56, 0.95, (t) => wf(t) - 1, () => 0.6);
      if (on('abs')) H.abs = band(S, 0.06, 0.56, (t) => wf(t) - 1, () => 0.6);
      if (on('obliques')) H.obliques = band(S, 0.14, 0.56, () => 2.6, () => -2.2);
      if (on('upperBack')) H.upperBack = band(S, 0.46, 0.96, () => -0.6, (t) => -(wb(t) - 1));
      if (on('lowerBack')) H.lowerBack = band(S, 0.2, 0.46, () => -0.6, (t) => -(wb(t) - 1));
      if (on('glutes')) {
        const a = S.ang[0];
        const nx = -cosd(a - 90);
        const ny = -sind(a - 90);
        const tx = cosd(a);
        const ty = sind(a);
        H.glutes = capsule(S.hip[0] + nx * 3.1 - tx * 2.0, S.hip[1] + ny * 3.1 - ty * 2.0, 2.7, S.hip[0] + nx * 2.7 + tx * 3.0, S.hip[1] + ny * 2.7 + ty * 3.0, 2.3);
      }
      if (on('pelvicFloor')) {
        const a = S.ang[0];
        H.pelvicFloor = capsule(S.hip[0] - cosd(a) * 3.9 - cosd(a - 90) * 1.6, S.hip[1] - sind(a) * 3.9 - sind(a - 90) * 1.6, 1.7, S.hip[0] - cosd(a) * 3.9 + cosd(a - 90) * 2.2, S.hip[1] - sind(a) * 3.9 + sind(a - 90) * 2.2, 1.7);
      }
      if (on('hipFlexors')) {
        const a = S.ang[0];
        H.hipFlexors = circle(S.hip[0] + cosd(a - 90) * 3 + cosd(a) * 0.5, S.hip[1] + sind(a - 90) * 3 + sind(a) * 0.5, 3.2);
      }
      if (on('quads')) H.quads = halfLimb(G.root[0], G.root[1], G.mid[0], G.mid[1], R.thighA, R.thighB, 1, 0.22, 0.94);
      if (on('hamstrings')) H.hamstrings = halfLimb(G.root[0], G.root[1], G.mid[0], G.mid[1], R.thighA, R.thighB, -1, 0.22, 0.94);
      if (on('calves')) H.calves = halfLimb(G.mid[0], G.mid[1], G.end[0], G.end[1], R.shinA + 0.6, R.shinB + 0.3, -1, 0.06, 0.8);
      if (on('shoulders')) H.shoulders = circle(lerp(A.root[0], A.mid[0], 0.06), lerp(A.root[1], A.mid[1], 0.06), 3.5);
      if (on('triceps')) H.triceps = halfLimb(A.root[0], A.root[1], A.mid[0], A.mid[1], R.uarmA, R.uarmB, -1, 0.26, 0.94);
      if (on('biceps')) H.biceps = halfLimb(A.root[0], A.root[1], A.mid[0], A.mid[1], R.uarmA, R.uarmB, 1, 0.26, 0.94);
      if (on('forearms')) H.forearms = capsule(lerp(A.mid[0], A.end[0], 0.1), lerp(A.mid[1], A.end[1], 0.1), R.farmA - 0.9, lerp(A.mid[0], A.end[0], 0.9), lerp(A.mid[1], A.end[1], 0.9), R.farmB - 0.9);
      if (on('neck')) H.neck = capsule(nb[0], nb[1], 2.4, lerp(nb[0], S.head[0], 0.55), lerp(nb[1], S.head[1], 0.55), 2.2);
    }
  }
  out.H = H;
  out.P = {};
  if (dyn && dyn.towel) {
    // a towel looped around a fixed anchor: one strip from each hand to the anchor point
    const tw = dyn.towel;
    out.P.towel = capsule(S.armL.end[0], S.armL.end[1], 1.1, tw.x, tw.y + 0.5, 0.9) + capsule(S.armR.end[0], S.armR.end[1], 1.2, tw.x, tw.y, 1);
  }
  if (dyn && dyn.bag) {
    // held in both hands, or in one hand when the prop says which ({ t: 'bag', hand: 'R' })
    const one = dyn.bag.hand === 'R' ? S.armR : dyn.bag.hand === 'L' ? S.armL : null;
    const cx = one ? one.tip[0] : (S.armR.tip[0] + S.armL.tip[0]) / 2;
    const top = (one ? one.tip[1] : (S.armR.tip[1] + S.armL.tip[1]) / 2) - 0.5;
    const x0 = cx - 6.5;
    const x1 = cx + 6.5;
    const y0 = top - 15;
    const r = 2.6;
    out.P.bag =
      `M${f(x0 + r)} ${f(y0)}H${f(x1 - r)}Q${f(x1)} ${f(y0)} ${f(x1)} ${f(y0 + r)}V${f(top - r)}Q${f(x1)} ${f(top)} ${f(x1 - r)} ${f(top)}` +
      `H${f(x0 + r)}Q${f(x0)} ${f(top)} ${f(x0)} ${f(top - r)}V${f(y0 + r)}Q${f(x0)} ${f(y0)} ${f(x0 + r)} ${f(y0)}Z` +
      `M${f(x0 + 2)} ${f(y0 + 5.2)}H${f(x1 - 2)}V${f(y0 + 6.4)}H${f(x0 + 2)}Z`;
  }
  return out;
}

function torsoCapBottom(S, wf, wb, front) {
  // rounded underside of the shorts, matching the torso's bottom cap
  const a = S.ang[0] - 90;
  const w0 = wf(0) + 0.25;
  const w1 = wb(0) + 0.25;
  const cap = front ? 3.6 : 2.6;
  const fx = S.sp[0][0] + cosd(a) * w0;
  const fy = S.sp[0][1] + sind(a) * w0;
  const kx = S.sp[0][0] - cosd(a) * w1;
  const ky = S.sp[0][1] - sind(a) * w1;
  const bx = -cosd(S.ang[0]) * (cap + 0.3);
  const by = -sind(S.ang[0]) * (cap + 0.3);
  return `M${f(kx)} ${f(ky)}C${f(kx + bx)} ${f(ky + by)} ${f(fx + bx)} ${f(fy + by)} ${f(fx)} ${f(fy)}Z`;
}

/* --------------------------------------------------------------- layering */

const HL_SIDE_TORSO = ['chest', 'abs', 'obliques', 'upperBack', 'lowerBack', 'neck'];
const HL_SIDE_HIP = ['glutes', 'hipFlexors', 'pelvicFloor'];
const HL_SIDE_LEG = ['quads', 'hamstrings', 'calves'];
const HL_SIDE_ARM = ['triceps', 'biceps', 'shoulders', 'forearms'];
const HL_FRONT_LEG = ['quads', 'calves'];
const HL_FRONT_TORSO = ['chest', 'abs', 'obliques', 'upperBack', 'lowerBack', 'glutes', 'pelvicFloor'];
const HL_FRONT_ARM = ['shoulders', 'biceps', 'forearms'];

function layers(front, dyn) {
  const L = [];
  const p = (k, c) => L.push([k, c]);
  const h = (list) => list.forEach((k) => L.push(['H.' + k, 'hl']));
  if (front) {
    for (const s of ['L', 'R']) {
      p('ft' + s, 'shoe');
      p('sn' + s, 'near');
      p('th' + s, 'near');
    }
    h(HL_FRONT_LEG);
    p('soL', 'cloth');
    p('soR', 'cloth');
    p('torso', 'body');
    h(HL_FRONT_TORSO);
    p('shorts', 'cloth');
    p('neck', 'near');
    p('head', 'near');
    p('hair', 'hair');
    for (const s of ['L', 'R']) {
      p('ua' + s, 'near');
      p('fa' + s, 'near');
      p('hd' + s, 'near');
    }
    h(HL_FRONT_ARM);
  } else {
    p('ftL', 'shoefar');
    p('cfL', 'far');
    p('snL', 'far');
    p('thL', 'far');
    p('soL', 'clothfar');
    p('hdL', 'far');
    p('faL', 'far');
    p('uaL', 'far');
    p('neck', 'neck');
    p('torso', 'body');
    h(HL_SIDE_TORSO);
    p('shorts', 'cloth');
    p('head', 'near');
    p('hair', 'hair');
    p('eye', 'eye');
    p('thR', 'near');
    p('cfR', 'near');
    p('snR', 'near');
    p('ftR', 'shoe');
    h(HL_SIDE_LEG);
    p('soR', 'cloth');
    h(HL_SIDE_HIP);
    p('uaR', 'near');
    p('faR', 'near');
    p('hdR', 'near');
    h(HL_SIDE_ARM);
  }
  if (dyn && dyn.towel) p('P.towel', 'towel');
  if (dyn && dyn.bag) p('P.bag', 'bag');
  return L;
}

const FILL = {
  near: 'url(#rg-near) #eef2f7',
  body: 'url(#rg-body) #dde3ec',
  neck: 'url(#rg-neck) #c9d1dc',
  far: 'url(#rg-far) #8591a3',
  hl: 'url(#rg-hl) #c8ff4d',
};
const pathTag = (cls, d) => `<path class="${cls}"${FILL[cls] ? ` fill="${FILL[cls]}"` : ''}${d ? ` d="${d}"` : ''}/>`;

let defsDone = false;
/** Shared gradients, injected once per document (bbox gradients read as light from above). */
export function ensureDefs() {
  if (defsDone || typeof document === 'undefined') return;
  defsDone = true;
  const s = document.createElementNS(SVGNS, 'svg');
  s.setAttribute('width', '0');
  s.setAttribute('height', '0');
  s.setAttribute('aria-hidden', 'true');
  s.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  const g = (id, lo, hi) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lo}"/><stop offset="1" stop-color="${hi}"/></linearGradient>`;
  s.innerHTML = `<defs>${g('rg-near', '#bcc6d4', '#ffffff')}${g('rg-body', '#b3bdcc', '#f2f5f9')}${g('rg-neck', '#aab4c3', '#d7dde6')}${g('rg-far', '#667182', '#99a4b5')}${g('rg-hl', '#9be83a', '#e2ff7a')}</defs>`;
  (document.body || document.documentElement).appendChild(s);
}

/* ------------------------------------------------------------------ props */

function propsMarkup(props, view) {
  let s = '';
  for (const p of props) {
    if (p.t === 'mat') {
      s += `<rect class="mat" x="${f(p.x0)}" y="-0.2" width="${f(p.x1 - p.x0)}" height="1.5" rx="0.75"/>`;
    } else if (p.t === 'wall') {
      const side = p.side || 1;
      const x = side > 0 ? p.x : p.x - 60;
      s += `<rect class="wall" x="${f(x)}" y="0" width="60" height="${f(view.h + 20)}"/>`;
      s += `<line class="walledge" x1="${f(p.x)}" y1="0" x2="${f(p.x)}" y2="${f(view.h + 20)}"/>`;
    } else if (p.t === 'box') {
      s += `<rect class="prop" x="${f(p.x0)}" y="0" width="${f(p.x1 - p.x0)}" height="${f(p.h)}" rx="${p.soft ? 3 : 1.4}"/>`;
      s += `<rect class="proptop" x="${f(p.x0)}" y="${f(p.h - 2.2)}" width="${f(p.x1 - p.x0)}" height="2.2" rx="1.1"/>`;
    } else if (p.t === 'chair') {
      const dirn = p.dir || 1; // +1: seat extends toward +x from p.x (front edge at p.x)
      const x0 = dirn > 0 ? p.x : p.x - 21;
      const sh = 23;
      s += `<rect class="prop" x="${f(x0 + 1.2)}" y="0" width="1.8" height="${sh - 2}"/>`;
      s += `<rect class="prop" x="${f(x0 + 18)}" y="0" width="1.8" height="${sh - 2}"/>`;
      s += `<rect class="proptop" x="${f(x0)}" y="${sh - 2.6}" width="21" height="2.6" rx="1.2"/>`;
      if (p.back !== false) {
        const bx = dirn > 0 ? x0 + 19.2 : x0;
        s += `<rect class="prop" x="${f(bx)}" y="${sh - 1}" width="1.8" height="${f(p.backH || 24)}" rx="0.9"/>`;
      }
    } else if (p.t === 'table') {
      const h = p.h || 38.5;
      s += `<rect class="prop" x="${f(p.x0 + 2)}" y="0" width="2" height="${f(h - 2)}"/>`;
      s += `<rect class="prop" x="${f(p.x1 - 4)}" y="0" width="2" height="${f(h - 2)}"/>`;
      s += `<rect class="proptop" x="${f(p.x0)}" y="${f(h - 2.6)}" width="${f(p.x1 - p.x0)}" height="2.6" rx="1.2"/>`;
    } else if (p.t === 'door') {
      s += `<rect class="prop" x="${f(p.x - 1.3)}" y="0" width="2.6" height="${f(view.h + 20)}"/>`;
    } else if (p.t === 'post') {
      // a fixed post or pole: free-standing, with a cap, so it cannot be read as a door
      const h = p.h || 96;
      s += `<rect class="prop" x="${f(p.x - 1.7)}" y="0" width="3.4" height="${f(h)}" rx="1.2"/>`;
      s += `<rect class="proptop" x="${f(p.x - 2.6)}" y="${f(h - 2.4)}" width="5.2" height="2.4" rx="1.2"/>`;
      s += `<rect class="proptop" x="${f(p.x - 3.4)}" y="0" width="6.8" height="1.8" rx="0.9"/>`;
    }
  }
  return s;
}

/* --------------------------------------------------------------- framing */

function frameView(bb, aspect, pad = 8) {
  const lowY = Math.min(0, bb.minY);
  const contentH = bb.maxY - lowY;
  let w = bb.maxX - bb.minX + pad * 2;
  let h = contentH + pad * 2 + 3;
  const minH = 66;
  if (h < minH) h = minH;
  if (w < minH * aspect) w = minH * aspect;
  if (w / h > aspect) h = w / aspect;
  else w = h * aspect;
  const cx = (bb.minX + bb.maxX) / 2;
  const below = Math.max(pad + 3, (h - contentH) * 0.42);
  const bottom = lowY - below;
  return { x: cx - w / 2, w, h, bottom, top: bottom + h };
}

function shellMarkup(c, view) {
  // everything static: floor, props; drawn inside the y-up group
  const fl = `<rect class="floorfill" x="${f(view.x - 5)}" y="${f(view.bottom - 5)}" width="${f(view.w + 10)}" height="${f(-view.bottom + 5)}"/>`;
  const line = `<line class="floorline" x1="${f(view.x - 5)}" y1="0" x2="${f(view.x + view.w + 5)}" y2="0"/>`;
  return fl + propsMarkup(c.props, view) + line;
}

function shadowAttrs(S) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  const pts = [S.hip, S.chest, S.head, S.armR.end, S.armL.end, S.legR.end, S.legL.end, S.legR.mid, S.legL.mid];
  for (const p of pts) {
    if (p[0] < minX) minX = p[0];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] < minY) minY = p[1];
  }
  const low = Math.min(S.legR.end[1], S.legL.end[1], S.hip[1] - 6, S.armR.end[1], S.armL.end[1]);
  const air = clamp((low - D.ankleH) / 14, 0, 1);
  return { cx: f((minX + maxX) / 2), rx: f(Math.max(9, (maxX - minX) / 2 + 4) * (1 - air * 0.35)), op: f(0.34 * (1 - air * 0.6)) };
}

/** Static SVG markup of one keyframe (or a time) — used for thumbnails and step strips. */
export function figureSVG(def, opts = {}) {
  ensureDefs();
  const c = compile(def);
  const aspect = opts.aspect || 1.25;
  const view = frameView(c.bbox, aspect);
  const S =
    opts.time != null
      ? skeletonAt(c, opts.time)
      : (() => {
          const fr = c.frames[Math.min(c.frames.length - 1, opts.frame || 0)];
          return solve(fr.N, c.front);
        })();
  const hl = opts.hl === false ? null : new Set(c.hl);
  const paths = drawPaths(S, hl, c.dyn);
  const sh = shadowAttrs(S);
  let body = '';
  for (const [k, cls] of layers(c.front, c.dyn)) {
    const d = k.charCodeAt(1) === 46 ? paths[k[0]][k.slice(2)] : paths[k];
    if (d) body += pathTag(cls, d);
  }
  return (
    `<svg class="rig${opts.cls ? ' ' + opts.cls : ''}" viewBox="${f(view.x)} ${f(-view.top)} ${f(view.w)} ${f(view.h)}" xmlns="${SVGNS}" aria-hidden="true">` +
    `<g transform="matrix(1 0 0 -1 0 0)">${shellMarkup(c, view)}` +
    `<ellipse class="shadow" cx="${sh.cx}" cy="0" rx="${sh.rx}" ry="1.7" opacity="${sh.op}"/>${body}</g></svg>`
  );
}

/* ------------------------------------------------------------- live figure */

const active = new Set();
let rafId = 0;
let lastT = 0;

function tick(now) {
  rafId = 0;
  let dt = (now - lastT) / 1000;
  lastT = now;
  if (dt > 0.12 || dt < 0) dt = 0.016;
  for (const fg of active) fg._step(dt);
  if (active.size) rafId = requestAnimationFrame(tick);
}

function ensureLoop() {
  if (!rafId && active.size) {
    lastT = performance.now();
    rafId = requestAnimationFrame(tick);
  }
}

/** A live, animated figure mounted in `host`. */
export class Figure {
  constructor(host, def, opts = {}) {
    this.host = host;
    this.opts = { aspect: 1.25, autoplay: true, speed: 1, hl: true, ...opts };
    this.speed = this.opts.speed;
    this.playing = false;
    this.time = 0;
    this.cycle = 0;
    this.segIndex = -1;
    this.onCycle = null;
    this.onSeg = null;
    ensureDefs();
    this.svg = document.createElementNS(SVGNS, 'svg');
    this.svg.setAttribute('class', 'rig');
    this.svg.setAttribute('aria-hidden', 'true');
    host.appendChild(this.svg);
    if (def) this.setAnim(def);
  }

  setAnim(def, keepTime = false) {
    const c = compile(def);
    this.c = c;
    const view = frameView(c.bbox, this.opts.aspect);
    this.view = view;
    this.svg.setAttribute('viewBox', `${f(view.x)} ${f(-view.top)} ${f(view.w)} ${f(view.h)}`);
    let inner = shellMarkup(c, view) + '<ellipse class="shadow" cy="0" ry="1.7"/>';
    const ls = layers(c.front, c.dyn);
    for (const [, cls] of ls) inner += pathTag(cls);
    this.svg.innerHTML = `<g transform="matrix(1 0 0 -1 0 0)">${inner}</g>`;
    const g = this.svg.firstChild;
    this.shadow = g.querySelector('.shadow');
    const nodes = g.querySelectorAll('path');
    this.nodes = ls.map(([k], i) => ({ k, el: nodes[i], last: null }));
    this.hl = this.opts.hl ? new Set(c.hl) : null;
    if (!keepTime) {
      this.time = 0;
      this.cycle = 0;
    }
    this.segIndex = -1;
    this.draw();
    if (this.opts.autoplay) this.play();
  }

  setHighlight(on) {
    this.hl = on ? new Set(this.c.hl) : null;
    this.draw();
  }

  play() {
    if (this.playing) return;
    this.playing = true;
    active.add(this);
    ensureLoop();
  }

  pause() {
    this.playing = false;
    active.delete(this);
  }

  restart() {
    this.time = 0;
    this.cycle = 0;
    this.segIndex = -1;
    this.draw();
  }

  _step(dt) {
    if (!this.svg.isConnected) {
      this.pause();
      return;
    }
    this.time += dt * this.speed;
    const cyc = Math.floor(this.time / this.c.total);
    if (cyc !== this.cycle) {
      this.cycle = cyc;
      if (this.onCycle) this.onCycle(cyc);
    }
    this.draw();
  }

  draw() {
    const c = this.c;
    if (!c) return;
    const [sg, , idx] = segAt(c, this.time);
    if (idx !== this.segIndex) {
      this.segIndex = idx;
      if (this.onSeg) this.onSeg(sg, c.frames[sg.b], c.frames[sg.a]);
    }
    const S = skeletonAt(c, this.time);
    const paths = drawPaths(S, this.hl, c.dyn);
    for (const n of this.nodes) {
      const d = (n.k.charCodeAt(1) === 46 ? paths[n.k[0]][n.k.slice(2)] : paths[n.k]) || '';
      if (d !== n.last) {
        n.el.setAttribute('d', d);
        n.last = d;
      }
    }
    const sh = shadowAttrs(S);
    this.shadow.setAttribute('cx', sh.cx);
    this.shadow.setAttribute('rx', sh.rx);
    this.shadow.setAttribute('opacity', sh.op);
  }

  destroy() {
    this.pause();
    this.svg.remove();
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) ensureLoop();
  });
}
