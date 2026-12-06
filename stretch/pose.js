/* HITALL desk-stretch routine and pose matching.
   Edit STRETCH_ROUTINE to reorder or drop moves. Each id lives in STRETCH_MOVES
   (name, hint, holdMs) and CHECKS (what a matching pose looks like).

   Landmarks are normalised 0–1, y grows downward, and left/right are the
   person's own left and right. Visibility v is 0–1; omit it to treat the
   joint as visible. Apple Vision uses y-up — pass those through
   landmarksFromVision, which flips y and maps confidence.

   Nothing here touches the camera, the network, or the DOM. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.HitallPose = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MIN_V = 0.4;

  /* About two minutes: seven holds of 15s, plus a short intro and a ding between them. */
  const STRETCH_ROUTINE = [
    'neckTiltL',
    'neckTiltR',
    'overheadReach',
    'crossBody',
    'chestOpener',
    'wristStretch',
    'seatedTwist',
  ];

  const STRETCH_MOVES = {
    neckTiltL: {
      holdMs: 15000,
      name: { en: 'Neck tilt, left', zh: '颈部侧倾 · 左', zh_TW: '頸部側傾 · 左' },
      hint: {
        en: 'Sit or stand tall. Drop your left ear toward your left shoulder and let the other shoulder relax.',
        zh: '坐直或站直。左耳靠向左肩，另一侧肩膀放松下沉。',
        zh_TW: '坐直或站直。左耳靠向左肩，另一側肩膀放鬆下沉。',
      },
    },
    neckTiltR: {
      holdMs: 15000,
      name: { en: 'Neck tilt, right', zh: '颈部侧倾 · 右', zh_TW: '頸部側傾 · 右' },
      hint: {
        en: 'Sit or stand tall. Drop your right ear toward your right shoulder and let the other shoulder relax.',
        zh: '坐直或站直。右耳靠向右肩，另一侧肩膀放松下沉。',
        zh_TW: '坐直或站直。右耳靠向右肩，另一側肩膀放鬆下沉。',
      },
    },
    overheadReach: {
      holdMs: 15000,
      name: { en: 'Overhead reach', zh: '双臂上举', zh_TW: '雙臂上舉' },
      hint: {
        en: 'Reach both arms up beside your ears. A small side bend is welcome. Sit back if your hands leave the frame.',
        zh: '双臂向上举到耳朵旁边。可以轻轻侧弯。如果手离开画面，就稍微坐远一点。',
        zh_TW: '雙臂向上舉到耳朵旁邊。可以輕輕側彎。如果手離開畫面，就稍微坐遠一點。',
      },
    },
    crossBody: {
      holdMs: 15000,
      name: { en: 'Cross-body shoulder', zh: '肩部交叉拉伸', zh_TW: '肩部交叉伸展' },
      hint: {
        en: 'Bring one arm across your chest and hold it there with the other hand. Either arm counts.',
        zh: '一只手臂收到胸前，用另一只手轻轻扶住。左右都可以。',
        zh_TW: '一隻手臂收到胸前，用另一隻手輕輕扶住。左右都可以。',
      },
    },
    chestOpener: {
      holdMs: 15000,
      name: { en: 'Chest opener', zh: '开胸', zh_TW: '開胸' },
      hint: {
        en: 'Clasp your hands behind you, or hold the chair, and draw your elbows back so your chest opens.',
        zh: '双手在身后交握，或扶住椅背，手肘向后打开胸口。',
        zh_TW: '雙手在身後交握，或扶住椅背，手肘向後打開胸口。',
      },
    },
    wristStretch: {
      holdMs: 15000,
      name: { en: 'Wrist stretch', zh: '手腕拉伸', zh_TW: '手腕伸展' },
      hint: {
        en: 'Extend one arm, palm facing out, and gently pull that hand back with the other. Either arm counts.',
        zh: '伸出一只手臂，掌心向外，用另一只手轻轻把这只手拉回。左右都可以。',
        zh_TW: '伸出一隻手臂，掌心向外，用另一隻手輕輕把這隻手拉回。左右都可以。',
      },
    },
    seatedTwist: {
      holdMs: 15000,
      name: { en: 'Seated twist', zh: '坐姿转体', zh_TW: '坐姿轉體' },
      hint: {
        en: 'Sit tall, keep your hips facing forward, and rotate your chest so one shoulder comes toward the camera.',
        zh: '坐直，髋部朝前，转动胸口，让一侧肩膀朝向摄像头。',
        zh_TW: '坐直，髖部朝前，轉動胸口，讓一側肩膀朝向相機。',
      },
    },
  };

  const INTRO_MS = 1400;
  const CELEBRATE_MS = 900;

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  /* Interior angle at b, in degrees. */
  function angleAt(a, b, c) {
    if (!a || !b || !c) return null;
    const ux = a.x - b.x, uy = a.y - b.y;
    const vx = c.x - b.x, vy = c.y - b.y;
    const nu = Math.hypot(ux, uy), nv = Math.hypot(vx, vy);
    if (nu < 1e-4 || nv < 1e-4) return null;
    const cos = Math.min(1, Math.max(-1, (ux * vx + uy * vy) / (nu * nv)));
    return Math.acos(cos) * 180 / Math.PI;
  }

  function finitePoint(p) {
    return !!p && Number.isFinite(p.x) && Number.isFinite(p.y);
  }

  function seen(lm, keys, minV) {
    const min = minV == null ? MIN_V : minV;
    if (!lm) return false;
    for (let i = 0; i < keys.length; i++) {
      const p = lm[keys[i]];
      if (!finitePoint(p)) return false;
      if (p.v != null && !(p.v >= min)) return false;
    }
    return true;
  }

  function clamp01(n) { return Math.max(0, Math.min(1, n)); }

  function pack(ok, feedback, score, isSeen) {
    return {
      ok: !!ok,
      feedback: ok ? 'stretchFeedbackHold' : feedback,
      score: ok ? 1 : clamp01(score || 0),
      seen: !!isSeen,
    };
  }

  function shoulderWidth(lm) {
    return dist(lm.leftShoulder, lm.rightShoulder);
  }

  /* Degrees the nose leans toward the named shoulder, from straight up.
     Positive means toward that shoulder. */
  function tiltToward(lm, side) {
    const L = lm.leftShoulder, R = lm.rightShoulder, N = lm.nose;
    const midX = (L.x + R.x) / 2, midY = (L.y + R.y) / 2;
    const signed = Math.atan2(N.x - midX, -(N.y - midY)) * 180 / Math.PI;
    const target = side === 'left' ? L : R;
    const other = side === 'left' ? R : L;
    const sign = target.x >= other.x ? 1 : -1;
    return signed * sign;
  }

  function checkNeck(lm, side) {
    if (!seen(lm, ['nose', 'leftShoulder', 'rightShoulder'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    const sw = shoulderWidth(lm);
    if (sw < 0.08) return pack(false, 'stretchFeedbackFrame', 0, false);
    const tilt = tiltToward(lm, side);
    const minDeg = 16;
    if (tilt < -10) return pack(false, 'stretchFeedbackNeckSide', 0, true);
    const midY = (lm.leftShoulder.y + lm.rightShoulder.y) / 2;
    if (lm.nose.y > midY + 0.04) return pack(false, 'stretchFeedbackNeckMore', clamp01(Math.max(0, tilt) / minDeg), true);
    if (tilt < minDeg) return pack(false, 'stretchFeedbackNeckMore', clamp01(tilt / minDeg), true);
    return pack(true);
  }

  function checkOverhead(lm) {
    const upper = ['nose', 'leftShoulder', 'rightShoulder'];
    if (!seen(lm, upper)) return pack(false, 'stretchFeedbackFrame', 0, false);
    const arms = ['leftElbow', 'rightElbow', 'leftWrist', 'rightWrist'];
    if (!seen(lm, arms)) return pack(false, 'stretchFeedbackHands', 0.25, true);
    const upL = lm.leftWrist.y < lm.nose.y - 0.01;
    const upR = lm.rightWrist.y < lm.nose.y - 0.01;
    if (!upL || !upR) {
      const part = (lm.leftWrist.y < lm.leftShoulder.y ? 0.25 : 0) + (lm.rightWrist.y < lm.rightShoulder.y ? 0.25 : 0);
      return pack(false, 'stretchFeedbackArmsHigher', part + (upL || upR ? 0.25 : 0), true);
    }
    const angL = angleAt(lm.leftShoulder, lm.leftElbow, lm.leftWrist);
    const angR = angleAt(lm.rightShoulder, lm.rightElbow, lm.rightWrist);
    if ((angL != null && angL < 145) || (angR != null && angR < 145)) return pack(false, 'stretchFeedbackElbows', 0.8, true);
    return pack(true);
  }

  function checkCross(lm) {
    if (!seen(lm, ['leftShoulder', 'rightShoulder'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    if (!seen(lm, ['leftElbow', 'rightElbow', 'leftWrist', 'rightWrist'])) return pack(false, 'stretchFeedbackAcross', 0.2, true);
    const sw = shoulderWidth(lm);
    if (sw < 0.08) return pack(false, 'stretchFeedbackFrame', 0, false);
    const dL = dist(lm.leftWrist, lm.rightShoulder) / sw;
    const dR = dist(lm.rightWrist, lm.leftShoulder) / sw;
    const best = Math.min(dL, dR);
    const score = clamp01((1.2 - best) / (1.2 - 0.72));
    if (best > 0.72) return pack(false, 'stretchFeedbackAcross', score, true);
    return pack(true);
  }

  /* How far an elbow sits outside its shoulder, as a fraction of shoulder width. */
  function flareSum(lm) {
    const mid = (lm.leftShoulder.x + lm.rightShoulder.x) / 2;
    const sw = shoulderWidth(lm) || 1;
    const extra = (side) => {
      const sh = lm[side + 'Shoulder'], el = lm[side + 'Elbow'];
      return Math.abs(el.x - mid) - Math.abs(sh.x - mid);
    };
    return (extra('left') + extra('right')) / sw;
  }

  function checkChest(lm) {
    if (!seen(lm, ['leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    const sw = shoulderWidth(lm);
    if (sw < 0.08) return pack(false, 'stretchFeedbackFrame', 0, false);
    const fl = flareSum(lm);
    const wristsOk = seen(lm, ['leftWrist', 'rightWrist'], 0.35);
    if (!wristsOk) {
      /* Hands clasped behind the chair often leave the frame. Elbows still have to be wide,
         wider than a resting arm, so hanging arms don't count. */
      if (fl < 0.7) return pack(false, 'stretchFeedbackElbowsOut', clamp01(fl / 0.7), true);
      return pack(true);
    }
    const wd = dist(lm.leftWrist, lm.rightWrist) / sw;
    const low = lm.leftWrist.y > lm.leftShoulder.y - 0.02 && lm.rightWrist.y > lm.rightShoulder.y - 0.02;
    if (fl < 0.35) return pack(false, 'stretchFeedbackElbowsOut', clamp01(fl / 0.35) * 0.7, true);
    if (wd > 0.62 || !low) return pack(false, 'stretchFeedbackChest', 0.65, true);
    return pack(true);
  }

  function checkWrist(lm) {
    const need = ['leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftWrist', 'rightWrist'];
    if (!seen(lm, ['leftShoulder', 'rightShoulder'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    if (!seen(lm, need)) return pack(false, 'stretchFeedbackWrist', 0.15, true);
    const sw = shoulderWidth(lm);
    if (sw < 0.08) return pack(false, 'stretchFeedbackFrame', 0, false);
    function sideOK(side, other) {
      const s = lm[side + 'Shoulder'], e = lm[side + 'Elbow'], w = lm[side + 'Wrist'];
      const ang = angleAt(s, e, w);
      const reach = dist(s, w) / sw;
      const level = Math.abs(w.y - s.y) < 0.18;
      const close = dist(w, other) / sw < 0.45;
      return ang != null && ang >= 140 && reach >= 0.55 && level && close;
    }
    if (sideOK('left', lm.rightWrist) || sideOK('right', lm.leftWrist)) return pack(true);
    return pack(false, 'stretchFeedbackWrist', 0.4, true);
  }

  function parallelDegrees(a, b) {
    let d = Math.abs(a - b);
    while (d > Math.PI) d -= 2 * Math.PI;
    d = Math.abs(d);
    if (d > Math.PI / 2) d = Math.PI - d;
    return d * 180 / Math.PI;
  }

  function checkTwist(lm) {
    if (!seen(lm, ['leftShoulder', 'rightShoulder'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    if (shoulderWidth(lm) < 0.08) return pack(false, 'stretchFeedbackFrame', 0, false);
    const shoulderAng = Math.atan2(lm.rightShoulder.y - lm.leftShoulder.y, lm.rightShoulder.x - lm.leftShoulder.x);
    let ref = 0;
    if (seen(lm, ['leftHip', 'rightHip'], 0.35)) {
      ref = Math.atan2(lm.rightHip.y - lm.leftHip.y, lm.rightHip.x - lm.leftHip.x);
    }
    const deg = parallelDegrees(shoulderAng, ref);
    const minDeg = 14;
    if (deg < minDeg) return pack(false, 'stretchFeedbackTwist', clamp01(deg / minDeg), true);
    return pack(true);
  }

  const CHECKS = {
    neckTiltL: (lm) => checkNeck(lm, 'left'),
    neckTiltR: (lm) => checkNeck(lm, 'right'),
    overheadReach: checkOverhead,
    crossBody: checkCross,
    chestOpener: checkChest,
    wristStretch: checkWrist,
    seatedTwist: checkTwist,
  };

  function evaluatePose(landmarks, moveId) {
    try {
      const check = CHECKS[moveId];
      if (!check || !STRETCH_MOVES[moveId]) return pack(false, 'stretchFeedbackFrame', 0, false);
      if (!landmarks || typeof landmarks !== 'object') return pack(false, 'stretchFeedbackFrame', 0, false);
      return check(landmarks);
    } catch (e) {
      return pack(false, 'stretchFeedbackFrame', 0, false);
    }
  }

  /* Vision recognised points: x/y normalised, origin bottom-left, c = confidence. */
  function landmarksFromVision(points) {
    if (!points || typeof points !== 'object') return {};
    const out = {};
    const keys = Object.keys(points);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const p = points[key];
      if (!p || !Number.isFinite(+p.x) || !Number.isFinite(+p.y)) continue;
      const c = p.c == null ? (p.v == null ? 1 : +p.v) : +p.c;
      if (!(c > 0.05)) continue;
      out[key] = { x: +p.x, y: 1 - (+p.y), v: c };
    }
    return out;
  }

  function routineTimelineMs(opts) {
    const intro = opts && opts.introMs != null ? opts.introMs : INTRO_MS;
    const celebrate = opts && opts.celebrateMs != null ? opts.celebrateMs : CELEBRATE_MS;
    const ids = (opts && opts.routine) || STRETCH_ROUTINE;
    let holds = 0;
    for (let i = 0; i < ids.length; i++) holds += STRETCH_MOVES[ids[i]].holdMs;
    return holds + ids.length * intro + Math.max(0, ids.length - 1) * celebrate;
  }

  function withJoints(base, patch) {
    const out = {};
    const keys = Object.keys(base);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      out[k] = { x: base[k].x, y: base[k].y, v: base[k].v };
    }
    const extra = Object.keys(patch || {});
    for (let i = 0; i < extra.length; i++) {
      const k = extra[i];
      const prev = out[k] || { x: 0, y: 0, v: 1 };
      out[k] = {
        x: patch[k].x != null ? patch[k].x : prev.x,
        y: patch[k].y != null ? patch[k].y : prev.y,
        v: patch[k].v != null ? patch[k].v : 1,
      };
    }
    return out;
  }

  /* A seated person filling a laptop camera. Person's left is image-right. */
  const NEUTRAL = {
    nose: { x: 0.50, y: 0.30, v: 1 },
    leftEar: { x: 0.57, y: 0.32, v: 1 },
    rightEar: { x: 0.43, y: 0.32, v: 1 },
    leftEye: { x: 0.53, y: 0.29, v: 1 },
    rightEye: { x: 0.47, y: 0.29, v: 1 },
    leftShoulder: { x: 0.68, y: 0.48, v: 1 },
    rightShoulder: { x: 0.32, y: 0.48, v: 1 },
    leftElbow: { x: 0.76, y: 0.64, v: 1 },
    rightElbow: { x: 0.24, y: 0.64, v: 1 },
    leftWrist: { x: 0.74, y: 0.80, v: 1 },
    rightWrist: { x: 0.26, y: 0.80, v: 1 },
    leftHip: { x: 0.60, y: 0.84, v: 1 },
    rightHip: { x: 0.40, y: 0.84, v: 1 },
  };

  const SAMPLE_POSES = {
    neutral: NEUTRAL,
    neckTiltL: withJoints(NEUTRAL, { nose: { x: 0.60, y: 0.40 }, leftEar: { x: 0.64, y: 0.42 }, rightEar: { x: 0.52, y: 0.34 } }),
    neckTiltR: withJoints(NEUTRAL, { nose: { x: 0.40, y: 0.40 }, rightEar: { x: 0.36, y: 0.42 }, leftEar: { x: 0.48, y: 0.34 } }),
    overheadReach: withJoints(NEUTRAL, {
      leftElbow: { x: 0.64, y: 0.18 }, leftWrist: { x: 0.62, y: 0.08 },
      rightElbow: { x: 0.36, y: 0.18 }, rightWrist: { x: 0.38, y: 0.08 },
    }),
    crossBody: withJoints(NEUTRAL, {
      leftElbow: { x: 0.52, y: 0.56 }, leftWrist: { x: 0.36, y: 0.50 },
    }),
    chestOpener: withJoints(NEUTRAL, {
      leftElbow: { x: 0.88, y: 0.52 }, rightElbow: { x: 0.12, y: 0.52 },
      leftWrist: { x: 0.48, y: 0.70 }, rightWrist: { x: 0.52, y: 0.70 },
    }),
    wristStretch: withJoints(NEUTRAL, {
      leftElbow: { x: 0.84, y: 0.49 }, leftWrist: { x: 0.98, y: 0.50 },
      rightElbow: { x: 0.78, y: 0.56 }, rightWrist: { x: 0.94, y: 0.52 },
    }),
    seatedTwist: withJoints(NEUTRAL, {
      leftShoulder: { x: 0.66, y: 0.42 }, rightShoulder: { x: 0.36, y: 0.56 },
      leftElbow: { x: 0.78, y: 0.58 }, rightElbow: { x: 0.28, y: 0.70 },
      leftWrist: { x: 0.76, y: 0.74 }, rightWrist: { x: 0.30, y: 0.84 },
    }),
  };

  const POSE_FEEDBACK_KEYS = [
    'stretchFeedbackHold', 'stretchFeedbackFrame', 'stretchFeedbackHands',
    'stretchFeedbackNeckMore', 'stretchFeedbackNeckSide', 'stretchFeedbackArmsHigher',
    'stretchFeedbackElbows', 'stretchFeedbackAcross', 'stretchFeedbackChest',
    'stretchFeedbackElbowsOut', 'stretchFeedbackWrist', 'stretchFeedbackTwist',
  ];

  return {
    STRETCH_ROUTINE: STRETCH_ROUTINE,
    STRETCH_MOVES: STRETCH_MOVES,
    SAMPLE_POSES: SAMPLE_POSES,
    POSE_FEEDBACK_KEYS: POSE_FEEDBACK_KEYS,
    INTRO_MS: INTRO_MS,
    CELEBRATE_MS: CELEBRATE_MS,
    evaluatePose: evaluatePose,
    landmarksFromVision: landmarksFromVision,
    angleAt: angleAt,
    routineTimelineMs: routineTimelineMs,
    withJoints: withJoints,
  };
});
