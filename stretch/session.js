/* Desk stretch session: coach, webcam panel, hold timer, reminder.
   Pose decisions live in pose.js. On the Mac app the camera and skeleton come
   from Vision (window.__hitallPoseFrame). In a browser the same hook accepts
   landmarks, and a missing camera falls back to a coach-only timer. */
"use strict";

const STRETCH_STRINGS = {
  en: {
    tooltipStretch: 'Desk stretch',
    stretchKicker: 'Desk stretch',
    stretchCoach: 'Coach',
    stretchYou: 'You',
    stretchMoveOf: '{n} / {total}',
    stretchBack: 'Back',
    stretchPause: 'Pause',
    stretchResume: 'Resume',
    stretchSkip: 'Skip',
    stretchUseTimer: 'Use timer',
    stretchGetReady: 'Get into position',
    stretchFeedbackHold: 'Hold it there',
    stretchFeedbackFrame: 'Step back so your head and shoulders are in frame',
    stretchFeedbackHands: 'Sit back a little so both hands stay in frame',
    stretchFeedbackNeckMore: 'Tilt your head a little more',
    stretchFeedbackNeckSide: 'Tilt toward the shoulder you are stretching',
    stretchFeedbackArmsHigher: 'Raise your arms higher',
    stretchFeedbackElbows: 'Straighten your elbows a little',
    stretchFeedbackAcross: 'Bring your arm across your chest',
    stretchFeedbackChest: 'Clasp your hands behind you and open your chest',
    stretchFeedbackElbowsOut: 'Draw your elbows back',
    stretchFeedbackWrist: 'Extend one arm and gently pull that hand with the other',
    stretchFeedbackTwist: 'Twist a little more, and keep your hips facing forward',
    stretchCoachOnly: 'Follow the coach — this move advances on a timer',
    stretchCameraDenied: 'Camera is off. You can still follow along on a timer.',
    stretchCameraWaiting: 'Looking for you…',
    stretchNice: 'Nice',
    stretchBingo: 'BINGO!',
    stretchChime: 'Sound',
    stretchMuted: 'Muted',
    stretchDoneTitle: "That's the set",
    stretchDoneBody: 'Shake your hands out and sit back when you are ready.',
    stretchAgain: 'Do it again',
    stretchDisclaimer: 'Not medical advice. Move gently and stop if it hurts.',
    stretchPrivacy: 'Video stays on this Mac.',
    stretchReminder: 'Stretch reminder',
    stretchReminderOff: 'Off',
    stretchReminder60: '60 min',
    stretchReminder90: '90 min',
    stretchReminderNote: 'A quiet prompt on the widget when HITALL is open. Off by default.',
    stretchNudge: 'Time for a desk stretch?',
    stretchStart: 'Start',
    stretchLater: 'Later',
    stretchSeconds: '{n}s',
    stretchFeedbackDiag: 'Ease your head down and across, hand on the back of your head',
    stretchFeedbackBehindHead: 'Hands behind your head, elbows wide',
    stretchFeedbackTriceps: 'Bend the arm behind your head and gently pull the elbow',
    stretchFeedbackWide: 'Open both arms wide and slightly down',
    stretchFeedbackSide: 'Reach overhead and bend a little more',
    stretchFeedbackSwing: 'Let your arms swing loosely',
    stretchFeedbackBreathe: 'Open your arms and breathe',
    stretchFeedbackLegs: 'Step back so your hips and legs are in frame',
    stretchFeedbackQuad: 'Bend that knee and bring the foot up toward your hip',
    stretchFeedbackLunge: 'Step one foot back and soften the front knee',
    stretchFeedbackHamstring: 'Hinge from the hips, front heel down and toe up',
    stretchCredit: 'Inspired by common desk stretches.',
    stretchRoutineDesk: 'Desk',
    stretchRoutineStanding: 'Standing',
  },
  zh: {
    tooltipStretch: '工位拉伸',
    stretchKicker: '工位拉伸',
    stretchCoach: '示范',
    stretchYou: '你',
    stretchMoveOf: '{n} / {total}',
    stretchBack: '返回',
    stretchPause: '暂停',
    stretchResume: '继续',
    stretchSkip: '跳过',
    stretchUseTimer: '改用计时',
    stretchGetReady: '摆好姿势',
    stretchFeedbackHold: '保持住',
    stretchFeedbackFrame: '稍微退后，让头部和肩膀进入画面',
    stretchFeedbackHands: '稍微坐远一点，让两只手都留在画面里',
    stretchFeedbackNeckMore: '头再歪一点',
    stretchFeedbackNeckSide: '往正在拉伸的那一侧肩膀靠',
    stretchFeedbackArmsHigher: '手臂再抬高一点',
    stretchFeedbackElbows: '手肘再伸直一点',
    stretchFeedbackAcross: '把手臂收到胸前',
    stretchFeedbackChest: '双手在身后交握，把胸口打开',
    stretchFeedbackElbowsOut: '手肘再往后收',
    stretchFeedbackWrist: '伸出一只手臂，用另一只手轻轻回拉',
    stretchFeedbackTwist: '再转一点，髋部保持朝前',
    stretchCoachOnly: '跟着示范做，这个动作会按时间自动切换',
    stretchCameraDenied: '摄像头已关闭。你仍然可以按时间跟着做。',
    stretchCameraWaiting: '正在寻找你…',
    stretchNice: '做得好',
    stretchBingo: 'BINGO!',
    stretchChime: '声音',
    stretchMuted: '静音',
    stretchDoneTitle: '这一组做完了',
    stretchDoneBody: '甩甩手，准备好了就坐回去。',
    stretchAgain: '再来一组',
    stretchDisclaimer: '这不是医疗建议。请放慢动作，如果感到疼痛就停下来。',
    stretchPrivacy: '画面只留在这台 Mac 上。',
    stretchReminder: '拉伸提醒',
    stretchReminderOff: '关闭',
    stretchReminder60: '60 分钟',
    stretchReminder90: '90 分钟',
    stretchReminderNote: '到点会在小组件上轻轻提示。HITALL 需要开着。默认关闭。',
    stretchNudge: '要做一组工位拉伸吗？',
    stretchStart: '开始',
    stretchLater: '稍后',
    stretchSeconds: '{n} 秒',
    stretchFeedbackDiag: '头再向前下方一带，一只手托住后脑',
    stretchFeedbackBehindHead: '双手抱在脑后，手肘向外打开',
    stretchFeedbackTriceps: '一只手臂弯到脑后，另一只手轻轻拉肘',
    stretchFeedbackWide: '双臂向侧下方打开',
    stretchFeedbackSide: '一只手举过头顶，再侧弯一点',
    stretchFeedbackSwing: '让手臂轻松地甩一甩',
    stretchFeedbackBreathe: '双臂打开，慢慢呼吸',
    stretchFeedbackLegs: '退后一点，让髋部和腿进入画面',
    stretchFeedbackQuad: '屈膝，把脚带向髋部',
    stretchFeedbackLunge: '一只脚向后迈，前膝微屈',
    stretchFeedbackHamstring: '从髋部向前折叠，前脚跟踩实、脚尖翘起',
    stretchCredit: '灵感来自常见的工位拉伸。',
    stretchRoutineDesk: '工位',
    stretchRoutineStanding: '站立',
  },
  zh_TW: {
    tooltipStretch: '工位伸展',
    stretchKicker: '工位伸展',
    stretchCoach: '示範',
    stretchYou: '你',
    stretchMoveOf: '{n} / {total}',
    stretchBack: '返回',
    stretchPause: '暫停',
    stretchResume: '繼續',
    stretchSkip: '跳過',
    stretchUseTimer: '改用計時',
    stretchGetReady: '擺好姿勢',
    stretchFeedbackHold: '保持住',
    stretchFeedbackFrame: '稍微退後，讓頭和肩膀進入畫面',
    stretchFeedbackHands: '稍微坐遠一點，讓兩隻手都留在畫面裡',
    stretchFeedbackNeckMore: '頭再歪一點',
    stretchFeedbackNeckSide: '往正在伸展的那一側肩膀靠',
    stretchFeedbackArmsHigher: '手臂再抬高一點',
    stretchFeedbackElbows: '手肘再伸直一點',
    stretchFeedbackAcross: '把手臂收到胸前',
    stretchFeedbackChest: '雙手在身後交握，把胸口打開',
    stretchFeedbackElbowsOut: '手肘再往後收',
    stretchFeedbackWrist: '伸出一隻手臂，用另一隻手輕輕回拉',
    stretchFeedbackTwist: '再轉一點，髖部保持朝前',
    stretchCoachOnly: '跟著示範做，這個動作會按時間自動切換',
    stretchCameraDenied: '相機已關閉。你仍然可以按時間跟著做。',
    stretchCameraWaiting: '正在尋找你…',
    stretchNice: '做得好',
    stretchBingo: 'BINGO!',
    stretchChime: '聲音',
    stretchMuted: '靜音',
    stretchDoneTitle: '這一組做完了',
    stretchDoneBody: '甩甩手，準備好了就坐回去。',
    stretchAgain: '再來一組',
    stretchDisclaimer: '這不是醫療建議。請放慢動作，如果感到疼痛就停下來。',
    stretchPrivacy: '畫面只留在這部 Mac 上。',
    stretchReminder: '伸展提醒',
    stretchReminderOff: '關閉',
    stretchReminder60: '60 分鐘',
    stretchReminder90: '90 分鐘',
    stretchReminderNote: '到點會在小工具上輕輕提示。HITALL 需要開著。預設關閉。',
    stretchNudge: '要做一組工位伸展嗎？',
    stretchStart: '開始',
    stretchLater: '稍後',
    stretchSeconds: '{n} 秒',
    stretchFeedbackDiag: '頭再向前下方一帶，一隻手托住後腦',
    stretchFeedbackBehindHead: '雙手抱在腦後，手肘向外打開',
    stretchFeedbackTriceps: '一隻手臂彎到腦後，另一隻手輕輕拉肘',
    stretchFeedbackWide: '雙臂向側下方打開',
    stretchFeedbackSide: '一隻手舉過頭頂，再側彎一點',
    stretchFeedbackSwing: '讓手臂輕鬆地甩一甩',
    stretchFeedbackBreathe: '雙臂打開，慢慢呼吸',
    stretchFeedbackLegs: '退後一點，讓髖部和腿進入畫面',
    stretchFeedbackQuad: '屈膝，把腳帶向髖部',
    stretchFeedbackLunge: '一隻腳向後邁，前膝微屈',
    stretchFeedbackHamstring: '從髖部向前折疊，前腳跟踩實、腳尖翹起',
    stretchCredit: '靈感來自常見的工位伸展。',
    stretchRoutineDesk: '工位',
    stretchRoutineStanding: '站立',
  },
};
Object.keys(STRETCH_STRINGS).forEach(k => Object.assign(L10N[k], STRETCH_STRINGS[k]));

