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

check('routine ids exist and holds are 10–15s', () => {
  assert.ok(pose.STRETCH_ROUTINE.length >= 6 && pose.STRETCH_ROUTINE.length <= 8);
  for (const id of pose.STRETCH_ROUTINE) {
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
});

check('full routine lands around two minutes', () => {
  const ms = pose.routineTimelineMs();
  assert.ok(ms >= 90 * 1000 && ms <= 3 * 60 * 1000, 'timeline ' + ms);
});

check('angleAt knows a straight line and a right angle', () => {
  const straight = pose.angleAt({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 });
  const right = pose.angleAt({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 });
  assert.ok(Math.abs(straight - 180) < 0.01, straight);
  assert.ok(Math.abs(right - 90) < 0.01, right);
  assert.strictEqual(pose.angleAt(null, { x: 0, y: 0 }, { x: 1, y: 0 }), null);
});

check('each sample pose matches its move and a neutral pose matches none', () => {
  for (const id of pose.STRETCH_ROUTINE) {
    const hit = pose.evaluatePose(pose.SAMPLE_POSES[id], id);
    assert.strictEqual(hit.ok, true, id + ' should match, got ' + hit.feedback + ' score ' + hit.score);
    assert.strictEqual(hit.feedback, 'stretchFeedbackHold', id);
    const miss = pose.evaluatePose(pose.SAMPLE_POSES.neutral, id);
    assert.strictEqual(miss.ok, false, id + ' neutral should not match');
    assert.ok(miss.feedback && miss.feedback !== 'stretchFeedbackHold', id);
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

check('overhead cues distinguish hidden hands, low arms, and bent elbows', () => {
  const hidden = pose.withJoints(pose.SAMPLE_POSES.overheadReach, { leftWrist: { v: 0.05 } });
  assert.strictEqual(pose.evaluatePose(hidden, 'overheadReach').feedback, 'stretchFeedbackHands');
  const low = pose.withJoints(pose.SAMPLE_POSES.neutral, {
    leftWrist: { x: 0.66, y: 0.36 }, rightWrist: { x: 0.34, y: 0.36 },
    leftElbow: { x: 0.70, y: 0.40 }, rightElbow: { x: 0.30, y: 0.40 },
  });
  assert.strictEqual(pose.evaluatePose(low, 'overheadReach').feedback, 'stretchFeedbackArmsHigher');
  const bent = pose.withJoints(pose.SAMPLE_POSES.overheadReach, {
    leftElbow: { x: 0.40, y: 0.16 }, leftWrist: { x: 0.62, y: 0.08 },
  });
  const bentRes = pose.evaluatePose(bent, 'overheadReach');
  assert.strictEqual(bentRes.ok, false);
  assert.strictEqual(bentRes.feedback, 'stretchFeedbackElbows');
});

check('missing body asks the person to step into frame and never throws', () => {
  const headless = pose.evaluatePose({}, 'neckTiltL');
  assert.strictEqual(headless.ok, false);
  assert.strictEqual(headless.seen, false);
  assert.strictEqual(headless.feedback, 'stretchFeedbackFrame');
  assert.strictEqual(pose.evaluatePose(null, 'crossBody').ok, false);
  assert.strictEqual(pose.evaluatePose(pose.SAMPLE_POSES.neutral, 'not-a-move').ok, false);
  const nan = pose.withJoints(pose.SAMPLE_POSES.neutral, { nose: { x: NaN, y: 0.3, v: 1 } });
  assert.doesNotThrow(() => pose.evaluatePose(nan, 'neckTiltL'));
  assert.strictEqual(pose.evaluatePose(nan, 'neckTiltL').seen, false);
  const dim = pose.withJoints(pose.SAMPLE_POSES.neckTiltL, { nose: { v: 0.05 } });
  assert.strictEqual(pose.evaluatePose(dim, 'neckTiltL').seen, false);
});

check('cross-body, chest, wrist, and twist reject a resting posture with a useful cue', () => {
  assert.strictEqual(pose.evaluatePose(pose.SAMPLE_POSES.neutral, 'crossBody').feedback, 'stretchFeedbackAcross');
  assert.strictEqual(pose.evaluatePose(pose.SAMPLE_POSES.neutral, 'wristStretch').feedback, 'stretchFeedbackWrist');
  assert.strictEqual(pose.evaluatePose(pose.SAMPLE_POSES.neutral, 'seatedTwist').feedback, 'stretchFeedbackTwist');
  const chest = pose.evaluatePose(pose.SAMPLE_POSES.neutral, 'chestOpener');
  assert.strictEqual(chest.ok, false);
  assert.ok(chest.feedback === 'stretchFeedbackChest' || chest.feedback === 'stretchFeedbackElbowsOut', chest.feedback);
});

check('chest opener accepts hidden hands when the elbows are wide', () => {
  const hidden = pose.withJoints(pose.SAMPLE_POSES.chestOpener, {
    leftWrist: { v: 0.02 }, rightWrist: { v: 0.02 },
  });
  assert.strictEqual(pose.evaluatePose(hidden, 'chestOpener').ok, true);
  const akimbo = pose.withJoints(pose.SAMPLE_POSES.neutral, {
    leftElbow: { x: 0.86, y: 0.58 }, rightElbow: { x: 0.14, y: 0.58 },
    leftWrist: { x: 0.78, y: 0.72 }, rightWrist: { x: 0.22, y: 0.72 },
  });
  assert.strictEqual(pose.evaluatePose(akimbo, 'chestOpener').ok, false);
});

check('either wrist or either arm across the chest counts', () => {
  const otherWrist = pose.withJoints(pose.SAMPLE_POSES.neutral, {
    rightElbow: { x: 0.16, y: 0.49 }, rightWrist: { x: 0.02, y: 0.50 },
    leftElbow: { x: 0.22, y: 0.56 }, leftWrist: { x: 0.06, y: 0.52 },
  });
  assert.strictEqual(pose.evaluatePose(otherWrist, 'wristStretch').ok, true);
  const otherArm = pose.withJoints(pose.SAMPLE_POSES.neutral, {
    rightElbow: { x: 0.48, y: 0.56 }, rightWrist: { x: 0.64, y: 0.50 },
  });
  assert.strictEqual(pose.evaluatePose(otherArm, 'crossBody').ok, true);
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
  assert.strictEqual(pose.evaluatePose(lm, 'overheadReach').ok, false);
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
