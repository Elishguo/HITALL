/* HITALL stretch routines and pose matching.
   Desk (default) is an upper-body sequence you can do seated or standing.
   Standing adds the leg holds. Edit STRETCH_ROUTINES to reorder moves.
   Each id lives in STRETCH_MOVES (name, hint, holdMs, optional timer)
   and CHECKS (what a matching pose looks like).

   Landmarks are normalised 0–1, y grows downward, and left/right are the
   person's own left and right. Visibility v is 0–1; omit it to treat the
   joint as visible. Apple Vision uses y-up — pass those through
   landmarksFromVision, which flips y and maps confidence.

   Nothing here touches the camera, the network, or the DOM.
   Inspired by common desk stretches. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.HitallPose = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MIN_V = 0.4;
  const HOLD = 12000;
  const HOLD_LEG = 15000;

  function move(holdMs, name, hint, extra) {
    const m = { holdMs: holdMs, name: name, hint: hint };
    if (extra) for (const k in extra) m[k] = extra[k];
    return m;
  }

  const STRETCH_MOVES = {
    neckTiltL: move(HOLD, {
      en: 'Neck tilt, left', zh: '颈部侧倾 · 左', zh_TW: '頸部側傾 · 左',
    }, {
      en: 'Sit or stand tall. Drop your left ear toward your left shoulder and let the other shoulder sink.',
      zh: '坐直或站直。左耳靠向左肩，另一侧肩膀下沉。',
      zh_TW: '坐直或站直。左耳靠向左肩，另一側肩膀下沉。',
    }),
    neckTiltR: move(HOLD, {
      en: 'Neck tilt, right', zh: '颈部侧倾 · 右', zh_TW: '頸部側傾 · 右',
    }, {
      en: 'Sit or stand tall. Drop your right ear toward your right shoulder and let the other shoulder sink.',
      zh: '坐直或站直。右耳靠向右肩，另一侧肩膀下沉。',
      zh_TW: '坐直或站直。右耳靠向右肩，另一側肩膀下沉。',
    }),
    neckDiagL: move(HOLD, {
      en: 'Neck diagonal, left', zh: '颈部斜向拉伸 · 左', zh_TW: '頸部斜向伸展 · 左',
    }, {
      en: 'Put one hand on the back of your head and ease your left ear down and slightly forward.',
      zh: '一只手托住后脑，让左耳向前下方轻轻带。',
      zh_TW: '一隻手托住後腦，讓左耳向前下方輕輕帶。',
    }),
    neckDiagR: move(HOLD, {
      en: 'Neck diagonal, right', zh: '颈部斜向拉伸 · 右', zh_TW: '頸部斜向伸展 · 右',
    }, {
      en: 'Put one hand on the back of your head and ease your right ear down and slightly forward.',
      zh: '一只手托住后脑，让右耳向前下方轻轻带。',
      zh_TW: '一隻手托住後腦，讓右耳向前下方輕輕帶。',
    }),
    handsBehindHead: move(HOLD, {
      en: 'Hands behind head', zh: '抱头开胸', zh_TW: '抱頭開胸',
    }, {
      en: 'Clasp your hands behind your head. Press the elbows wide and slightly back, and lift the chest.',
      zh: '双手抱在脑后，手肘向两侧并稍向后打开，胸口上提。',
      zh_TW: '雙手抱在腦後，手肘向兩側並稍向後打開，胸口上提。',
    }),
    tricepsL: move(HOLD, {
      en: 'Overhead triceps, left', zh: '脑后拉伸 · 左', zh_TW: '腦後伸展 · 左',
    }, {
      en: 'Bend your left arm behind your head. The other hand gently draws that elbow, with a small lean if you like.',
      zh: '左臂弯到脑后，另一只手轻轻拉肘，可以微微侧倾。',
      zh_TW: '左臂彎到腦後，另一隻手輕輕拉肘，可以微微側傾。',
    }),
    tricepsR: move(HOLD, {
      en: 'Overhead triceps, right', zh: '脑后拉伸 · 右', zh_TW: '腦後伸展 · 右',
    }, {
      en: 'Bend your right arm behind your head. The other hand gently draws that elbow, with a small lean if you like.',
      zh: '右臂弯到脑后，另一只手轻轻拉肘，可以微微侧倾。',
      zh_TW: '右臂彎到腦後，另一隻手輕輕拉肘，可以微微側傾。',
    }),
    armsWide: move(HOLD, {
      en: 'Arms wide', zh: '双臂侧展', zh_TW: '雙臂側展',
    }, {
      en: 'Open both arms wide and slightly down. Lift the chest and soften the shoulders.',
      zh: '双臂向侧下方打开，胸口上提，肩膀放松。',
      zh_TW: '雙臂向側下方打開，胸口上提，肩膀放鬆。',
    }),
    crossL: move(HOLD, {
      en: 'Cross-body, left', zh: '左肩交叉拉伸', zh_TW: '左肩交叉伸展',
    }, {
      en: 'Bring your left arm across your chest and hold it there with the other hand.',
      zh: '左臂收到胸前，用另一只手轻轻扶住。',
      zh_TW: '左臂收到胸前，用另一隻手輕輕扶住。',
    }),
    crossR: move(HOLD, {
      en: 'Cross-body, right', zh: '右肩交叉拉伸', zh_TW: '右肩交叉伸展',
    }, {
      en: 'Bring your right arm across your chest and hold it there with the other hand.',
      zh: '右臂收到胸前，用另一只手轻轻扶住。',
      zh_TW: '右臂收到胸前，用另一隻手輕輕扶住。',
    }),
    sideBendL: move(HOLD, {
      en: 'Side bend, left', zh: '体侧拉伸 · 左', zh_TW: '體側伸展 · 左',
    }, {
      en: 'Reach your right arm overhead and bend gently to the left. The other hand can rest on your hip.',
      zh: '右臂举过头顶，向左侧轻轻弯。另一只手可以扶在髋上。',
      zh_TW: '右臂舉過頭頂，向左側輕輕彎。另一隻手可以扶在髖上。',
    }),
    sideBendR: move(HOLD, {
      en: 'Side bend, right', zh: '体侧拉伸 · 右', zh_TW: '體側伸展 · 右',
    }, {
      en: 'Reach your left arm overhead and bend gently to the right. The other hand can rest on your hip.',
      zh: '左臂举过头顶，向右侧轻轻弯。另一只手可以扶在髋上。',
      zh_TW: '左臂舉過頭頂，向右側輕輕彎。另一隻手可以扶在髖上。',
    }),
    armSwing: move(HOLD, {
      en: 'Loose arm swings', zh: '放松甩臂', zh_TW: '放鬆甩臂',
    }, {
      en: 'Let both arms swing loosely across the body. This one runs on a timer.',
      zh: '双臂在身前轻松地甩一甩。这一式按时间进行。',
      zh_TW: '雙臂在身前輕鬆地甩一甩。這一式按時間進行。',
    }, { timer: true }),
    openBreath: move(HOLD, {
      en: 'Open arms, breathe', zh: '开臂呼吸', zh_TW: '開臂呼吸',
    }, {
      en: 'Open your arms to the sides, lift the chest, and take an easy breath.',
      zh: '双臂向两侧打开，胸口上提，慢慢呼吸。',
      zh_TW: '雙臂向兩側打開，胸口上提，慢慢呼吸。',
    }),
    quadL: move(HOLD_LEG, {
      en: 'Quad stretch, left', zh: '股四头肌拉伸 · 左', zh_TW: '股四頭肌伸展 · 左',
    }, {
      en: 'Stand tall, bend your left knee, and bring that foot up toward your hip. Hold a chair if you need it.',
      zh: '站直，左膝弯曲，把左脚带向髋部。需要的话可以扶一把椅子。',
      zh_TW: '站直，左膝彎曲，把左腳帶向髖部。需要的話可以扶一把椅子。',
    }),
    quadR: move(HOLD_LEG, {
      en: 'Quad stretch, right', zh: '股四头肌拉伸 · 右', zh_TW: '股四頭肌伸展 · 右',
    }, {
      en: 'Stand tall, bend your right knee, and bring that foot up toward your hip. Hold a chair if you need it.',
      zh: '站直，右膝弯曲，把右脚带向髋部。需要的话可以扶一把椅子。',
      zh_TW: '站直，右膝彎曲，把右腳帶向髖部。需要的話可以扶一把椅子。',
    }),
    lungeL: move(HOLD_LEG, {
      en: 'Hip flexor lunge, left', zh: '低弓步髋屈肌 · 左', zh_TW: '低弓步髖屈肌 · 左',
    }, {
      en: 'Step your right foot back, bend the left knee, and keep the chest tall. Use the timer if your legs leave the frame.',
      zh: '右脚向后迈，左膝弯曲，胸口保持抬起。腿离开画面时可以用计时。',
      zh_TW: '右腳向後邁，左膝彎曲，胸口保持抬起。腿離開畫面時可以用計時。',
    }),
    lungeR: move(HOLD_LEG, {
      en: 'Hip flexor lunge, right', zh: '低弓步髋屈肌 · 右', zh_TW: '低弓步髖屈肌 · 右',
    }, {
      en: 'Step your left foot back, bend the right knee, and keep the chest tall. Use the timer if your legs leave the frame.',
      zh: '左脚向后迈，右膝弯曲，胸口保持抬起。腿离开画面时可以用计时。',
      zh_TW: '左腳向後邁，右膝彎曲，胸口保持抬起。腿離開畫面時可以用計時。',
    }),
    hamstringL: move(HOLD_LEG, {
      en: 'Hamstring fold, left', zh: '站姿腘绳肌折叠 · 左', zh_TW: '站姿膕繩肌折疊 · 左',
    }, {
      en: 'Heel of the left foot forward, toe up, and hinge from the hips toward that leg.',
      zh: '左脚跟在前、脚尖翘起，从髋部向这条腿折叠。',
      zh_TW: '左腳跟在前、腳尖翹起，從髖部向這條腿折疊。',
    }),
    hamstringR: move(HOLD_LEG, {
      en: 'Hamstring fold, right', zh: '站姿腘绳肌折叠 · 右', zh_TW: '站姿膕繩肌折疊 · 右',
    }, {
      en: 'Heel of the right foot forward, toe up, and hinge from the hips toward that leg.',
      zh: '右脚跟在前、脚尖翘起，从髋部向这条腿折叠。',
      zh_TW: '右腳跟在前、腳尖翹起，從髖部向這條腿折疊。',
    }),
  };

  /* Upper body, about three minutes. Sits or stands. */
  const DESK_MOVES = [
    'neckTiltL', 'neckTiltR',
    'neckDiagL', 'neckDiagR',
    'handsBehindHead',
    'tricepsL', 'tricepsR',
    'armsWide',
    'crossL', 'crossR',
    'sideBendL', 'sideBendR',
    'armSwing',
    'openBreath',
  ];
  /* Leg holds. Pose-checked when the whole body is in frame; the timer button covers a tight crop. */
  const STANDING_MOVES = ['quadL', 'quadR', 'lungeL', 'lungeR', 'hamstringL', 'hamstringR'];

  const STRETCH_ROUTINES = {
    desk: { id: 'desk', moves: DESK_MOVES },
    standing: { id: 'standing', moves: STANDING_MOVES },
  };
  const STRETCH_ROUTINE = DESK_MOVES;

  /* Paths are relative to widget.html. Image-left is the user's left.
     neckDiagR has no dedicated photo; the session mirrors the left diagonal. */
  const COACH_PHOTOS = {
    neutral: 'stretch/coach/00-neutral.jpg',
    neckTiltL: 'stretch/coach/01-neck-tilt-left.jpg',
    neckTiltR: 'stretch/coach/02-neck-tilt-right.jpg',
    neckDiagL: 'stretch/coach/03-neck-diagonal-stretch.jpg',
    neckDiagR: 'stretch/coach/03-neck-diagonal-stretch.jpg',
    handsBehindHead: 'stretch/coach/04-hands-clasped-behind-head.jpg',
    tricepsL: 'stretch/coach/05-overhead-triceps-left.jpg',
    tricepsR: 'stretch/coach/06-overhead-triceps-right.jpg',
    armsWide: 'stretch/coach/07-arms-open-wide.jpg',
    crossL: 'stretch/coach/08-cross-body-shoulder-left.jpg',
    crossR: 'stretch/coach/09-cross-body-shoulder-right.jpg',
    sideBendL: 'stretch/coach/10-side-bend-left.jpg',
    sideBendR: 'stretch/coach/11-side-bend-right.jpg',
    armSwing: 'stretch/coach/12-arm-swing-release.jpg',
    openBreath: 'stretch/coach/13-arms-open-breathing.jpg',
    quadL: 'stretch/coach/14-quad-stretch-left.jpg',
    quadR: 'stretch/coach/15-quad-stretch-right.jpg',
    lungeL: 'stretch/coach/17-low-lunge-right-leg-back.jpg',
    lungeR: 'stretch/coach/16-low-lunge-left-leg-back.jpg',
    hamstringL: 'stretch/coach/18-hamstring-fold-left.jpg',
    hamstringR: 'stretch/coach/19-hamstring-fold-right.jpg',
  };
  const COACH_PHOTO_MIRROR = { neckDiagR: true };

  const INTRO_MS = 800;
  const CELEBRATE_MS = 1200;

  /* stretch/coach/01-neck-tilt-left.jpg -> stretch/coach/video/01-neck-tilt-left.mp4 */
  function coachClipUrl(moveId) {
    const photo = COACH_PHOTOS[moveId];
    if (!photo) return '';
    return photo.replace(/\/([^/]+)\.jpg$/, '/video/$1.mp4');
  }
  function coachNeutralClip() {
    return 'stretch/coach/video/00-neutral.mp4';
  }
  /* The clip leaves neutral, holds the pose near the middle, then eases back.
     16–19 (lunges and hamstrings) settle a little later than the others. */
  function coachPoseTime(moveId) {
    if (!COACH_PHOTOS[moveId]) return 0;
    if (moveId === 'lungeL' || moveId === 'lungeR' || moveId === 'hamstringL' || moveId === 'hamstringR') return 2.8;
    return 2.5;
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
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
    return { ok: !!ok, feedback: ok ? 'stretchFeedbackHold' : feedback, score: ok ? 1 : clamp01(score || 0), seen: !!isSeen };
  }
  function otherSide(side) { return side === 'left' ? 'right' : 'left'; }
  function shoulderWidth(lm) { return dist(lm.leftShoulder, lm.rightShoulder); }
  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }

  /* Degrees the nose leans toward the named shoulder, from straight up. Positive = toward it. */
  function tiltToward(lm, side) {
    const L = lm.leftShoulder, R = lm.rightShoulder, N = lm.nose;
    const m = mid(L, R);
    const signed = Math.atan2(N.x - m.x, -(N.y - m.y)) * 180 / Math.PI;
    const target = side === 'left' ? L : R;
    const other = side === 'left' ? R : L;
    return signed * (target.x >= other.x ? 1 : -1);
  }
  /* Degrees the shoulder line leans toward `side` relative to the hips. */
  function leanToward(lm, side) {
    const mS = mid(lm.leftShoulder, lm.rightShoulder);
    const mH = mid(lm.leftHip, lm.rightHip);
    const signed = Math.atan2(mS.x - mH.x, -(mS.y - mH.y)) * 180 / Math.PI;
    const target = lm[side + 'Shoulder'];
    const other = lm[otherSide(side) + 'Shoulder'];
    return signed * (target.x >= other.x ? 1 : -1);
  }
  function kneeAngle(lm, side) {
    return angleAt(lm[side + 'Hip'], lm[side + 'Knee'], lm[side + 'Ankle']);
  }
  function handNearHead(lm) {
    const sw = shoulderWidth(lm) || 1;
    const spots = [lm.nose, lm.leftEar, lm.rightEar].filter(finitePoint);
    const wrists = [lm.leftWrist, lm.rightWrist];
    for (let i = 0; i < wrists.length; i++) {
      const w = wrists[i];
      if (!finitePoint(w) || (w.v != null && w.v < MIN_V)) continue;
      const sh = i === 0 ? lm.leftShoulder : lm.rightShoulder;
      if (sh && w.y > sh.y + 0.06) continue;
      for (let j = 0; j < spots.length; j++) if (dist(w, spots[j]) / sw < 0.6) return true;
    }
    return false;
  }

  function checkNeck(lm, side) {
    if (!seen(lm, ['nose', 'leftShoulder', 'rightShoulder'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    if (shoulderWidth(lm) < 0.08) return pack(false, 'stretchFeedbackFrame', 0, false);
    const tilt = tiltToward(lm, side);
    const minDeg = 16;
    if (tilt < -10) return pack(false, 'stretchFeedbackNeckSide', 0, true);
    const midY = (lm.leftShoulder.y + lm.rightShoulder.y) / 2;
    if (lm.nose.y > midY + 0.02) return pack(false, 'stretchFeedbackNeckMore', clamp01(Math.max(0, tilt) / minDeg), true);
    if (tilt < minDeg) return pack(false, 'stretchFeedbackNeckMore', clamp01(tilt / minDeg), true);
    return pack(true);
  }
  function checkNeckDiag(lm, side) {
    if (!seen(lm, ['nose', 'leftShoulder', 'rightShoulder'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    if (!seen(lm, ['leftWrist', 'rightWrist', 'leftElbow', 'rightElbow'])) return pack(false, 'stretchFeedbackHands', 0.2, true);
    const tilt = tiltToward(lm, side);
    if (tilt < -8) return pack(false, 'stretchFeedbackNeckSide', 0.2, true);
    const midY = (lm.leftShoulder.y + lm.rightShoulder.y) / 2;
    const dropped = lm.nose.y > midY - 0.16;
    if (tilt < 12 || !dropped) return pack(false, 'stretchFeedbackDiag', clamp01(Math.max(0, tilt) / 12) * 0.6, true);
    if (!handNearHead(lm)) return pack(false, 'stretchFeedbackDiag', 0.7, true);
    return pack(true);
  }
  function checkHandsBehindHead(lm) {
    if (!seen(lm, ['nose', 'leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    if (!seen(lm, ['leftWrist', 'rightWrist'])) return pack(false, 'stretchFeedbackHands', 0.3, true);
    const sw = shoulderWidth(lm);
    if (sw < 0.08) return pack(false, 'stretchFeedbackFrame', 0, false);
    const midX = (lm.leftShoulder.x + lm.rightShoulder.x) / 2;
    function wideHigh(side) {
      const sh = lm[side + 'Shoulder'], el = lm[side + 'Elbow'], w = lm[side + 'Wrist'];
      const outside = (Math.abs(el.x - midX) - Math.abs(sh.x - midX)) / sw;
      return outside > 0.2 && el.y < sh.y + 0.08 && w.y < sh.y + 0.02;
    }
    if (!wideHigh('left') || !wideHigh('right')) return pack(false, 'stretchFeedbackBehindHead', 0.45, true);
    if (dist(lm.leftWrist, lm.rightWrist) / sw > 0.85) return pack(false, 'stretchFeedbackBehindHead', 0.7, true);
    return pack(true);
  }
  function checkTriceps(lm, side) {
    const other = otherSide(side);
    if (!seen(lm, ['nose', 'leftShoulder', 'rightShoulder'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    if (!seen(lm, [side + 'Elbow', side + 'Wrist', other + 'Wrist'])) return pack(false, 'stretchFeedbackHands', 0.25, true);
    const sh = lm[side + 'Shoulder'], el = lm[side + 'Elbow'], wr = lm[side + 'Wrist'];
    const ang = angleAt(sh, el, wr);
    const sw = shoulderWidth(lm) || 1;
    if (!(el.y < sh.y - 0.04)) return pack(false, 'stretchFeedbackArmsHigher', 0.4, true);
    if (ang == null || ang > 110) return pack(false, 'stretchFeedbackTriceps', 0.55, true);
    if (dist(lm[other + 'Wrist'], el) / sw > 0.6) return pack(false, 'stretchFeedbackTriceps', 0.75, true);
    return pack(true);
  }
  function checkArmsWide(lm) {
    if (!seen(lm, ['leftShoulder', 'rightShoulder'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    if (!seen(lm, ['leftElbow', 'rightElbow', 'leftWrist', 'rightWrist'])) return pack(false, 'stretchFeedbackHands', 0.2, true);
    const sw = shoulderWidth(lm);
    if (sw < 0.08) return pack(false, 'stretchFeedbackFrame', 0, false);
    const midX = (lm.leftShoulder.x + lm.rightShoulder.x) / 2;
    function arm(side) {
      const sh = lm[side + 'Shoulder'], el = lm[side + 'Elbow'], w = lm[side + 'Wrist'];
      const outside = (Math.abs(w.x - midX) - Math.abs(sh.x - midX)) / sw;
      const angled = w.y > sh.y + 0.02 && w.y < sh.y + 0.32;
      const ang = angleAt(sh, el, w);
      return outside > 0.28 && angled && (ang == null || ang >= 140);
    }
    if (!arm('left') || !arm('right')) return pack(false, 'stretchFeedbackWide', 0.4, true);
    return pack(true);
  }
  function checkOpenBreath(lm) {
    if (!seen(lm, ['leftShoulder', 'rightShoulder'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    if (!seen(lm, ['leftElbow', 'rightElbow', 'leftWrist', 'rightWrist'])) return pack(false, 'stretchFeedbackHands', 0.2, true);
    const sw = shoulderWidth(lm);
    if (sw < 0.08) return pack(false, 'stretchFeedbackFrame', 0, false);
    const midX = (lm.leftShoulder.x + lm.rightShoulder.x) / 2;
    function arm(side) {
      const sh = lm[side + 'Shoulder'], w = lm[side + 'Wrist'];
      const outside = (Math.abs(w.x - midX) - Math.abs(sh.x - midX)) / sw;
      return outside > 0.3 && Math.abs(w.y - sh.y) < 0.16;
    }
    if (!arm('left') || !arm('right')) return pack(false, 'stretchFeedbackBreathe', 0.45, true);
    return pack(true);
  }
  function checkCrossSide(lm, side) {
    const other = otherSide(side);
    if (!seen(lm, ['leftShoulder', 'rightShoulder'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    if (!seen(lm, [side + 'Elbow', side + 'Wrist'])) return pack(false, 'stretchFeedbackAcross', 0.2, true);
    const sw = shoulderWidth(lm);
    if (sw < 0.08) return pack(false, 'stretchFeedbackFrame', 0, false);
    const d = dist(lm[side + 'Wrist'], lm[other + 'Shoulder']) / sw;
    if (d > 0.72) return pack(false, 'stretchFeedbackAcross', clamp01((1.2 - d) / (1.2 - 0.72)), true);
    return pack(true);
  }
  function checkSideBend(lm, side) {
    const other = otherSide(side);
    if (!seen(lm, ['nose', 'leftShoulder', 'rightShoulder'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    if (!seen(lm, [other + 'Elbow', other + 'Wrist'])) return pack(false, 'stretchFeedbackHands', 0.25, true);
    if (!seen(lm, ['leftHip', 'rightHip'], 0.3)) return pack(false, 'stretchFeedbackLegs', 0.2, true);
    const overhead = lm[other + 'Wrist'].y < lm.nose.y - 0.01;
    const lean = leanToward(lm, side);
    if (!overhead) return pack(false, 'stretchFeedbackArmsHigher', 0.4, true);
    if (lean < 8) return pack(false, 'stretchFeedbackSide', clamp01(Math.max(0, lean) / 8), true);
    return pack(true);
  }
  function checkInFrame(lm) {
    if (!seen(lm, ['nose', 'leftShoulder', 'rightShoulder'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    return pack(true);
  }
  const LEGS = ['leftHip', 'rightHip', 'leftKnee', 'rightKnee', 'leftAnkle', 'rightAnkle'];
  function checkQuad(lm, side) {
    if (!seen(lm, LEGS)) return pack(false, 'stretchFeedbackLegs', 0, false);
    const bent = kneeAngle(lm, side);
    const straight = kneeAngle(lm, otherSide(side));
    const thigh = dist(lm[side + 'Hip'], lm[side + 'Knee']) || 0.01;
    const heelClose = dist(lm[side + 'Ankle'], lm[side + 'Hip']) / thigh < 1.25;
    if (bent == null || bent > 85) return pack(false, 'stretchFeedbackQuad', clamp01(1 - (bent || 180) / 180), true);
    if (!heelClose) return pack(false, 'stretchFeedbackQuad', 0.65, true);
    if (straight != null && straight < 140) return pack(false, 'stretchFeedbackQuad', 0.75, true);
    return pack(true);
  }
  function checkLunge(lm, side) {
    if (!seen(lm, LEGS)) return pack(false, 'stretchFeedbackLegs', 0, false);
    if (!seen(lm, ['nose'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    const front = kneeAngle(lm, side);
    const back = kneeAngle(lm, otherSide(side));
    const hipY = (lm.leftHip.y + lm.rightHip.y) / 2;
    if (!(lm.nose.y < hipY - 0.08)) return pack(false, 'stretchFeedbackLunge', 0.35, true);
    if (front == null || front < 55 || front > 135) return pack(false, 'stretchFeedbackLunge', 0.55, true);
    if (back != null && back < 145) return pack(false, 'stretchFeedbackLunge', 0.7, true);
    return pack(true);
  }
  function checkHamstring(lm, side) {
    if (!seen(lm, ['nose', 'leftShoulder', 'rightShoulder'])) return pack(false, 'stretchFeedbackFrame', 0, false);
    if (!seen(lm, LEGS)) return pack(false, 'stretchFeedbackLegs', 0, false);
    const shoulderY = (lm.leftShoulder.y + lm.rightShoulder.y) / 2;
    const hipY = (lm.leftHip.y + lm.rightHip.y) / 2;
    const folded = lm.nose.y > shoulderY + Math.max(0.04, (hipY - shoulderY) * 0.75);
    const straight = kneeAngle(lm, side);
    const midH = mid(lm.leftHip, lm.rightHip);
    const other = otherSide(side);
    const forward = dist(lm[side + 'Ankle'], midH) > dist(lm[other + 'Ankle'], midH) + 0.015;
    if (!folded) return pack(false, 'stretchFeedbackHamstring', 0.4, true);
    if (straight == null || straight < 150) return pack(false, 'stretchFeedbackHamstring', 0.65, true);
    if (!forward) return pack(false, 'stretchFeedbackHamstring', 0.8, true);
    return pack(true);
  }

  const CHECKS = {
    neckTiltL: (lm) => checkNeck(lm, 'left'),
    neckTiltR: (lm) => checkNeck(lm, 'right'),
    neckDiagL: (lm) => checkNeckDiag(lm, 'left'),
    neckDiagR: (lm) => checkNeckDiag(lm, 'right'),
    handsBehindHead: checkHandsBehindHead,
    tricepsL: (lm) => checkTriceps(lm, 'left'),
    tricepsR: (lm) => checkTriceps(lm, 'right'),
    armsWide: checkArmsWide,
    crossL: (lm) => checkCrossSide(lm, 'left'),
    crossR: (lm) => checkCrossSide(lm, 'right'),
    sideBendL: (lm) => checkSideBend(lm, 'left'),
    sideBendR: (lm) => checkSideBend(lm, 'right'),
    armSwing: checkInFrame,
    openBreath: checkOpenBreath,
    quadL: (lm) => checkQuad(lm, 'left'),
    quadR: (lm) => checkQuad(lm, 'right'),
    lungeL: (lm) => checkLunge(lm, 'left'),
    lungeR: (lm) => checkLunge(lm, 'right'),
    hamstringL: (lm) => checkHamstring(lm, 'left'),
    hamstringR: (lm) => checkHamstring(lm, 'right'),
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
    let demo = 0;
    const withClips = !(opts && opts.clips === false);
    for (let i = 0; i < ids.length; i++) {
      const move = STRETCH_MOVES[ids[i]];
      holds += move.holdMs;
      if (withClips && !move.timer) demo += coachPoseTime(ids[i]) * 1000;
    }
    return holds + ids.length * intro + demo + Math.max(0, ids.length - 1) * celebrate;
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

  /* Seated or standing upper body in a laptop camera. Person's left is image-right. */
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
  /* Whole body, so the standing holds have knees and ankles. */
  const STAND = {
    nose: { x: 0.50, y: 0.16, v: 1 },
    leftEar: { x: 0.54, y: 0.17, v: 1 },
    rightEar: { x: 0.46, y: 0.17, v: 1 },
    leftShoulder: { x: 0.58, y: 0.28, v: 1 },
    rightShoulder: { x: 0.42, y: 0.28, v: 1 },
    leftElbow: { x: 0.62, y: 0.38, v: 1 },
    rightElbow: { x: 0.38, y: 0.38, v: 1 },
    leftWrist: { x: 0.60, y: 0.48, v: 1 },
    rightWrist: { x: 0.40, y: 0.48, v: 1 },
    leftHip: { x: 0.55, y: 0.50, v: 1 },
    rightHip: { x: 0.45, y: 0.50, v: 1 },
    leftKnee: { x: 0.55, y: 0.70, v: 1 },
    rightKnee: { x: 0.45, y: 0.70, v: 1 },
    leftAnkle: { x: 0.55, y: 0.90, v: 1 },
    rightAnkle: { x: 0.45, y: 0.90, v: 1 },
  };

  const SAMPLE_POSES = {
    neutral: NEUTRAL,
    standing: STAND,
    neckTiltL: withJoints(NEUTRAL, { nose: { x: 0.60, y: 0.38 }, leftEar: { x: 0.64, y: 0.40 }, rightEar: { x: 0.52, y: 0.32 } }),
    neckTiltR: withJoints(NEUTRAL, { nose: { x: 0.40, y: 0.38 }, rightEar: { x: 0.36, y: 0.40 }, leftEar: { x: 0.48, y: 0.32 } }),
    neckDiagL: withJoints(NEUTRAL, {
      nose: { x: 0.58, y: 0.42 }, leftEar: { x: 0.62, y: 0.44 },
      rightElbow: { x: 0.48, y: 0.36 }, rightWrist: { x: 0.56, y: 0.38 },
    }),
    neckDiagR: withJoints(NEUTRAL, {
      nose: { x: 0.42, y: 0.42 }, rightEar: { x: 0.38, y: 0.44 },
      leftElbow: { x: 0.52, y: 0.36 }, leftWrist: { x: 0.44, y: 0.38 },
    }),
    handsBehindHead: withJoints(NEUTRAL, {
      leftElbow: { x: 0.86, y: 0.40 }, rightElbow: { x: 0.14, y: 0.40 },
      leftWrist: { x: 0.56, y: 0.32 }, rightWrist: { x: 0.44, y: 0.32 },
    }),
    tricepsL: withJoints(NEUTRAL, {
      leftElbow: { x: 0.62, y: 0.16 }, leftWrist: { x: 0.52, y: 0.30 },
      rightElbow: { x: 0.50, y: 0.28 }, rightWrist: { x: 0.60, y: 0.18 },
    }),
    tricepsR: withJoints(NEUTRAL, {
      rightElbow: { x: 0.38, y: 0.16 }, rightWrist: { x: 0.48, y: 0.30 },
      leftElbow: { x: 0.50, y: 0.28 }, leftWrist: { x: 0.40, y: 0.18 },
    }),
    armsWide: withJoints(NEUTRAL, {
      leftElbow: { x: 0.86, y: 0.56 }, leftWrist: { x: 0.96, y: 0.66 },
      rightElbow: { x: 0.14, y: 0.56 }, rightWrist: { x: 0.04, y: 0.66 },
    }),
    crossL: withJoints(NEUTRAL, { leftElbow: { x: 0.52, y: 0.56 }, leftWrist: { x: 0.36, y: 0.50 } }),
    crossR: withJoints(NEUTRAL, { rightElbow: { x: 0.48, y: 0.56 }, rightWrist: { x: 0.64, y: 0.50 } }),
    sideBendL: withJoints(NEUTRAL, {
      nose: { x: 0.60, y: 0.34 },
      leftShoulder: { x: 0.76, y: 0.54 }, rightShoulder: { x: 0.46, y: 0.40 },
      rightElbow: { x: 0.50, y: 0.22 }, rightWrist: { x: 0.54, y: 0.10 },
      leftElbow: { x: 0.74, y: 0.70 }, leftWrist: { x: 0.70, y: 0.82 },
    }),
    sideBendR: withJoints(NEUTRAL, {
      nose: { x: 0.40, y: 0.34 },
      rightShoulder: { x: 0.24, y: 0.54 }, leftShoulder: { x: 0.54, y: 0.40 },
      leftElbow: { x: 0.50, y: 0.22 }, leftWrist: { x: 0.46, y: 0.10 },
      rightElbow: { x: 0.26, y: 0.70 }, rightWrist: { x: 0.30, y: 0.82 },
    }),
    armSwing: withJoints(NEUTRAL, {
      leftElbow: { x: 0.40, y: 0.58 }, leftWrist: { x: 0.28, y: 0.62 },
      rightElbow: { x: 0.62, y: 0.70 }, rightWrist: { x: 0.74, y: 0.78 },
    }),
    openBreath: withJoints(NEUTRAL, {
      leftElbow: { x: 0.84, y: 0.48 }, leftWrist: { x: 0.96, y: 0.46 },
      rightElbow: { x: 0.16, y: 0.48 }, rightWrist: { x: 0.04, y: 0.46 },
    }),
    quadL: withJoints(STAND, {
      leftKnee: { x: 0.62, y: 0.66 }, leftAnkle: { x: 0.52, y: 0.52 },
      leftWrist: { x: 0.54, y: 0.54 },
    }),
    quadR: withJoints(STAND, {
      rightKnee: { x: 0.38, y: 0.66 }, rightAnkle: { x: 0.48, y: 0.52 },
      rightWrist: { x: 0.46, y: 0.54 },
    }),
    lungeL: withJoints(STAND, {
      leftHip: { x: 0.52, y: 0.52 }, leftKnee: { x: 0.40, y: 0.64 }, leftAnkle: { x: 0.40, y: 0.90 },
      rightHip: { x: 0.58, y: 0.52 }, rightKnee: { x: 0.74, y: 0.70 }, rightAnkle: { x: 0.88, y: 0.90 },
      leftWrist: { x: 0.44, y: 0.60 },
    }),
    lungeR: withJoints(STAND, {
      rightHip: { x: 0.48, y: 0.52 }, rightKnee: { x: 0.60, y: 0.64 }, rightAnkle: { x: 0.60, y: 0.90 },
      leftHip: { x: 0.42, y: 0.52 }, leftKnee: { x: 0.26, y: 0.70 }, leftAnkle: { x: 0.12, y: 0.90 },
      rightWrist: { x: 0.56, y: 0.60 },
    }),
    hamstringL: withJoints(STAND, {
      nose: { x: 0.48, y: 0.54 },
      leftShoulder: { x: 0.56, y: 0.42 }, rightShoulder: { x: 0.42, y: 0.42 },
      leftKnee: { x: 0.46, y: 0.66 }, leftAnkle: { x: 0.40, y: 0.92 },
      leftWrist: { x: 0.46, y: 0.64 },
    }),
    hamstringR: withJoints(STAND, {
      nose: { x: 0.52, y: 0.54 },
      leftShoulder: { x: 0.58, y: 0.42 }, rightShoulder: { x: 0.44, y: 0.42 },
      rightKnee: { x: 0.54, y: 0.66 }, rightAnkle: { x: 0.60, y: 0.92 },
      rightWrist: { x: 0.54, y: 0.64 },
    }),
  };

  const POSE_FEEDBACK_KEYS = [
    'stretchFeedbackHold', 'stretchFeedbackFrame', 'stretchFeedbackHands',
    'stretchFeedbackNeckMore', 'stretchFeedbackNeckSide', 'stretchFeedbackDiag',
    'stretchFeedbackBehindHead', 'stretchFeedbackArmsHigher', 'stretchFeedbackTriceps',
    'stretchFeedbackWide', 'stretchFeedbackAcross',
    'stretchFeedbackSide', 'stretchFeedbackLegs', 'stretchFeedbackQuad',
    'stretchFeedbackLunge', 'stretchFeedbackHamstring', 'stretchFeedbackBreathe',
  ];

  return {
    STRETCH_ROUTINE: STRETCH_ROUTINE,
    STRETCH_ROUTINES: STRETCH_ROUTINES,
    STRETCH_MOVES: STRETCH_MOVES,
    COACH_PHOTOS: COACH_PHOTOS,
    COACH_PHOTO_MIRROR: COACH_PHOTO_MIRROR,
    coachClipUrl: coachClipUrl,
    coachNeutralClip: coachNeutralClip,
    coachPoseTime: coachPoseTime,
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