const SKEL_BONES = [
  ['leftShoulder', 'rightShoulder'],
  ['leftShoulder', 'leftElbow'], ['leftElbow', 'leftWrist'],
  ['rightShoulder', 'rightElbow'], ['rightElbow', 'rightWrist'],
  ['leftShoulder', 'leftHip'], ['rightShoulder', 'rightHip'],
  ['leftHip', 'rightHip'],
  ['leftHip', 'leftKnee'], ['leftKnee', 'leftAnkle'],
  ['rightHip', 'rightKnee'], ['rightKnee', 'rightAnkle'],
];

let stretchTune = {};

function stretchText(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  const k = S.language === 'zh_Hant' ? 'zh_TW' : S.language === 'zh' ? 'zh' : 'en';
  return obj[k] || obj.en || '';
}
function routineIds() {
  const key = (stretch && stretch.routine) || 'desk';
  const set = window.HitallPose && HitallPose.STRETCH_ROUTINES[key];
  return (set && set.moves) || (window.HitallPose ? HitallPose.STRETCH_ROUTINE : []);
}
function currentMove() {
  if (!stretch || !window.HitallPose) return null;
  const id = routineIds()[stretch.index];
  const move = id && HitallPose.STRETCH_MOVES[id];
  return move ? { id: id, name: move.name, hint: move.hint, holdMs: move.holdMs, timer: !!move.timer } : null;
}
function setStretchRoutine(id) {
  if (!stretch || !HitallPose.STRETCH_ROUTINES[id] || stretch.routine === id) return;
  stretch.routine = id;
  stretch.index = 0;
  stretch.phase = 'intro';
  stretch.progress = 0;
  stretch.skippedAny = false;
  stretch.recorded = false;
  stretch.paused = false;
  stretch.introLeft = stretch.introMs;
  stretch.poseClock = 0;
  stretch.matched = false;
  stretch.seen = false;
}
function seekStretch(moveId) {
  if (!stretch || !moveId) return;
  let ids = routineIds();
  let i = ids.indexOf(moveId);
  if (i < 0) {
    const keys = Object.keys(HitallPose.STRETCH_ROUTINES);
    for (let k = 0; k < keys.length; k++) {
      const j = HitallPose.STRETCH_ROUTINES[keys[k]].moves.indexOf(moveId);
      if (j >= 0) { stretch.routine = keys[k]; i = j; break; }
    }
  }
  if (i < 0) return;
  stretch.index = i;
  stretch.phase = 'hold';
  stretch.progress = 0.35;
  stretch.introLeft = 0;
  stretch.matched = false;
  stretch.seen = false;
}
function stretchNudgeDue() {
  if (!S.configured || !(S.stretchReminder > 0)) return false;
  const nowMs = Date.now();
  if (S.stretchSnoozeUntil && nowMs < S.stretchSnoozeUntil) return false;
  if (!(S.stretchLastDone > 0)) return false;
  return nowMs - S.stretchLastDone >= S.stretchReminder * 60 * 1000;
}
function hitallMaybeNudge() {
  if (!S.configured || showingSettings || fortune || stretch) return;
  const due = stretchNudgeDue();
  const tiny = win.classList.contains('tiny');
  const shown = tiny ? !!document.querySelector('#tbStretch.due') : !!document.getElementById('stretchNudge');
  if (due !== shown) render();
}

