/* Headless check of the stretch session, with a fake camera and injected poses.
   Needs Google Chrome and puppeteer-core:
     npm install --prefix /tmp/hitall-preview puppeteer-core
     NODE_PATH=/tmp/hitall-preview/node_modules node test/stretch-ui.mjs
*/
import { createServer } from 'http';
import { readFile } from 'fs/promises';
import { extname, join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { mkdir, writeFile } from 'fs/promises';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const chromePath = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const outDir = process.env.SHOT_DIR || '/tmp/hitall-shots';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.mp4': 'video/mp4' };

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const rel = decodeURIComponent(url.pathname === '/' ? '/widget.html' : url.pathname);
  if (rel === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  try {
    const body = await readFile(join(root, rel));
    res.writeHead(200, { 'Content-Type': types[extname(rel)] || 'application/octet-stream' });
    res.end(body);
  } catch (e) {
    console.error('404', rel);
    res.writeHead(404); res.end('missing ' + rel);
  }
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
let puppeteer;
try {
  puppeteer = await import('puppeteer-core');
} catch (e) {
  const fallback = process.env.PUPPETEER_CORE || '/tmp/hitall-preview/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';
  puppeteer = await import(pathToFileURL(fallback).href);
}
await mkdir(outDir, { recursive: true });

const browser = await puppeteer.default.launch({
  executablePath: chromePath,
  headless: 'new',
  args: [
    '--no-sandbox', '--disable-gpu',
    '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
    '--autoplay-policy=no-user-gesture-required',
  ],
});

const page = await browser.newPage();
const errors = [];
page.on('pageerror', err => errors.push(String(err)));
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
await page.setViewport({ width: 960, height: 620, deviceScaleFactor: 2 });

const settings = {
  version: 1, configured: true, region: 'hk', monthlySalary: '28000',
  startMinutes: 540, endMinutes: 1080, workDaysPerMonth: '21.75',
  opacity: 1, theme: 'simple', language: 'en', alwaysOnTop: false,
  earningsView: 'today', face: 'time', background: 'black',
  gradientStart: 0xFFFFB25A, gradientEnd: 0xFFE23B2F,
  fortuneButton: true, stretchReminder: 0,
};
await page.evaluateOnNewDocument(saved => {
  localStorage.setItem('hitall-test-settings-v1', JSON.stringify(saved));
}, settings);

await page.goto('http://127.0.0.1:' + port + '/widget.html', { waitUntil: 'networkidle0' });
await page.evaluate(() => { document.documentElement.style.background = '#3a3328'; });

function fail(msg) { throw new Error(msg); }
async function state() { return page.evaluate(() => window.HitallStretchUI.state()); }

const hero = await page.$eval('#fHero', el => el.textContent.trim());
if (!hero) fail('countdown hero is empty');
if (!await page.$('#tbFortune')) fail('fortune button missing');
if (!await page.$('#tbStretch')) fail('stretch button missing');
if (!await page.$('.tl-close') || !await page.$('.tl-minimize') || !await page.$('.tl-zoom')) fail('traffic lights missing');

await page.click('#tbFortune');
await page.waitForSelector('#tubeWrap');
await page.click('#fBack');
await page.waitForSelector('#tbStretch');

await page.evaluate(() => {
  HitallStretchUI.tune({ holdScale: 0.22, introMs: 40, celebrateMs: 90, studioPreview: true, silent: true, clips: false });
  HitallStretchUI.open();
});
await page.waitForFunction(() => {
  const s = HitallStretchUI.state();
  return s && (s.phase === 'hold' || s.phase === 'intro');
});

await page.waitForFunction(() => {
  const v = document.getElementById('stretchVideo');
  return v && v.videoWidth > 0;
}, { timeout: 8000 });
const videoWidth = await page.evaluate(() => document.getElementById('stretchVideo').videoWidth);
const layout = await page.evaluate(() => {
  const stage = document.getElementById('stretchStage');
  const cam = document.querySelector('.cam-card');
  const vid = document.getElementById('stretchVideo');
  const bingo = document.getElementById('bingoWord');
  return {
    inside: !!(stage && cam && stage.contains(cam)),
    fit: getComputedStyle(vid).objectFit,
    pip: getComputedStyle(cam).position,
    bingo: bingo && bingo.textContent,
  };
});
if (!layout.inside) fail('camera is not overlaid on the coach panel');
if (layout.fit !== 'contain') fail('camera object-fit is ' + layout.fit);
if (layout.pip !== 'absolute') fail('camera position is ' + layout.pip);
if (layout.bingo !== 'BINGO!') fail('bingo word ' + layout.bingo);

await page.evaluate(() => {
  window.__hitallPoseFrame({ landmarks: HitallPose.SAMPLE_POSES.neutral });
});
await page.waitForFunction(() => HitallStretchUI.state().phase === 'hold');
await new Promise(r => setTimeout(r, 280));
let mid = await state();
if (mid.matched) fail('neutral pose should not match ' + mid.moveId);
if (mid.progress > 0.08) fail('progress advanced without a match: ' + mid.progress);
if (!/Tilt|Step|frame|歪|退后|退後/i.test(await page.$eval('#stretchFb', el => el.textContent))) {
  fail('expected a corrective cue, got ' + await page.$eval('#stretchFb', el => el.textContent));
}

await page.evaluate(() => {
  const pump = () => {
    const s = HitallStretchUI.state();
    if (!s || s.phase === 'done') return;
    const sample = HitallPose.SAMPLE_POSES[s.moveId];
    if (sample) window.__hitallPoseFrame({ landmarks: sample });
  };
  pump();
  window.__stretchPump = setInterval(pump, 40);
});
await page.waitForFunction(() => {
  const s = HitallStretchUI.state();
  return s && s.phase === 'hold' && s.moveId === 'neckTiltL' && s.matched && s.progress > 0.22 && s.progress < 0.92;
}, { timeout: 8000 });
await page.screenshot({ path: join(outDir, 'stretch-en.png') });

await page.evaluate(() => { S.language = 'zh'; });
await new Promise(r => setTimeout(r, 60));
const zhName = await page.$eval('#stretchName', el => el.textContent);
if (!/颈|臂|肩|胸|腕|转/.test(zhName)) fail('simplified title missing: ' + zhName);
await page.screenshot({ path: join(outDir, 'stretch-zh.png') });

await page.evaluate(() => { S.language = 'zh_Hant'; });
await new Promise(r => setTimeout(r, 60));
const twName = await page.$eval('#stretchName', el => el.textContent);
if (twName === zhName) fail('traditional title matches simplified: ' + twName);
if (!/頸|臂|肩|胸|腕|轉/.test(twName)) fail('traditional title missing: ' + twName);
await page.screenshot({ path: join(outDir, 'stretch-zh-hant.png') });
await page.evaluate(() => { S.language = 'en'; });

for (const id of ['sideBendL', 'tricepsL', 'handsBehindHead', 'quadL']) {
  await page.evaluate(moveId => HitallStretchUI.seek(moveId), id);
  await page.waitForFunction(moveId => {
    const s = HitallStretchUI.state();
    return s && s.moveId === moveId && (s.matched || s.timer);
  }, { timeout: 4000 }, id);
  await new Promise(r => setTimeout(r, 560));
  const file = id === 'sideBendL' ? 'stretch-sidebend.png' : id === 'tricepsL' ? 'stretch-triceps.png' : id === 'quadL' ? 'stretch-quad.png' : 'stretch-chest.png';
  await page.screenshot({ path: join(outDir, file) });
}

await page.evaluate(() => { clearInterval(window.__stretchPump); HitallStretchUI.coachOnly(); });
await new Promise(r => setTimeout(r, 80));
const coach = await state();
if (coach.mode !== 'coach') fail('timer mode did not engage: ' + coach.mode);
const camMsg = await page.$eval('#stretchCamMsg', el => el.textContent);
if (!/Camera is off|timer/i.test(camMsg)) fail('camera-off copy: ' + camMsg);
await page.screenshot({ path: join(outDir, 'stretch-timer.png') });

await page.evaluate(() => {
  HitallStretchUI.tune({ holdScale: 0.004, introMs: 15, celebrateMs: 20 });
  const pump = () => {
    const s = HitallStretchUI.state();
    if (!s || s.phase === 'done' || s.mode === 'coach') return;
    const sample = HitallPose.SAMPLE_POSES[s.moveId];
    if (sample) window.__hitallPoseFrame({ landmarks: sample });
  };
  // Leave timer mode by reopening so the rest of the routine is pose-matched.
  HitallStretchUI.close();
  HitallStretchUI.tune({ holdScale: 0.004, introMs: 15, celebrateMs: 20, studioPreview: true, silent: true, clips: false });
  HitallStretchUI.open();
  window.__stretchPump = setInterval(pump, 20);
});
await page.waitForFunction(() => HitallStretchUI.state() && HitallStretchUI.state().phase === 'done', { timeout: 10000 });
const doneTitle = await page.$eval('#stretchDoneTitle', el => el.textContent);
if (!/set/i.test(doneTitle)) fail('done title: ' + doneTitle);
const recorded = await page.evaluate(() => S.stretchLastDone > Date.now() - 60 * 1000);
if (!recorded) fail('finishing the routine did not record stretchLastDone');
await page.screenshot({ path: join(outDir, 'stretch-done.png') });
await page.evaluate(() => { clearInterval(window.__stretchPump); HitallStretchUI.close(); });
await page.waitForSelector('#fHero');
const heroAgain = await page.$eval('#fHero', el => el.textContent.trim());
if (!heroAgain) fail('countdown missing after stretch');

await page.click('#tbFace');
await page.waitForSelector('#mNum');
const money = await page.$eval('#mNum', el => el.textContent);
if (!money.includes('HK$') && !money.includes('0')) fail('earnings face: ' + money);
await page.click('#tbFace');

await page.click('#tbSettings');
await page.waitForSelector('[data-sr="60"]');
const offOn = await page.$eval('[data-sr="0"]', el => el.classList.contains('on'));
if (!offOn) fail('reminder should default to off');
await page.click('[data-sr="90"]');
const reminder = await page.evaluate(() => S.stretchReminder);
if (reminder !== 90) fail('reminder not saved: ' + reminder);
await page.screenshot({ path: join(outDir, 'settings-reminder.png') });
await page.click('#sBack');
await page.waitForSelector('#tbStretch');

await page.evaluate(() => {
  S.stretchReminder = 60;
  S.stretchLastDone = Date.now() - 61 * 60 * 1000;
  S.stretchSnoozeUntil = null;
  render();
});
await page.waitForSelector('#stretchNudge');
await page.screenshot({ path: join(outDir, 'widget-nudge.png') });
await page.click('#nudgeLater');
await page.waitForFunction(() => !document.getElementById('stretchNudge'));

await page.evaluate(() => {
  HitallStretchUI.tune({ holdScale: 1, introMs: 1500, celebrateMs: 400, studioPreview: true, silent: true, clips: true });
  HitallStretchUI.open();
});
await page.waitForFunction(() => {
  const idle = document.getElementById('coachIdle');
  const s = HitallStretchUI.state();
  const src = idle && (idle.currentSrc || idle.src);
  return s && s.phase === 'intro' && idle && /00-neutral\.mp4/.test(src) && idle.readyState >= 2 && !idle.paused;
}, { timeout: 8000 });
await page.waitForFunction(() => {
  const s = HitallStretchUI.state();
  const mv = document.getElementById('coachMove');
  const src = mv && (mv.currentSrc || mv.src);
  return s && s.phase === 'hold' && s.moveId === 'neckTiltL' && mv && mv.paused
    && mv.currentTime > 2.2 && mv.currentTime < 3.05 && /01-neck-tilt-left\.mp4/.test(src);
}, { timeout: 12000 });
await page.evaluate(() => HitallStretchUI.seek('armSwing'));
await page.waitForFunction(() => {
  const mv = document.getElementById('coachMove');
  const src = mv && (mv.currentSrc || mv.src);
  return mv && /12-arm-swing-release\.mp4/.test(src) && mv.loop && !mv.paused && mv.readyState >= 2;
}, { timeout: 8000 });
await page.evaluate(() => HitallStretchUI.close());

if (errors.length) fail('page errors:\n' + errors.join('\n'));

await writeFile(join(outDir, 'report.json'), JSON.stringify({ hero, zhName, twName, videoWidth, doneTitle }, null, 2));
console.log('ui ok', { hero, zhName, twName, videoWidth, doneTitle, shots: outDir });
await browser.close();
server.close();
