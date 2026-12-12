'use strict';

// Browser regression coverage for the museum entrance and its existing learning routes.
// Run: S58_BROWSER_PATH=/path/to/chromium node tests/site-design.smoke.cjs
// Requires Playwright. The HTTP server and browser are stopped even after a failure.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const CORE = require('../core.js');
const DATA = require('../data.js');

const root = path.resolve(__dirname, '..');
const screenshots = process.env.S58_SCREENSHOT_DIR || path.resolve(root, '..', 'design-checks');
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.webp': 'image/webp',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm'
};
const requests = [];
const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  requests.push(pathname);
  if (pathname === '/favicon.ico') { res.writeHead(204).end(); return; }
  let file;
  try { file = path.resolve(root, '.' + decodeURIComponent(pathname === '/' ? '/index.html' : pathname)); }
  catch { res.writeHead(400).end(); return; }
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  try {
    const stat = await fsp.stat(file);
    if (!stat.isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Content-Length': stat.size });
    fs.createReadStream(file).pipe(res);
  } catch { res.writeHead(404).end(); }
});

let browser, page;
const pageErrors = [], consoleErrors = [], failedResponses = [];
const completed = [];
const step = async (label, run) => { await run(); completed.push(label); console.log('PASS ' + label); };
const clickAction = action => page.locator(`[data-action="${action}"]`).first().click();
const noPageOverflow = async label => {
  const bounds = await page.evaluate(() => ({ width: document.documentElement.clientWidth, content: document.documentElement.scrollWidth }));
  assert.ok(bounds.content <= bounds.width + 1, `${label}: horizontal overflow ${JSON.stringify(bounds)}`);
};
const readSave = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), CORE.key);