function openStretch() {
  if (!window.HitallPose || showingSettings || !S.configured) return;
  openMenu = null;
  if (fortune) { clearFortuneTimers(); fortune = null; }
  if (S.stretchReminder > 0) {
    S.stretchSnoozeUntil = Date.now() + 15 * 60 * 1000;
    save();
  }
  stretch = {
    mounted: false,
    index: 0,
    phase: 'intro',
    progress: 0,
    matched: false,
    seen: false,
    feedback: 'stretchGetReady',
    mode: 'starting',
    skippedAny: false,
    recorded: false,
    paused: false,
    lastTs: 0,
    raf: 0,
    introMs: HitallPose.INTRO_MS,
    celebrateMs: HitallPose.CELEBRATE_MS,
    holdScale: 1,
    studioPreview: false,
    silent: false,
    clips: true,
    chime: true,
    videoMiss: {},
    preloads: {},
    poseClock: 0,
    routine: 'desk',
    points: null,
    sawPose: false,
    cameraReady: false,
    native: false,
    stream: null,
    timers: [],
    audio: null,
  };
  Object.assign(stretch, stretchTune);
  stretch.introLeft = stretch.introMs;
  stretch.celebrateLeft = 0;
  render();
}
function closeStretch() {
  teardownStretch();
  stretch = null;
  render();
}
function teardownStretch() {
  if (!stretch) return;
  stretch.mounted = false;
  if (stretch.raf) cancelAnimationFrame(stretch.raf);
  stretch.raf = 0;
  (stretch.timers || []).forEach(clearTimeout);
  stretch.timers = [];
  stopStretchStream();
  if (stretch.native || (typeof NATIVE !== 'undefined' && NATIVE)) post({ type: 'poseStop' });
  if (stretch.audio) { try { stretch.audio.close(); } catch (e) {} stretch.audio = null; }
  const img = document.getElementById('stretchImg');
  if (img) img.removeAttribute('src');
  ['coachIdle', 'coachMove'].forEach(id => {
    const clip = document.getElementById(id);
    if (!clip) return;
    clip.pause();
    clip.removeAttribute('src');
    clip.classList.remove('on');
    clip.classList.remove('hold');
  });
}
function stopStretchStream() {
  if (!stretch || !stretch.stream) return;
  try { stretch.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
  stretch.stream = null;
  const video = document.getElementById('stretchVideo');
  if (video) video.srcObject = null;
}

function mountStretch() {
  const P = window.HitallPose;
  frame.innerHTML = lightsHtml(false) + `<div class="stretch-root" id="stretchRoot">
    <div class="stretch-top">
      <div class="stretch-kicker" id="stretchKicker"></div>
      <div class="stretch-routines" id="stretchRoutines"></div>
      <div class="stretch-count" id="stretchCount"></div>
      <button type="button" class="stretch-back" id="stretchBack"></button>
    </div>
    <div class="stretch-stage" id="stretchStage">
      <img class="coach-photo show" id="coachNeutral" alt="">
      <img class="coach-photo" id="coachPose" alt="">
      <video class="coach-clip" id="coachIdle" muted playsinline preload="auto"></video>
      <video class="coach-clip" id="coachMove" muted playsinline preload="auto"></video>
      <div class="stage-tag" id="stretchCoachTag"></div>
      <div class="bingo" id="stretchBingo" hidden>
        <div class="bingo-burst"></div>
        <canvas id="bingoBits"></canvas>
        <div class="bingo-word" id="bingoWord">BINGO!</div>
        <div class="bingo-sub" id="bingoSub"></div>
      </div>
      <div class="cam-card" id="stretchCamCard">
        <div class="cam-frame" id="stretchCam">
          <div class="cam-mirror">
            <video id="stretchVideo" playsinline autoplay muted></video>
            <img id="stretchImg" alt="">
            <canvas id="stretchSkel"></canvas>
          </div>
          <div class="cam-tag" id="stretchYou"></div>
          <div class="cam-msg" id="stretchCamMsg"></div>
        </div>
      </div>
    </div>
    <div class="stretch-info">
      <div id="stretchMove">
        <h2 class="stretch-name" id="stretchName"></h2>
        <p class="stretch-hint" id="stretchHint"></p>
        <p class="stretch-fb" id="stretchFb" aria-live="polite"></p>
        <div class="stretch-bar" id="stretchBarTrack"><i id="stretchBar"></i></div>
        <div class="stretch-row">
          <span class="stretch-time" id="stretchTime"></span>
          <div class="stretch-actions">
            <button type="button" id="stretchMute"></button>
            <button type="button" id="stretchTimer"></button>
            <button type="button" id="stretchPause"></button>
            <button type="button" id="stretchSkip"></button>
          </div>
        </div>
      </div>
      <div id="stretchDone" hidden>
        <h2 id="stretchDoneTitle"></h2>
        <p id="stretchDoneBody"></p>
        <div class="stretch-actions">
          <button type="button" class="pri" id="stretchAgain"></button>
          <button type="button" id="stretchDoneBack"></button>
        </div>
      </div>
      <p class="stretch-disc"><span id="stretchDisc"></span> <span id="stretchPriv"></span> <span id="stretchCredit"></span></p>
    </div>
  </div>`;
  stretch.mounted = true;
  stretch.introLeft = stretch.introMs;
  const $ = id => document.getElementById(id);
  $('stretchBack').onclick = e => { e.stopPropagation(); closeStretch(); };
  $('stretchDoneBack').onclick = e => { e.stopPropagation(); closeStretch(); };
  $('stretchPause').onclick = e => { e.stopPropagation(); toggleStretchPause(); };
  $('stretchSkip').onclick = e => { e.stopPropagation(); skipStretchMove(); };
  $('stretchTimer').onclick = e => { e.stopPropagation(); enterCoachOnly('stretchCoachOnly'); };
  $('stretchMute').onclick = e => { e.stopPropagation(); stretch.chime = stretch.chime === false; };
  $('stretchAgain').onclick = e => { e.stopPropagation(); againStretch(); };
  $('stretchRoutines').innerHTML = ['desk', 'standing'].map(id => `<button type="button" data-routine="${id}"></button>`).join('');
  frame.querySelectorAll('[data-routine]').forEach(b => { b.onclick = e => { e.stopPropagation(); setStretchRoutine(b.dataset.routine); }; });
  $('stretchVideo').hidden = true;
  $('stretchImg').hidden = true;
  if (!NATIVE) {
    stretch.timers.push(setTimeout(() => {
      if (!stretch || stretch.mode === 'coach' || stretch.sawPose) return;
      enterCoachOnly('stretchCoachOnly');
    }, 4000));
  }
  startPoseSource();
  stretch.raf = requestAnimationFrame(stretchLoop);
}
function renderStretch() {
  if (!stretch) return;
  if (!stretch.mounted) mountStretch();
  layoutStretch();
}
function layoutPip() {
  const stage = document.getElementById('stretchStage');
  const card = document.getElementById('stretchCamCard');
  const video = document.getElementById('stretchVideo');
  const img = document.getElementById('stretchImg');
  if (!stage || !card) return;
  const sw = stage.clientWidth, sh = stage.clientHeight;
  if (sw < 8 || sh < 8) return;
  let aspect = 4 / 3;
  if (video && video.videoWidth > 0 && video.videoHeight > 0) aspect = video.videoWidth / video.videoHeight;
  else if (img && !img.hidden && img.naturalWidth > 0) aspect = img.naturalWidth / img.naturalHeight;
  let w = sw * 0.24;
  let h = w / aspect;
  const maxH = sh * 0.46;
  if (h > maxH) { h = maxH; w = Math.min(sw * 0.26, h * aspect); }
  w = Math.min(sw * 0.26, Math.max(sw * 0.22, w));
  h = w / aspect;
  if (h > maxH) h = maxH;
  card.style.width = Math.round(w) + 'px';
  card.style.height = Math.round(h) + 'px';
}
function layoutStretch() {
  if (!stretch || !stretch.mounted) return;
  sizeVars();
  const root = document.getElementById('stretchRoot');
  if (!root) return;
  const w = win.clientWidth, h = win.clientHeight;
  root.classList.toggle('stack', w < 760 || h < 480);
  const name = document.getElementById('stretchName');
  if (name) name.style.fontSize = Math.max(18, Math.min(28, Math.min(w, h) * 0.04)) + 'px';
  layoutPip();
}

function toggleStretchPause() {
  if (!stretch || stretch.phase === 'done') return;
  stretch.paused = !stretch.paused;
}
function skipStretchMove() {
  if (!stretch || stretch.phase === 'done') return;
  advanceStretch(true);
}
function againStretch() {
  if (!stretch) return;
  stretch.index = 0;
  stretch.phase = 'intro';
  stretch.progress = 0;
  stretch.skippedAny = false;
  stretch.recorded = false;
  stretch.paused = false;
  stretch.introLeft = stretch.introMs;
  stretch.poseClock = 0;
  stretch.matched = false;
}
function advanceStretch(skipped) {
  if (!stretch) return;
  if (skipped) stretch.skippedAny = true;
  const n = routineIds().length;
  if (stretch.index + 1 >= n) {
    stretch.phase = 'done';
    stretch.progress = 1;
    if (!stretch.recorded) {
      stretch.recorded = true;
      if (!stretch.skippedAny) {
        S.stretchLastDone = Date.now();
        S.stretchSnoozeUntil = null;
        save();
      }
    }
    return;
  }
  stretch.index += 1;
  stretch.progress = 0;
  stretch.phase = 'intro';
  stretch.introLeft = stretch.introMs;
  stretch.poseClock = 0;
  stretch.holdFrame = false;
  stretch.swingFor = -1;
  stretch.matched = false;
  stretch.seen = false;
}
function chimeEnabled() {
  return !!(stretch && !stretch.silent && stretch.chime !== false);
}
function finishStretchHold() {
  if (!stretch || stretch.phase !== 'hold') return;
  stretch.phase = 'celebrate';
  stretch.celebrateLeft = stretch.celebrateMs || 1200;
  stretch.progress = 1;
  playBingo();
}
function playStretchDing() {
  if (!chimeEnabled()) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = stretch.audio || new Ctx();
    stretch.audio = ctx;
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    const g = ctx.createGain();
    g.connect(ctx.destination);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.055, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    [784, 1175].forEach((freq, i) => {
      const o = ctx.createOscillator();
      o.type = i ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(freq, now);
      if (!i) o.frequency.exponentialRampToValueAtTime(1175, now + 0.09);
      o.connect(g);
      o.start(now);
      o.stop(now + 0.56);
    });
  } catch (e) {}
}

