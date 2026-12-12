'use strict';

// Independent browser workflows for the five guided learning paths.
// Run: S58_BROWSER_PATH=/path/to/headless_shell node tests/learning-paths.smoke.cjs
// Requires Playwright. Answers below are hand-checked seed-0 expectations; this
// test never asks the implementation for its correct answer before responding.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const CORE = require('../core.js');
const PATHS = require('../discovery-paths.js');

const root = path.resolve(__dirname, '..');
const output = process.env.S58_PATH_SCREENSHOT_DIR || path.resolve(root, '..', 'learning-path-checks');
const examples = [
  { id: 's58-path-section', prediction: 'ring', reason: 'hole', transfer: 'bars', reflection: 'explain' },
  { id: 's58-path-zipper', prediction: 'missing', reason: null, transfer: 'missing', reflection: 'with-help' },
  { id: 's58-path-chain', prediction: 'missing', reason: 'link', transfer: 'missing', reflection: 'again' },
  { id: 's58-path-turn', prediction: '1', reason: 'around', transfer: '2', reflection: 'explain' },
  { id: 's58-path-view', prediction: '5', reason: 'overlap', transfer: '3', reflection: 'with-help' }
];
const phaseLabels = { predict: 'よそう', observe: 'くらべる', reason: 'りゆう', transfer: 'もうひとつ', reflect: 'ふりかえり', complete: 'まとめ' };
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.mp4': 'video/mp4', '.webm': 'video/webm' };
const served = [];
const server = http.createServer(async (req, res) => {
  let file, pathname;
  try {
    pathname = new URL(req.url, 'http://localhost').pathname;
    if (pathname === '/favicon.ico') { res.writeHead(204).end(); return; }
    file = path.resolve(root, '.' + decodeURIComponent(pathname === '/' ? '/index.html' : pathname));
  } catch { res.writeHead(400).end(); return; }
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  served.push(pathname);
  try {
    const stat = await fsp.stat(file);
    if (!stat.isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Content-Length': stat.size });
    fs.createReadStream(file).pipe(res);
  } catch { res.writeHead(404).end(); }
});

let browser, currentPage, origin, failure;
const groups = [], layoutChecks = [], errors = [];
const step = async (name, run) => { await run(); groups.push(name); console.log('PASS ' + name); };
const action = (page, value) => page.locator(`[data-action="${value}"]`).first();
const click = (page, value) => action(page, value).click();
const save = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), CORE.key);
const record = async (page, id) => (await save(page)).discoveryProgress.records.find(item => item.activityId === id);
const phase = async (page, name) => {
  await page.waitForFunction(label => document.querySelector('.path-steps [aria-current="step"]')?.textContent.includes(label), phaseLabels[name]);
  assert.equal(await page.locator('body').getAttribute('data-view'), 'learning-path');
};

function seedSave(records = true) {
  const data = CORE.fresh();
  data.grade = '4';
  data.done = ['stapler'];
  data.assembled = ['ballpoint'];
  data.last = 'stapler';
  if (records) data.discoveryProgress.records = examples.map(example => PATHS.create(example.id, 0));
  return data;
}

async function contextWithSave(data = seedSave(), options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', serviceWorkers: 'block', ...options });
  await context.addInitScript(({ key, data }) => {
    if (location.protocol === 'http:' && localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(data));
  }, { key: CORE.key, data });
  return context;
}

async function newPage(context, name, allowNetworkErrors = false) {
  const page = await context.newPage();
  currentPage = page;
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push({ name, type: 'script', message: error.message }));
  page.on('console', message => {
    if (message.type() === 'error' && !allowNetworkErrors) errors.push({ name, type: 'console', message: message.text() });
  });
  page.on('response', response => {
    if (response.status() >= 400 && !allowNetworkErrors) errors.push({ name, type: 'response', message: `${response.status()} ${response.url()}` });
  });
  return page;
}