(async () => {
  await fsp.mkdir(screenshots, { recursive: true });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.S58_BROWSER_PATH || chromium.executablePath(), headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', serviceWorkers: 'allow' });
  const seed = CORE.fresh();
  seed.done = ['stapler'];
  seed.assembled = ['ballpoint'];
  seed.last = 'stapler';
  await context.addInitScript(({ key, save }) => {
    if (location.protocol === 'http:' && localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(save));
  }, { key: CORE.key, save: seed });
  page = await context.newPage();
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400) failedResponses.push(`${response.status()} ${response.url()}`); });
  page.setDefaultTimeout(10000);
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.locator('#museum-hero-title').waitFor();

  await step('Responsive entrance at 1440, 768, 390 and 320 px', async () => {
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.evaluate(() => scrollTo(0, 0));
      await noPageOverflow(`home ${width}`);
      assert.equal(await page.locator('.site-nav button').count(), 5);
      for (const selector of ['#brand-home', '.site-nav button', '.hero-actions button']) {
        const buttons = page.locator(selector);
        for (let i = 0; i < await buttons.count(); i++) {
          const button = buttons.nth(i);
          assert.ok(await button.isVisible(), `${selector} ${i} hidden at ${width}`);
          const box = await button.boundingBox();
          assert.ok(box.height >= 48 && box.x >= -1 && box.x + box.width <= width + 1, `${selector} ${i} clipped or too short at ${width}`);
        }
      }
      const poster = await page.locator('#museum-poster').evaluate(img => ({ width: img.naturalWidth, height: img.naturalHeight, displayed: getComputedStyle(img).display }));
      assert.ok(poster.width > 0 && poster.height > 0 && poster.displayed !== 'none');
      assert.equal(await page.locator('#museum-video').getAttribute('src'), null);
      await page.screenshot({ path: path.join(screenshots, `smoke-home-${width}.png`) });
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
  });

  await step('Catalog expands 8 → 30 → 8 and filters retain the banner DOM', async () => {
    assert.equal(await page.locator('#exhibit-results > .card').count(), 8);
    const video = await page.locator('#museum-video').elementHandle();
    await clickAction('catalog-expand');
    assert.equal(await page.locator('#exhibit-results > .card').count(), DATA.objects.length);
    const imageSources = await page.evaluate(async () => {
      const sources = [...new Set([...document.images].map(img => img.src))];
      return Promise.all(sources.map(src => new Promise(resolve => {
        const img = new Image();
        img.onload = () => resolve({ src, width: img.naturalWidth, height: img.naturalHeight });
        img.onerror = () => resolve({ src, width: 0, height: 0 });
        img.src = src;
      })));
    });
    assert.equal(imageSources.filter(img => img.width <= 0 || img.height <= 0).length, 0, JSON.stringify(imageSources));
    assert.ok(imageSources.length >= 31, 'All 30 exterior images and poster should be decoded');
    await clickAction('catalog-collapse');
    assert.equal(await page.locator('#exhibit-results > .card').count(), 8);
    await clickAction('filter:school');
    assert.equal(await page.locator('#exhibit-results > .card').count(), DATA.objects.filter(o => o.shelf === 'school').length);
    assert.ok(await video.evaluate(node => node === document.getElementById('museum-video') && node.isConnected));
    await clickAction('filter:all');
    assert.equal(await page.locator('#exhibit-results > .card').count(), 8);
    await video.dispose();
  });

  await step('Grade selection retains the open panel, focus and saved progress', async () => {
    await page.locator('#museum-learning > summary').click();
    await clickAction('grade:4');
    assert.ok(await page.locator('#museum-learning').evaluate(details => details.open));
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.action), 'grade:4');
    const save = await readSave();
    assert.equal(save.grade, '4');
    assert.deepEqual(save.done, seed.done);
    assert.deepEqual(save.assembled, seed.assembled);
  });

  await step('Theme → exhibit → theme return', async () => {
    await page.locator('#courses').click();
    await clickAction('theme-open:daily');
    const heading = await page.locator('main h1').textContent();
    await page.locator('.theme-stop[data-action^="theme-go:"]').first().click();
    assert.equal(await page.locator('body').getAttribute('data-view'), 'exhibit');
    assert.ok(await page.locator('.theme-return').isVisible());
    await page.locator('.theme-return [data-action="theme-back"]').click();
    assert.equal(await page.locator('body').getAttribute('data-view'), 'theme-course');
    assert.equal(await page.locator('main h1').textContent(), heading);
  });

  await step('Finder → exhibit → result return preserves query, filter and focus', async () => {
    await page.locator('#search-nav').click();
    await page.locator('#quick-search').fill('ボールペン');
    await clickAction('quick-kind:exhibit');
    const result = page.locator('#quick-results .quick-result').first();
    const action = await result.getAttribute('data-action');
    await result.click();
    assert.equal(await page.locator('body').getAttribute('data-view'), 'exhibit');
    await clickAction('quick-back');
    assert.equal(await page.locator('#quick-search').inputValue(), 'ボールペン');
    assert.equal(await page.locator('[data-action="quick-kind:exhibit"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.action), action);
  });

  await step('Gallery zoom retains the selected motion stage and canvas', async () => {
    await page.locator('#home').click();
    await page.locator('.museum-recommend [data-action^="play-open:"]').click();
    const firstStage = await page.locator('#gallery-play-count').textContent();
    await clickAction('gallery-play-next');
    const nextStage = await page.locator('#gallery-play-count').textContent();
    assert.notEqual(nextStage, firstStage);
    const canvas = await page.locator('#gallery-model').elementHandle();
    await clickAction('visual-jump');
    await clickAction('visual-zoom:2');
    assert.equal(await page.locator('#gallery-play-count').textContent(), nextStage);
    assert.ok(await canvas.evaluate(node => node === document.getElementById('gallery-model') && node.isConnected));
    assert.equal(await page.locator('[data-action="visual-zoom:2"]').getAttribute('aria-pressed'), 'true');
    await noPageOverflow('gallery with zoom');
    await canvas.dispose();
  });

  await step('High contrast and reduced motion settings apply across navigation', async () => {
    await page.locator('#settings').click();
    await clickAction('toggle:contrast');
    await clickAction('toggle:reduced');
    assert.ok(await page.locator('body').evaluate(body => body.classList.contains('high') && body.classList.contains('reduced')));
    await page.locator('#home').click();
    assert.ok(await page.locator('body').evaluate(body => body.classList.contains('high') && body.classList.contains('reduced')));
    assert.equal(await page.locator('#museum-video').getAttribute('src'), null);
    assert.ok(await page.locator('#banner-toggle').isDisabled());
    assert.equal(await page.locator('#count').textContent(), '1/30');
    await noPageOverflow('high contrast home');
    await page.screenshot({ path: path.join(screenshots, 'smoke-home-high-contrast.png') });
  });

  await step('Printed worksheet excludes the site header and screen controls', async () => {
    await page.locator('#museum-lab-more > summary').click();
    await page.locator('#museum-lab-more [data-action="workbook:ballpoint"]').click();
    assert.equal(await page.locator('.wb-sheet').getAttribute('data-workbook-id'), 'ballpoint');
    await page.emulateMedia({ media: 'print', reducedMotion: 'reduce' });
    assert.ok(await page.locator('.site-header').isHidden());
    assert.ok(await page.locator('.wb-controls').isHidden());
    assert.ok(await page.locator('.wb-sheet').isVisible());
    await page.screenshot({ path: path.join(screenshots, 'smoke-workbook-print.png'), fullPage: true });
    await page.emulateMedia({ media: 'screen', reducedMotion: 'reduce' });
  });

  await step('PWA caches the new design assets without requesting video; records remain valid', async () => {
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const cached = await page.evaluate(async () => {
      const names = (await caches.keys()).filter(name => name.startsWith('manabitane-s58-'));
      return (await Promise.all(names.map(async name => (await (await caches.open(name)).keys()).map(request => new URL(request.url).pathname)))).flat();
    });
    for (const file of ['/design-system.css', '/banner.js', '/learning-paths.css', '/discovery-paths.js', '/discovery-paths-ui.js', '/exhibit-session.js', '/navigation.js', '/assets/banner/museum-poster-credit-v281.webp']) assert.ok(cached.includes(file), `${file} missing from offline cache`);
    assert.equal(cached.filter(url => /\.(mp4|webm)(?:\?|$)/.test(url)).length, 0);
    assert.equal(requests.filter(url => /\.(mp4|webm)(?:\?|$)/.test(url)).length, 0);
    const save = await readSave();
    assert.ok(CORE.valid(save));
    assert.deepEqual(save.done, seed.done);
    assert.deepEqual(save.assembled, seed.assembled);
    assert.equal(await page.evaluate(() => CORE.key), 'manabitane.s58.progress.v1');
    assert.deepEqual(pageErrors, [], 'Uncaught browser errors');
    assert.deepEqual(consoleErrors, [], 'Browser console errors');
    assert.deepEqual(failedResponses, [], 'Failed resource responses');
  });
  console.log(`Site design smoke passed: ${completed.length} workflows; 4 viewport widths; no browser errors.`);
})().catch(async error => {
  console.error(error.stack || error);
  if (page && !page.isClosed()) await page.screenshot({ path: path.join(screenshots, 'smoke-failure.png') }).catch(() => {});
  process.exitCode = 1;
}).finally(async () => {
  if (browser) await browser.close();
  if (server.listening) await new Promise(resolve => server.close(resolve));
});