function stretchLoop(ts) {
  if (!stretch || !stretch.mounted) return;
  if (!stretch.lastTs) stretch.lastTs = ts;
  const dt = Math.min(80, Math.max(0, ts - stretch.lastTs));
  stretch.lastTs = ts;
  const move = currentMove();
  const timerMove = !!(move && move.timer);
  if (move && !timerMove && stretch.mode === 'tracking' && stretch.points && stretch.phase !== 'done' && stretch.phase !== 'celebrate') {
    const res = HitallPose.evaluatePose(stretch.points, move.id);
    stretch.matched = !!res.ok;
    stretch.seen = !!res.seen;
    stretch.feedback = res.feedback;
  } else if (stretch.mode !== 'tracking') {
    stretch.matched = false;
  }
  if (!stretch.paused) stretch.poseClock = (stretch.poseClock || 0) + dt;
  if (!stretch.paused && move) {
    if (stretch.phase === 'intro') {
      stretch.introLeft -= dt;
      if (stretch.introLeft <= 0) beginStretchDemo(move);
    } else if (stretch.phase === 'demo') {
      tickStretchDemo(move, dt);
    } else if (stretch.phase === 'hold') {
      if (timerMove || stretch.mode === 'coach' || stretch.matched) {
        const hold = Math.max(40, move.holdMs * (stretch.holdScale || 1));
        stretch.progress = Math.min(1, stretch.progress + dt / hold);
        if (stretch.progress >= 1) finishStretchHold();
      }
    } else if (stretch.phase === 'celebrate') {
      stretch.celebrateLeft -= dt;
      if (stretch.celebrateLeft <= 0) advanceStretch(false);
    }
  }
  showCoachPhoto();
  paintStretch();
  stretch.raf = requestAnimationFrame(stretchLoop);
}
function beginStretchDemo(move) {
  const url = window.HitallPose && HitallPose.coachClipUrl ? HitallPose.coachClipUrl(move.id) : '';
  const canDemo = stretch.clips !== false && !reduceMotion && !move.timer && url && !stretch.videoMiss[url];
  if (!canDemo) {
    stretch.phase = 'hold';
    stretch.holdFrame = false;
    return;
  }
  stretch.playId = (stretch.playId || 0) + 1;
  stretch.holdFrame = false;
  stretch.phase = 'demo';
  const poseAt = (HitallPose.coachPoseTime(move.id) || 2.5) * 1000;
  stretch.demoLeft = poseAt + 900;
}
function tickStretchDemo(move, dt) {
  const el = document.getElementById('coachMove');
  const url = HitallPose.coachClipUrl(move.id);
  const target = HitallPose.coachPoseTime(move.id) || 2.5;
  const live = !!(el && el.dataset.url === url && !stretch.videoMiss[url] && el.readyState >= 2);
  const atPose = live && el.currentTime >= target - 0.05 && el.currentTime <= target + 0.35;
  if (atPose) {
    el.pause();
    stretch.holdFrame = true;
    stretch.phase = 'hold';
    return;
  }
  stretch.demoLeft -= dt;
  if (stretch.videoMiss[url] || stretch.demoLeft <= 0) {
    stretch.holdFrame = false;
    stretch.phase = 'hold';
  }
}
function introPoseMix(ms) {
  const fadeIn = 1200, hold = 700, fadeOut = 480, loop = fadeIn + hold + fadeOut;
  const t = ((ms % loop) + loop) % loop;
  const ease = x => x * x * (3 - 2 * x);
  if (t < fadeIn) return ease(t / fadeIn);
  if (t < fadeIn + hold) return 1;
  return 1 - ease((t - fadeIn - hold) / fadeOut);
}
function preloadClip(moveId) {
  if (!stretch || stretch.clips === false || reduceMotion || !window.HitallPose) return;
  const url = moveId === 'neutral'
    ? (HitallPose.coachNeutralClip && HitallPose.coachNeutralClip())
    : (HitallPose.coachClipUrl && HitallPose.coachClipUrl(moveId));
  if (!url || stretch.videoMiss[url] || stretch.preloads[url]) return;
  const v = document.createElement('video');
  v.muted = true;
  v.preload = 'auto';
  v.playsInline = true;
  v.onerror = () => { stretch.videoMiss[url] = true; };
  v.src = url;
  stretch.preloads[url] = v;
}
function hideCoachClip(el) {
  if (!el) return;
  el.classList.remove('on');
  el.classList.remove('hold');
  if (!el.paused) el.pause();
}
function bindCoachClip(el, url) {
  if (!el || !url || stretch.videoMiss[url]) return '';
  if (el.dataset.url === url) return 'same';
  el.dataset.url = url;
  el.dataset.token = '';
  el.muted = true;
  el.defaultMuted = true;
  el.playsInline = true;
  el.preload = 'auto';
  el.onerror = () => {
    if (!stretch) return;
    stretch.videoMiss[url] = true;
    el.classList.remove('on');
    el.dataset.url = '';
    el.dataset.token = '';
  };
  el.src = url;
  return 'new';
}
function parkIdle(url) {
  const el = document.getElementById('coachIdle');
  hideCoachClip(document.getElementById('coachMove'));
  if (!bindCoachClip(el, url)) return false;
  el.loop = true;
  el.classList.remove('mirror');
  el.classList.remove('hold');
  if (stretch.paused) { if (!el.paused) el.pause(); }
  else if (el.paused) {
    const play = el.play();
    if (play && play.catch) play.catch(() => {});
  }
  el.classList.add('on');
  return true;
}
function parkMove(url, opts) {
  const el = document.getElementById('coachMove');
  hideCoachClip(document.getElementById('coachIdle'));
  const bound = bindCoachClip(el, url);
  if (!bound) return false;
  const token = opts.mode + '|' + url + '|' + (stretch.playId || 0);
  if (el.dataset.token !== token) {
    el.dataset.token = token;
    el.loop = !!opts.loop;
    const kick = () => {
      if (!stretch || el.dataset.token !== token || el.dataset.url !== url) return;
      if (opts.mode === 'demo') {
        try { el.currentTime = 0; } catch (e) {}
      }
      if (opts.play && !stretch.paused) {
        const play = el.play();
        if (play && play.catch) play.catch(() => {});
      }
    };
    if (bound === 'same' && el.readyState >= 2) kick();
    else el.onloadeddata = kick;
  }
  el.loop = !!opts.loop;
  el.classList.toggle('mirror', !!opts.mirror);
  el.classList.toggle('hold', !!opts.breathe && !reduceMotion);
  if (stretch.paused || opts.pause) {
    if (!el.paused) el.pause();
  } else if (opts.play && el.paused) {
    const play = el.play();
    if (play && play.catch) play.catch(() => {});
  }
  el.classList.add('on');
  return true;
}
function showCoachPhoto() {
  if (!stretch || !window.HitallPose) return;
  const photos = HitallPose.COACH_PHOTOS || {};
  const mirrorMap = HitallPose.COACH_PHOTO_MIRROR || {};
  const neutral = document.getElementById('coachNeutral');
  const pose = document.getElementById('coachPose');
  if (!neutral || !pose) return;
  if (neutral.getAttribute('src') !== photos.neutral) neutral.src = photos.neutral || '';
  const move = currentMove();
  const moveId = move ? move.id : '';
  if (stretch.preloadFor !== stretch.index + ':' + (stretch.routine || 'desk')) {
    stretch.preloadFor = stretch.index + ':' + (stretch.routine || 'desk');
    preloadClip('neutral');
    if (moveId) preloadClip(moveId);
    const next = routineIds()[stretch.index + 1];
    if (next) preloadClip(next);
  }
  const still = (moveId && photos[moveId]) || photos.neutral;
  const mirror = !!(moveId && mirrorMap[moveId]);
  const swing = !!(move && move.timer);
  const clipsOn = stretch.clips !== false && !reduceMotion;
  const moveUrl = moveId && HitallPose.coachClipUrl ? HitallPose.coachClipUrl(moveId) : '';
  const idleUrl = HitallPose.coachNeutralClip ? HitallPose.coachNeutralClip() : 'stretch/coach/video/00-neutral.mp4';
  if (swing && stretch.swingFor !== stretch.index) {
    stretch.swingFor = stretch.index;
    stretch.playId = (stretch.playId || 0) + 1;
  }
  let videoOn = false;
  if (clipsOn && stretch.phase === 'done' && !stretch.videoMiss[idleUrl]) {
    videoOn = parkIdle(idleUrl);
  } else if (clipsOn && swing && moveUrl && !stretch.videoMiss[moveUrl]) {
    videoOn = parkMove(moveUrl, { mode: 'swing', loop: true, play: true, mirror: mirror });
  } else if (clipsOn && stretch.phase === 'intro' && !stretch.videoMiss[idleUrl]) {
    videoOn = parkIdle(idleUrl);
  } else if (clipsOn && stretch.phase === 'demo' && moveUrl && !stretch.videoMiss[moveUrl]) {
    videoOn = parkMove(moveUrl, { mode: 'demo', loop: false, play: true, mirror: mirror });
  } else if (clipsOn && stretch.holdFrame && (stretch.phase === 'hold' || stretch.phase === 'celebrate') && moveUrl && !stretch.videoMiss[moveUrl]) {
    videoOn = parkMove(moveUrl, { mode: 'hold', loop: false, pause: true, mirror: mirror, breathe: stretch.phase === 'hold' });
  } else {
    hideCoachClip(document.getElementById('coachIdle'));
    hideCoachClip(document.getElementById('coachMove'));
  }
  if (pose.getAttribute('src') !== still) pose.src = still || '';
  pose.classList.toggle('mirror', mirror && !videoOn);
  const breatheStill = !videoOn && stretch.phase === 'hold' && !reduceMotion;
  pose.classList.toggle('breathe', breatheStill);
  pose.style.transition = stretch.phase === 'intro' || stretch.phase === 'demo' ? 'none' : '';
  let mix = 0;
  if (videoOn) mix = 0;
  else if (stretch.phase === 'hold' || stretch.phase === 'celebrate' || stretch.phase === 'demo') mix = 1;
  else if (stretch.phase === 'intro' && moveId && !reduceMotion) mix = introPoseMix(stretch.poseClock || 0);
  pose.style.opacity = String(mix);
}