async function layout(page, label, widths = [320, 390, 768, 1440]) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(() => scrollTo(0, 0));
    const bounds = await page.evaluate(() => ({ width: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
    assert.ok(bounds.content <= bounds.width + 1, `${label}/${width}: horizontal overflow ${JSON.stringify(bounds)}`);
    const buttons = page.locator('main button');
    for (let i = 0; i < await buttons.count(); i++) {
      const button = buttons.nth(i);
      if (!await button.isVisible()) continue;
      const box = await button.boundingBox();
      const info = await button.evaluate(node => ({ action: node.dataset.action, primary: node.classList.contains('path-primary') || node.classList.contains('path-choice') }));
      const minimum = info.primary ? 56 : 48;
      assert.ok(box.height >= minimum - 0.5, `${label}/${width}: ${info.action} is ${box.height}px tall; expected ${minimum}px`);
      assert.ok(box.x >= -1 && box.x + box.width <= width + 1, `${label}/${width}: ${info.action} is horizontally clipped ${JSON.stringify(box)}`);
    }
    layoutChecks.push(`${label}/${width}`);
  }
}

async function paperModes(page, example) {
  const before = await record(page, example.id);
  await click(page, 'path-paper:learner');
  assert.ok(await page.locator('.path-sheet').isVisible());
  assert.equal(await page.locator('.path-sheet-answer').count(), 0, 'learner paper must not include the answer panels');
  assert.ok(await page.locator('.path-sheet-writing').count() >= 3, 'learner paper needs room to draw and explain');
  await click(page, 'path-paper:guide');
  assert.equal(await page.locator('.path-sheet-answer').count(), 2, 'guide includes both worked observations');
  assert.match(await page.locator('.path-sheet-reason').textContent(), /声かけ/);
  for (const mode of ['learner', 'guide']) {
    await click(page, 'path-paper:' + mode);
    await page.emulateMedia({ media: 'print', reducedMotion: 'reduce' });
    assert.ok(await page.locator('.path-sheet').isVisible(), 'paper remains visible in print');
    assert.ok(await page.locator('.site-header').isHidden(), 'site navigation is not printed');
    assert.ok(await page.locator('.path-paper-toolbar').isHidden(), 'paper controls are not printed');
    if (example.id === 's58-path-section') await page.screenshot({ path: path.join(output, `paper-${mode}-screen.png`), fullPage: true });
    await page.emulateMedia({ media: 'screen', reducedMotion: 'reduce' });
  }
  await click(page, 'path-return');
  await phase(page, 'complete');
  assert.deepEqual(await record(page, example.id), before, 'paper viewing must not change the learning checkpoint');
}

(async () => {
  await fsp.mkdir(output, { recursive: true });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.S58_BROWSER_PATH || chromium.executablePath(), headless: true });
  const context = await contextWithSave();
  const page = await newPage(context, 'normal');
  await page.goto(origin, { waitUntil: 'networkidle' });

  await step('Hero opens the five activity paths with accessible large controls', async () => {
    await click(page, 'path-hub');
    await page.locator('.path-hub-grid').waitFor();
    const ids = await page.locator('.path-hub-grid [data-action^="path-open:"]').evaluateAll(nodes => nodes.map(node => node.dataset.action.slice('path-open:'.length)));
    assert.deepEqual(ids.sort(), examples.map(example => example.id).sort());
    assert.ok(await action(page, 'gallery:ballpoint').isVisible(), 'free observation remains available');
    await layout(page, 'hub');
    await page.screenshot({ path: path.join(output, 'hub-1440.png'), fullPage: true });
  });

  await step('All five activities complete through prediction, observation, reason, transfer and reflection', async () => {
    for (const example of examples) {
      await click(page, 'path-open:' + example.id);
      await phase(page, 'predict');
      assert.ok(await action(page, 'path-next').isDisabled());
      await layout(page, example.id + '/predict');
      if (example.id === 's58-path-section') {
        const wrong = await page.locator('.path-choices [data-action^="path-answer:"]').evaluateAll((nodes, correct) => nodes.map(node => node.dataset.action).find(value => value !== 'path-answer:' + correct), example.prediction);
        await click(page, wrong);
        const first = await record(page, example.id);
        assert.equal(first.prediction.first, wrong.split(':')[1]);
        await click(page, 'path-hint');
        await click(page, 'path-answer:' + example.prediction);
        const corrected = await record(page, example.id);
        assert.equal(corrected.prediction.first, first.prediction.first, 'initial wrong prediction stays recorded');
        assert.equal(corrected.prediction.answer, example.prediction);
        assert.equal(corrected.prediction.attempts, 2);
        assert.equal(corrected.hints.predict, true);
      } else await click(page, 'path-answer:' + example.prediction);
      await click(page, 'path-next');
      await phase(page, 'observe');
      assert.ok(await action(page, 'path-next').isDisabled(), 'observation is required before moving on');
      await click(page, 'path-observe:0');
      assert.ok(await action(page, 'path-next').isDisabled());
      await click(page, 'path-observe:1');
      assert.ok(await action(page, 'path-next').isEnabled());
      if (example.id === 's58-path-section') await layout(page, 'section/observe');
      await click(page, 'path-next');
      await phase(page, 'reason');
      if (example.reason === null) {
        await click(page, 'path-spoken');
        assert.match(await page.locator('main').textContent(), /録音|自動での正誤判定/);
        const spoken = await record(page, example.id);
        assert.equal(spoken.reason.answer, null);
        assert.equal(spoken.reason.spoken, true);
      } else {
        if (example.id === 's58-path-section') await click(page, 'path-hint');
        await click(page, 'path-answer:' + example.reason);
      }
      if (example.id === 's58-path-section') await layout(page, 'section/reason');
      await click(page, 'path-next');
      await phase(page, 'transfer');
      await click(page, 'path-answer:' + example.transfer);
      assert.match(await page.locator('.path-feedback').textContent(), /模型と あっている/);
      if (example.id === 's58-path-section') await layout(page, 'section/transfer');
      await click(page, 'path-next');
      await phase(page, 'reflect');
      await click(page, 'path-reflect:' + example.reflection);
      if (example.id === 's58-path-section') await layout(page, 'section/reflect');
      await click(page, 'path-next');
      await phase(page, 'complete');
      await layout(page, example.id + '/complete');
      const finished = await record(page, example.id);
      assert.equal(finished.phase, 'complete');
      assert.equal(finished.reflection, example.reflection);
      assert.deepEqual(finished.observation.seen, [0, 1]);
      await paperModes(page, example);
      await click(page, 'path-hub');
    }
    const stored = await save(page);
    assert.equal(stored.discoveryProgress.records.length, 5);
    assert.equal(new Set(stored.discoveryProgress.records.map(item => item.activityId)).size, 5);
    assert.deepEqual(stored.done, ['stapler']);
    assert.deepEqual(stored.assembled, ['ballpoint']);
    assert.equal(stored.grade, '4');
    assert.equal(stored.last, 'stapler');
    assert.ok(CORE.valid(stored));
  });

  await step('First answer, hints and spoken reflection remain distinct in the stored record and summary', async () => {
    const result = async id => page.evaluate(({ key, id }) => {
      const item = JSON.parse(localStorage.getItem(key)).discoveryProgress.records.find(record => record.activityId === id);
      return DISCOVERYPATHS.result(item);
    }, { key: CORE.key, id });
    const section = await result('s58-path-section');
    assert.equal(section.prediction.firstCorrect, false);
    assert.equal(section.prediction.correct, true);
    assert.equal(section.hintCount, 2);
    assert.equal(section.independent, false);
    const zipper = await result('s58-path-zipper');
    assert.equal(zipper.reason.assessment, 'self-reported-spoken');
    assert.equal(zipper.reason.correct, null);
    assert.equal(zipper.independent, null, 'a self-report cannot be automatically scored as independent correctness');
    const chain = await result('s58-path-chain');
    assert.equal(chain.independent, true, 'all first choices matched without hints in this activity');
    await click(page, 'path-open:s58-path-section');
    await page.locator('.path-record > summary').click();
    assert.match(await page.locator('.path-record').textContent(), /はじめの答えと模型がちがった/);
    await click(page, 'path-hub');
    await click(page, 'path-open:s58-path-zipper');
    await page.locator('.path-record > summary').click();
    assert.match(await page.locator('.path-record').textContent(), /はなして説明した/);
    await click(page, 'path-hub');
    await click(page, 'path-open:s58-path-section');
    page.once('dialog', dialog => dialog.accept());
    await click(page, 'path-restart');
    await phase(page, 'predict');
    await click(page, 'path-hint');
    const records = (await save(page)).discoveryProgress.records;
    assert.equal(records.length, 5, 'restarting replaces this activity instead of adding a sixth record');
    assert.equal(records.at(-1).activityId, 's58-path-section', 'last changed activity is the latest checkpoint');
    assert.equal(records.find(item => item.activityId === 's58-path-chain').phase, 'complete', 'other completed activities remain intact');
  });

  await step('Keyboard, reload, Back and Forward restore the actual activity checkpoint', async () => {
    await action(page, 'path-answer:ring').focus();
    await page.keyboard.press('Space');
    assert.equal(await action(page, 'path-answer:ring').getAttribute('aria-pressed'), 'true');
    await action(page, 'path-next').focus();
    await page.keyboard.press('Enter');
    await phase(page, 'observe');
    await action(page, 'path-observe:1').focus();
    await page.keyboard.press('Space');
    const checkpoint = await record(page, 's58-path-section');
    const link = origin + '/#/path-open/s58-path-section';
    assert.equal(page.url(), link);
    await page.reload({ waitUntil: 'networkidle' });
    await phase(page, 'observe');
    assert.equal(await action(page, 'path-observe:1').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await record(page, 's58-path-section'), checkpoint);
    await click(page, 'path-hub');
    await click(page, 'path-open:s58-path-zipper');
    await phase(page, 'complete');
    await page.goBack();
    await page.locator('.path-hub-grid').waitFor();
    await page.goBack();
    await phase(page, 'observe');
    assert.equal(page.url(), link);
    assert.deepEqual(await record(page, 's58-path-section'), checkpoint);
    await page.goForward();
    await page.locator('.path-hub-grid').waitFor();
    await page.goto(link, { waitUntil: 'networkidle' });
    await phase(page, 'observe');
    assert.deepEqual(await record(page, 's58-path-section'), checkpoint);
  });
  await context.close();

  await step('Fresh direct links work and invalid routes fail safely without altering prior learning', async () => {
    const directContext = await contextWithSave(seedSave(false));
    const directPage = await newPage(directContext, 'direct-link');
    await directPage.goto(origin + '/#/path-open/s58-path-chain', { waitUntil: 'networkidle' });
    await phase(directPage, 'predict');
    await click(directPage, 'path-answer:missing');
    await click(directPage, 'path-next');
    await phase(directPage, 'observe');
    const before = await save(directPage);
    for (const hash of ['#/path-open/no-such-activity', '#/path-open/__proto__', '#/path-open/%E0%A4%A', '#/unknown-mode']) {
      await directPage.goto(origin + '/' + hash, { waitUntil: 'networkidle' });
      await directPage.locator('#museum-hero-title').waitFor();
      assert.equal(await directPage.locator('body').getAttribute('data-view'), 'home');
      assert.deepEqual((await save(directPage)).discoveryProgress, before.discoveryProgress);
      assert.deepEqual((await save(directPage)).done, before.done);
    }
    await directContext.close();
  });

  await step('Image transfer failure preserves readable entries and functional learning controls', async () => {
    const failedContext = await contextWithSave(seedSave(false));
    await failedContext.route(/\.(?:webp|png|jpg|jpeg)(?:\?|$)/, route => route.abort('failed'));
    const failedPage = await newPage(failedContext, 'image-failure', true);
    await failedPage.goto(origin, { waitUntil: 'networkidle' });
    await click(failedPage, 'path-hub');
    assert.equal(await failedPage.locator('.path-hub-grid [data-action^="path-open:"]').count(), 5);
    assert.ok(await failedPage.locator('.path-exterior .photo-fallback').isVisible(), 'a failed exterior picture has a readable fallback');
    await click(failedPage, 'path-open:s58-path-zipper');
    await click(failedPage, 'path-answer:missing');
    await click(failedPage, 'path-next');
    await click(failedPage, 'path-observe:1');
    await phase(failedPage, 'observe');
    assert.ok(await failedPage.locator('.path-model svg').isVisible(), 'the canonical diagram does not depend on the failed bitmap');
    await layout(failedPage, 'image-failure/observe', [320, 390]);
    await failedPage.screenshot({ path: path.join(output, 'image-failure-390.png'), fullPage: true });
    await failedContext.close();
  });

  await step('The guided path and paper view survive reload fully offline after PWA caching', async () => {
    const offlineContext = await contextWithSave(seedSave(false), { serviceWorkers: 'allow' });
    const offlinePage = await newPage(offlineContext, 'offline');
    await offlinePage.goto(origin + '/#/path-hub', { waitUntil: 'networkidle' });
    await offlinePage.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const cached = await offlinePage.evaluate(async () => {
      const names = (await caches.keys()).filter(name => name.startsWith('manabitane-s58-'));
      return (await Promise.all(names.map(async name => (await (await caches.open(name)).keys()).map(request => new URL(request.url).pathname)))).flat();
    });
    for (const file of ['/discovery-paths.js', '/discovery-paths-ui.js', '/learning-paths.css', '/navigation.js', '/core.js', '/section-lab.js', '/assets/banner/museum-poster-credit-v281.webp']) assert.ok(cached.includes(file), `${file} is not cached`);
    assert.equal(cached.filter(url => /\.(mp4|webm)$/.test(url)).length, 0, 'large videos are optional and excluded from required cache');
    await click(offlinePage, 'path-open:s58-path-view');
    await offlineContext.setOffline(true);
    const response = await offlinePage.reload({ waitUntil: 'networkidle' });
    assert.ok(response.fromServiceWorker(), 'offline document comes from the app cache');
    await phase(offlinePage, 'predict');
    await offlinePage.locator('.path-choices [data-action^="path-answer:"]').first().click();
    await click(offlinePage, 'path-next');
    await click(offlinePage, 'path-observe:1');
    await click(offlinePage, 'path-next');
    await click(offlinePage, 'path-spoken');
    await click(offlinePage, 'path-next');
    await offlinePage.locator('.path-choices [data-action^="path-answer:"]').first().click();
    await click(offlinePage, 'path-next');
    await click(offlinePage, 'path-reflect:again');
    await click(offlinePage, 'path-next');
    await phase(offlinePage, 'complete');
    assert.equal((await record(offlinePage, 's58-path-view')).phase, 'complete');
    await click(offlinePage, 'path-paper:learner');
    assert.ok(await offlinePage.locator('.path-sheet svg').first().isVisible());
    await offlinePage.screenshot({ path: path.join(output, 'offline-paper.png'), fullPage: true });
    await click(offlinePage, 'path-return');
    await offlinePage.locator('#home').click();
    await offlinePage.waitForFunction(() => document.getElementById('museum-poster')?.naturalWidth > 0);
    assert.equal(await offlinePage.locator('#museum-video').getAttribute('src'), null);
    await offlineContext.setOffline(false);
    await offlineContext.close();
  });

  assert.deepEqual(errors, [], 'unexpected browser errors');
  assert.equal(served.filter(url => /\.(mp4|webm)$/.test(url)).length, 0, 'reduced-motion workflows must never request video');
  console.log(`Learning paths smoke passed: ${groups.length} workflows, ${layoutChecks.length} viewport/phase checks, 5 activity completions, both paper modes, history, image failure and offline cache.`);
})().catch(async error => {
  failure = error.stack || String(error);
  console.error(failure);
  if (currentPage && !currentPage.isClosed()) await currentPage.screenshot({ path: path.join(output, 'failure.png'), fullPage: true }).catch(() => {});
  process.exitCode = 1;
}).finally(async () => {
  await fsp.mkdir(output, { recursive: true }).catch(() => {});
  await fsp.writeFile(path.join(output, 'results.json'), JSON.stringify({ passed: !failure, groups, layoutChecks, errors, failure: failure || null }, null, 2)).catch(() => {});
  if (browser) await browser.close();
  if (server.listening) await new Promise(resolve => server.close(resolve));
});
