/* Pose-matching checks for the desk stretch. Run: node test/stretch-pose.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const pose = require('../stretch/pose.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('ok  ' + name);
}

check('desk and standing routines are editable lists of 10–15s holds', () => {
  const desk = pose.STRETCH_ROUTINES.desk.moves;
  const standing = pose.STRETCH_ROUTINES.standing.moves;
  assert.deepStrictEqual(pose.STRETCH_ROUTINE, desk);
  assert.deepStrictEqual(desk.slice(0, 5), ['neckTiltL', 'neckTiltR', 'neckDiagL', 'neckDiagR', 'handsBehindHead']);
  assert.ok(desk.indexOf('tricepsL') < desk.indexOf('armsWide'));
  assert.ok(desk.indexOf('armsWide') < desk.indexOf('crossL'));
  assert.ok(desk.indexOf('crossR') < desk.indexOf('sideBendL'));
  assert.deepStrictEqual(desk.slice(-2), ['armSwing', 'openBreath']);
  assert.deepStrictEqual(standing, ['quadL', 'quadR', 'lungeL', 'lungeR', 'hamstringL', 'hamstringR']);
  for (const id of desk.concat(standing)) {
    const move = pose.STRETCH_MOVES[id];
    assert.ok(move, id);
    assert.ok(move.holdMs >= 10000 && move.holdMs <= 15000, id + ' holdMs');
    for (const lang of ['en', 'zh', 'zh_TW']) {
      assert.ok(move.name[lang] && move.name[lang].trim(), id + ' name ' + lang);
      assert.ok(move.hint[lang] && move.hint[lang].trim(), id + ' hint ' + lang);
    }
    assert.notStrictEqual(move.name.zh, move.name.zh_TW, id + ' zh/zh_TW name');
    assert.notStrictEqual(move.hint.zh, move.hint.zh_TW, id + ' zh/zh_TW hint');
  }
  assert.strictEqual(pose.STRETCH_MOVES.armSwing.timer, true);
});

check('desk routine is about three minutes and standing is a shorter add-on', () => {
  const desk = pose.routineTimelineMs();
  const standing = pose.routineTimelineMs({ routine: pose.STRETCH_ROUTINES.standing.moves });
  assert.ok(desk >= 2.6 * 60 * 1000 && desk <= 4 * 60 * 1000, 'desk ' + desk);
  assert.ok(standing >= 70 * 1000 && standing <= 2.5 * 60 * 1000, 'standing ' + standing);
});

check('angleAt knows a straight line and a right angle', () => {
  const straight = pose.angleAt({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 });
  const right = pose.angleAt({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 });
  assert.ok(Math.abs(straight - 180) < 0.01, straight);
  assert.ok(Math.abs(right - 90) < 0.01, right);
  assert.strictEqual(pose.angleAt(null, { x: 0, y: 0 }, { x: 1, y: 0 }), null);
});

check('each sample pose matches its move and a resting pose does not, except the timer swing', () => {
  const ids = pose.STRETCH_ROUTINES.desk.moves.concat(pose.STRETCH_ROUTINES.standing.moves);
  for (const id of ids) {
    const hit = pose.evaluatePose(pose.SAMPLE_POSES[id], id);
    assert.strictEqual(hit.ok, true, id + ' should match, got ' + hit.feedback + ' score ' + hit.score);
    assert.strictEqual(hit.feedback, 'stretchFeedbackHold', id);
    const rest = (id.startsWith('quad') || id.startsWith('lunge') || id.startsWith('ham')) ? pose.SAMPLE_POSES.standing : pose.SAMPLE_POSES.neutral;
    const miss = pose.evaluatePose(rest, id);
    if (pose.STRETCH_MOVES[id].timer) {
      assert.strictEqual(miss.ok, true, id + ' timer still runs while the person is in frame');
    } else {
      assert.strictEqual(miss.ok, false, id + ' rest should not match');
      assert.ok(miss.feedback && miss.feedback !== 'stretchFeedbackHold', id);
    }
  }
});

check('left and right holds do not accept the other side', () => {
  const pairs = [['neckTiltL', 'neckTiltR'], ['neckDiagL', 'neckDiagR'], ['tricepsL', 'tricepsR'], ['crossL', 'crossR'], ['sideBendL', 'sideBendR'], ['quadL', 'quadR'], ['lungeL', 'lungeR'], ['hamstringL', 'hamstringR']];
  for (const [a, b] of pairs) {
    assert.strictEqual(pose.evaluatePose(pose.SAMPLE_POSES[a], b).ok, false, a + ' vs ' + b);
    assert.strictEqual(pose.evaluatePose(pose.SAMPLE_POSES[b], a).ok, false, b + ' vs ' + a);
  }
});

check('neck sides are distinct and the wrong way gets a side cue', () => {
  const left = pose.evaluatePose(pose.SAMPLE_POSES.neckTiltL, 'neckTiltR');
  const right = pose.evaluatePose(pose.SAMPLE_POSES.neckTiltR, 'neckTiltL');
  assert.strictEqual(left.ok, false);
  assert.strictEqual(right.ok, false);
  assert.strictEqual(left.feedback, 'stretchFeedbackNeckSide');
  assert.strictEqual(right.feedback, 'stretchFeedbackNeckSide');
  const shy = pose.withJoints(pose.SAMPLE_POSES.neutral, { nose: { x: 0.53, y: 0.32 } });
  const partial = pose.evaluatePose(shy, 'neckTiltL');
  assert.strictEqual(partial.ok, false);
  assert.strictEqual(partial.feedback, 'stretchFeedbackNeckMore');
  assert.ok(partial.score > 0 && partial.score < 1, partial.score);
});

check('triceps and side bend ask for the arm when it is still down', () => {
  const low = pose.evaluatePose(pose.SAMPLE_POSES.neutral, 'tricepsL');
  assert.strictEqual(low.ok, false);
  assert.strictEqual(low.feedback, 'stretchFeedbackArmsHigher');
  const side = pose.evaluatePose(pose.SAMPLE_POSES.neutral, 'sideBendL');
  assert.strictEqual(side.feedback, 'stretchFeedbackArmsHigher');
  const hidden = pose.withJoints(pose.SAMPLE_POSES.tricepsL, { leftWrist: { v: 0.05 } });
  assert.strictEqual(pose.evaluatePose(hidden, 'tricepsL').feedback, 'stretchFeedbackHands');
});

check('missing body asks the person to step into frame and never throws', () => {
  const headless = pose.evaluatePose({}, 'neckTiltL');
  assert.strictEqual(headless.ok, false);
  assert.strictEqual(headless.seen, false);
  assert.strictEqual(headless.feedback, 'stretchFeedbackFrame');
  assert.strictEqual(pose.evaluatePose(null, 'crossL').ok, false);
  assert.strictEqual(pose.evaluatePose(pose.SAMPLE_POSES.neutral, 'not-a-move').ok, false);
  const nan = pose.withJoints(pose.SAMPLE_POSES.neutral, { nose: { x: NaN, y: 0.3, v: 1 } });
  assert.doesNotThrow(() => pose.evaluatePose(nan, 'neckTiltL'));
  assert.strictEqual(pose.evaluatePose(nan, 'neckTiltL').seen, false);
  const dim = pose.withJoints(pose.SAMPLE_POSES.neckTiltL, { nose: { v: 0.05 } });
  assert.strictEqual(pose.evaluatePose(dim, 'neckTiltL').seen, false);
});

check('hands behind the head, arms wide, and a fold each reject a resting posture', () => {
  assert.strictEqual(pose.evaluatePose(pose.SAMPLE_POSES.neutral, 'handsBehindHead').feedback, 'stretchFeedbackBehindHead');
  assert.strictEqual(pose.evaluatePose(pose.SAMPLE_POSES.neutral, 'armsWide').feedback, 'stretchFeedbackWide');
  assert.strictEqual(pose.evaluatePose(pose.SAMPLE_POSES.neutral, 'openBreath').feedback, 'stretchFeedbackBreathe');
  assert.strictEqual(pose.evaluatePose(pose.SAMPLE_POSES.standing, 'hamstringL').ok, false);
  assert.strictEqual(pose.evaluatePose(pose.SAMPLE_POSES.neutral, 'quadL').feedback, 'stretchFeedbackLegs');
});

check('every routine move has a bundled coach photo', () => {
  const ids = pose.STRETCH_ROUTINES.desk.moves.concat(pose.STRETCH_ROUTINES.standing.moves);
  const missing = [];
  for (const id of ids) {
    const rel = pose.COACH_PHOTOS[id];
    assert.ok(rel, id + ' has no photo path');
    const file = path.join(__dirname, '..', rel);
    if (!fs.existsSync(file)) missing.push(id + ' -> ' + rel);
  }
  assert.deepStrictEqual(missing, []);
  assert.ok(fs.existsSync(path.join(__dirname, '..', pose.COACH_PHOTOS.neutral)));
  assert.strictEqual(pose.COACH_PHOTO_MIRROR.neckDiagR, true);
  assert.strictEqual(pose.COACH_PHOTOS.neckDiagL, pose.COACH_PHOTOS.neckDiagR);
  assert.strictEqual(pose.coachClipUrl('tricepsL'), 'stretch/coach/video/05-overhead-triceps-left.mp4');
  assert.strictEqual(pose.coachClipUrl('lungeL'), 'stretch/coach/video/17-low-lunge-right-leg-back.mp4');
  assert.strictEqual(pose.coachClipUrl('nope'), '');
  assert.strictEqual(pose.coachNeutralClip(), 'stretch/coach/video/00-neutral.mp4');
  assert.strictEqual(pose.coachPoseTime('neckTiltL'), 2.5);
  assert.strictEqual(pose.coachPoseTime('quadR'), 2.5);
  assert.strictEqual(pose.coachPoseTime('lungeL'), 2.8);
  assert.strictEqual(pose.coachPoseTime('lungeR'), 2.8);
  assert.strictEqual(pose.coachPoseTime('hamstringL'), 2.8);
  assert.strictEqual(pose.coachPoseTime('hamstringR'), 2.8);
  assert.strictEqual(pose.coachPoseTime('nope'), 0);
  const seen = new Set();
  for (const id of Object.keys(pose.COACH_PHOTOS)) {
    const url = id === 'neutral' ? pose.coachNeutralClip() : pose.coachClipUrl(id);
    assert.ok(fs.existsSync(path.join(__dirname, '..', url)), url);
    seen.add(url);
  }
  assert.strictEqual(seen.size, 20);
});

check('BINGO stays BINGO and the small line is translated', () => {
  const src = fs.readFileSync(path.join(__dirname, '../stretch/session.js'), 'utf8');
  assert.strictEqual(src.split("stretchBingo: 'BINGO!'").length - 1, 3);
  assert.ok(src.includes("stretchNice: 'Nice'"));
  assert.strictEqual(src.split("stretchNice: '做得好'").length - 1, 2);
});

check('the copy does not name a source video', () => {
  const blob = ['stretch/pose.js', 'stretch/session.js', 'widget.html', 'README.md'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
  assert.ok(!/MIZI|Bilibili|BV1a6/i.test(blob));
  assert.ok(blob.includes('Inspired by common desk stretches.'));
});

check('Vision y-up points flip into y-down landmarks and drop weak joints', () => {
  const lm = pose.landmarksFromVision({
    nose: { x: 0.5, y: 0.8, c: 0.9 },
    leftShoulder: { x: 0.2, y: 0.4, c: 0.01 },
    rightShoulder: { x: 0.7, y: 0.4, c: 0.8 },
  });
  assert.ok(Math.abs(lm.nose.y - 0.2) < 1e-9);
  assert.ok(Math.abs(lm.nose.x - 0.5) < 1e-9);
  assert.ok(Math.abs(lm.nose.v - 0.9) < 1e-9);
  assert.strictEqual(lm.leftShoulder, undefined);
  assert.ok(Math.abs(lm.rightShoulder.y - 0.6) < 1e-9);
  assert.deepStrictEqual(pose.landmarksFromVision(null), {});
});

check('a Vision-shaped neutral body does not count as a finished stretch', () => {
  const vision = {};
  for (const [k, p] of Object.entries(pose.SAMPLE_POSES.neutral)) {
    vision[k] = { x: p.x, y: 1 - p.y, c: p.v };
  }
  const lm = pose.landmarksFromVision(vision);
  assert.strictEqual(pose.evaluatePose(lm, 'neckTiltL').ok, false);
  assert.strictEqual(pose.evaluatePose(lm, 'armsWide').ok, false);
  const tilted = {};
  for (const [k, p] of Object.entries(pose.SAMPLE_POSES.neckTiltL)) tilted[k] = { x: p.x, y: 1 - p.y, c: 0.95 };
  assert.strictEqual(pose.evaluatePose(pose.landmarksFromVision(tilted), 'neckTiltL').ok, true);
});

check('session strings cover every pose feedback key in all three languages', () => {
  const src = fs.readFileSync(path.join(__dirname, '../stretch/session.js'), 'utf8');
  for (const key of pose.POSE_FEEDBACK_KEYS) {
    const n = src.split(key).length - 1;
    assert.ok(n >= 3, key + ' appearances ' + n);
  }
});

console.log('\n' + passed + ' passed');