function feedbackKey() {
  if (!stretch) return '';
  if (stretch.phase === 'intro' || stretch.phase === 'demo') return 'stretchGetReady';
  if (stretch.phase === 'celebrate') return 'stretchNice';
  if (stretch.mode === 'coach') return stretch.coachReason === 'stretchCameraDenied' ? 'stretchCameraDenied' : 'stretchCoachOnly';
  if (!stretch.cameraReady && !stretch.sawPose) return 'stretchCameraWaiting';
  if (stretch.phase === 'hold' && currentMove() && currentMove().timer && stretch.mode !== 'coach') return 'stretchFeedbackSwing';
  if (stretch.phase === 'hold') return stretch.feedback || 'stretchFeedbackFrame';
  return 'stretchGetReady';
}
function paintStretch() {
  if (!stretch || !stretch.mounted) return;
  const $ = id => document.getElementById(id);
  const move = currentMove();
  const done = stretch.phase === 'done';
  const total = routineIds().length;
  $('stretchKicker').textContent = L('stretchKicker');
  frame.querySelectorAll('[data-routine]').forEach(b => {
    b.textContent = L(b.dataset.routine === 'standing' ? 'stretchRoutineStanding' : 'stretchRoutineDesk');
    b.classList.toggle('on', b.dataset.routine === (stretch.routine || 'desk'));
  });
  $('stretchCoachTag').textContent = L('stretchCoach');
  $('stretchYou').textContent = L('stretchYou');
  $('stretchBack').textContent = L('stretchBack');
  $('stretchCount').textContent = done ? L('stretchMoveOf', { n: total, total: total }) : L('stretchMoveOf', { n: stretch.index + 1, total: total });
  $('stretchDisc').textContent = L('stretchDisclaimer');
  $('stretchPriv').textContent = L('stretchPrivacy');
  $('stretchCredit').textContent = L('stretchCredit');
  $('stretchMove').hidden = done;
  $('stretchDone').hidden = !done;
  const bingo = $('stretchBingo');
  if (bingo && stretch.phase !== 'celebrate') bingo.hidden = true;
  const mute = $('stretchMute');
  if (mute) mute.textContent = chimeEnabled() ? L('stretchChime') : L('stretchMuted');
  if (done) {
    $('stretchDoneTitle').textContent = L('stretchDoneTitle');
    $('stretchDoneBody').textContent = L('stretchDoneBody');
    $('stretchAgain').textContent = L('stretchAgain');
    $('stretchDoneBack').textContent = L('stretchBack');
  } else if (move) {
    $('stretchName').textContent = stretchText(move.name);
    $('stretchHint').textContent = stretchText(move.hint);
    $('stretchFb').textContent = stretch.paused ? L('stretchPause') : L(feedbackKey());
    const hold = move.holdMs * (stretch.holdScale || 1);
    const leftMs = stretch.phase === 'hold' ? (1 - stretch.progress) * hold : hold;
    $('stretchTime').textContent = L('stretchSeconds', { n: Math.max(0, Math.ceil(leftMs / 1000)) });
    const bar = $('stretchBar');
    const shown = stretch.phase === 'celebrate' ? 1 : stretch.progress;
    bar.style.width = (shown * 100) + '%';
    $('stretchBarTrack').classList.toggle('hot', stretch.matched || stretch.phase === 'celebrate');
    $('stretchPause').textContent = stretch.paused ? L('stretchResume') : L('stretchPause');
    $('stretchSkip').textContent = L('stretchSkip');
    const timerBtn = $('stretchTimer');
    timerBtn.textContent = L('stretchUseTimer');
    timerBtn.hidden = stretch.mode === 'coach';
  }
  const cam = $('stretchCam');
  const coachMode = stretch.mode === 'coach';
  const waiting = stretch.mode !== 'coach' && !stretch.sawPose;
  cam.classList.toggle('is-coach', coachMode);
  cam.classList.toggle('show-msg', coachMode || waiting);
  $('stretchCamMsg').textContent = coachMode ? L(stretch.coachReason === 'stretchCameraDenied' ? 'stretchCameraDenied' : 'stretchCoachOnly') : L('stretchCameraWaiting');
  const video = $('stretchVideo');
  const img = $('stretchImg');
  if (stretch.studioPreview) { video.hidden = true; img.hidden = true; }
  layoutPip();
  drawSkeleton($('stretchSkel'), video, img);
}
function playBingo() {
  const layer = document.getElementById('stretchBingo');
  const sub = document.getElementById('bingoSub');
  const word = document.getElementById('bingoWord');
  if (word) word.textContent = L('stretchBingo');
  if (sub) sub.textContent = L('stretchNice');
  if (layer) {
    layer.hidden = false;
    layer.classList.remove('go');
    void layer.offsetWidth;
    layer.classList.add('go');
  }
  const pip = document.getElementById('stretchCam');
  if (pip) {
    pip.classList.remove('perfect');
    void pip.offsetWidth;
    pip.classList.add('perfect');
  }
  burstConfetti(document.getElementById('bingoBits'));
  playStretchDing();
}
function burstConfetti(canvas) {
  if (!canvas || reduceMotion) return;
  const stage = document.getElementById('stretchStage');
  if (!stage) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = stage.clientWidth, h = stage.clientHeight;
  if (w < 8 || h < 8) return;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const colors = ['#F8F1DE', '#F3D48A', '#E2B657', '#C9963A', '#FFF6D8'];
  const cx = w * 0.5, cy = h * 0.46;
  const bits = [];
  for (let i = 0; i < 72; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 90 + Math.random() * 260;
    bits.push({
      x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 50,
      g: 380 + Math.random() * 220, s: 3 + Math.random() * 5,
      r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 9,
      c: colors[i % colors.length],
    });
  }
  let prev = performance.now();
  const t0 = prev;
  function frame(now) {
    if (!stretch || stretch.phase !== 'celebrate') { ctx.clearRect(0, 0, w, h); return; }
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    ctx.clearRect(0, 0, w, h);
    const life = 1 - Math.min(1, (now - t0) / 1200);
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i];
      b.vy += b.g * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.r += b.vr * dt;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.r);
      ctx.globalAlpha = Math.max(0, life);
      ctx.fillStyle = b.c;
      ctx.fillRect(-b.s / 2, -b.s * 0.32, b.s, b.s * 0.64);
      ctx.restore();
    }
    if (now - t0 < 1200) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function fitCanvas(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (w < 2 || h < 2) return null;
  const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx: ctx, w: w, h: h };
}
function containBox(srcW, srcH, dstW, dstH) {
  const s = Math.min(dstW / srcW, dstH / srcH);
  const w = srcW * s, h = srcH * s;
  return { x: (dstW - w) / 2, y: (dstH - h) / 2, w: w, h: h };
}
function drawSkeleton(canvas, video, img) {
  const box = fitCanvas(canvas);
  if (!box) return;
  const ctx = box.ctx, w = box.w, h = box.h;
  ctx.clearRect(0, 0, w, h);
  const lm = stretch && stretch.points;
  let frame = null;
  if (stretch && stretch.studioPreview) {
    ctx.fillStyle = '#120E0A';
    ctx.fillRect(0, 0, w, h);
    frame = containBox(3, 4, w, h);
  } else if (img && !img.hidden && img.naturalWidth) {
    frame = containBox(img.naturalWidth, img.naturalHeight, w, h);
  } else if (video && video.videoWidth) {
    frame = containBox(video.videoWidth, video.videoHeight, w, h);
  }
  if (!lm || !frame) return;
  function xy(name) {
    const p = lm[name];
    if (!p || (p.v != null && p.v < 0.35) || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
    return [frame.x + p.x * frame.w, frame.y + p.y * frame.h];
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(20,16,12,.55)';
  ctx.lineWidth = Math.max(10, Math.min(w, h) * 0.045);
  ctx.beginPath();
  for (let i = 0; i < SKEL_BONES.length; i++) {
    const a = xy(SKEL_BONES[i][0]), b = xy(SKEL_BONES[i][1]);
    if (!a || !b) continue;
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
  }
  ctx.stroke();
  ctx.strokeStyle = '#E2B657';
  ctx.lineWidth = Math.max(2.5, Math.min(w, h) * 0.012);
  ctx.beginPath();
  for (let i = 0; i < SKEL_BONES.length; i++) {
    const a = xy(SKEL_BONES[i][0]), b = xy(SKEL_BONES[i][1]);
    if (!a || !b) continue;
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
  }
  const nose = xy('nose');
  const ls = xy('leftShoulder'), rs = xy('rightShoulder');
  let headR = 0;
  if (nose && ls && rs) {
    const mid = [(ls[0] + rs[0]) / 2, (ls[1] + rs[1]) / 2];
    const sw = Math.hypot(rs[0] - ls[0], rs[1] - ls[1]);
    headR = Math.max(8, sw * 0.2);
    const dx = mid[0] - nose[0], dy = mid[1] - nose[1];
    const len = Math.hypot(dx, dy) || 1;
    ctx.moveTo(nose[0] + dx / len * headR, nose[1] + dy / len * headR);
    ctx.lineTo(mid[0], mid[1]);
  }
  ctx.stroke();
  if (nose && headR) {
    ctx.beginPath();
    ctx.arc(nose[0], nose[1], headR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(16,12,8,.78)';
    ctx.fill();
    ctx.lineWidth = Math.max(2, headR * 0.16);
    ctx.strokeStyle = '#E2B657';
    ctx.stroke();
  }
  const dots = ['leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftWrist', 'rightWrist', 'leftHip', 'rightHip'];
  for (let i = 0; i < dots.length; i++) {
    const p = xy(dots[i]);
    if (!p) continue;
    ctx.beginPath();
    ctx.arc(p[0], p[1], dots[i] === 'nose' ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#F6E7C1';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#1A140C';
    ctx.stroke();
  }
}

function enterCoachOnly(reason) {
  if (!stretch) return;
  stretch.mode = 'coach';
  stretch.coachReason = reason || 'stretchCoachOnly';
  stretch.matched = false;
  stretch.points = null;
  stopStretchStream();
  if (stretch.native || NATIVE) post({ type: 'poseStop' });
  stretch.native = false;
}
function startPoseSource() {
  if (!stretch) return;
  if (NATIVE) {
    stretch.mode = 'starting';
    stretch.native = true;
    post({ type: 'poseStart' });
    return;
  }
  startBrowserCamera();
}
async function startBrowserCamera() {
  if (!stretch) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    enterCoachOnly('stretchCameraDenied');
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
    });
    if (!stretch || stretch.mode === 'coach') {
      stream.getTracks().forEach(t => t.stop());
      return;
    }
    stretch.stream = stream;
    const video = document.getElementById('stretchVideo');
    if (!video) { stream.getTracks().forEach(t => t.stop()); return; }
    video.srcObject = stream;
    video.hidden = !!stretch.studioPreview;
    video.muted = true;
    await video.play().catch(() => {});
    stretch.cameraReady = true;
    if (stretch.mode === 'starting') stretch.mode = 'tracking';
  } catch (e) {
    if (stretch && stretch.mode !== 'coach') enterCoachOnly('stretchCameraDenied');
  }
}
function onPoseFrame(msg) {
  if (!stretch) return;
  if (typeof msg === 'string') {
    try { msg = JSON.parse(msg); } catch (e) { return; }
  }
  if (!msg || typeof msg !== 'object') return;
  if (msg.denied) { enterCoachOnly('stretchCameraDenied'); return; }
  if (msg.ready) {
    stretch.cameraReady = true;
    if (stretch.mode === 'starting') stretch.mode = 'tracking';
  }
  if (msg.points) {
    stretch.points = HitallPose.landmarksFromVision(msg.points);
    stretch.sawPose = true;
    stretch.cameraReady = true;
    if (stretch.mode !== 'coach') stretch.mode = 'tracking';
  } else if (msg.landmarks) {
    stretch.points = msg.landmarks;
    stretch.sawPose = true;
    stretch.cameraReady = true;
    if (stretch.mode !== 'coach') stretch.mode = 'tracking';
  }
  if (typeof msg.image === 'string') {
    const img = document.getElementById('stretchImg');
    const video = document.getElementById('stretchVideo');
    if (img) {
      img.src = msg.image;
      img.hidden = !!(stretch && stretch.studioPreview);
      if (video) video.hidden = true;
    }
  }
}

function stretchState() {
  if (!stretch) return null;
  const move = currentMove();
  return {
    phase: stretch.phase,
    index: stretch.index,
    moveId: move && move.id,
    progress: stretch.progress,
    mode: stretch.mode,
    feedback: feedbackKey(),
    matched: !!stretch.matched,
    seen: !!stretch.seen,
    skippedAny: !!stretch.skippedAny,
    paused: !!stretch.paused,
    routine: stretch.routine || 'desk',
    timer: !!(move && move.timer),
    name: move ? stretchText(move.name) : '',
  };
}
function tuneStretch(opts) {
  stretchTune = Object.assign(stretchTune, opts || {});
  if (stretch) {
    Object.assign(stretch, opts || {});
    if (opts && opts.introMs != null && stretch.phase === 'intro') stretch.introLeft = Math.min(stretch.introLeft, opts.introMs);
  }
}

document.addEventListener('click', e => {
  const t = e.target && e.target.closest && e.target.closest('#tbStretch, #nudgeGo, #nudgeLater');
  if (!t) return;
  e.stopPropagation();
  e.preventDefault();
  if (t.id === 'nudgeLater') {
    S.stretchSnoozeUntil = Date.now() + 15 * 60 * 1000;
    save();
    render();
    return;
  }
  openStretch();
}, true);
document.addEventListener('keydown', e => {
  if (!stretch || !stretch.mounted) return;
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.key === 'Escape') { e.preventDefault(); closeStretch(); }
  else if (e.key === ' ') { e.preventDefault(); toggleStretchPause(); }
});

window.renderStretch = renderStretch;
window.layoutStretch = layoutStretch;
window.stretchNudgeDue = stretchNudgeDue;
window.hitallMaybeNudge = hitallMaybeNudge;
window.__hitallPoseFrame = onPoseFrame;
window.HitallStretchUI = {
  open: openStretch,
  close: closeStretch,
  teardown: teardownStretch,
  tune: tuneStretch,
  state: stretchState,
  setRoutine: setStretchRoutine,
  seek: seekStretch,
  coachOnly: () => enterCoachOnly('stretchCameraDenied'),
};
