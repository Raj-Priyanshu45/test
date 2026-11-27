import { chromium, firefox, webkit } from 'playwright';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { wheels } from '../src/scene/gearing.ts';
import { code, inscription } from '../src/content.ts';
const require = createRequire(import.meta.url);
const out = '.qa';
await mkdir(out, { recursive: true });
const assetdir = resolve('.qa/preview');
const mime = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};
function serve(directory) {
  return createServer(async (req, res) => {
    try {
      const p = new URL(req.url, 'http://localhost').pathname;
      const f = join(directory, p === '/' ? 'index.html' : p);
      if (!f.startsWith(directory + '/')) throw Error();
      const data = await readFile(f);
      const compressed = /\.(html|js|css)$/.test(f);
      res.writeHead(200, {
        'Content-Type': mime[extname(f)] || 'text/plain',
        ...(compressed ? { 'Content-Encoding': 'gzip' } : {}),
      });
      res.end(compressed ? gzipSync(data) : data);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
}
const server = serve(assetdir);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}`;
const results = [],
  issues = [],
  notRun = [],
  metrics = {};
let browser;
async function test(name, fn) {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log('PASS', name);
  } catch (e) {
    results.push({ name, passed: false, error: String(e).slice(0, 850) });
    console.log('FAIL', name, String(e).slice(0, 850));
  }
}
async function pageFor(options = {}, init, expectedError = '', query = '') {
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  c.setDefaultTimeout(15000);
  const p = await c.newPage();
  p.on('pageerror', (e) => {
    if (!expectedError || !String(e).includes(expectedError)) issues.push(String(e));
  });
  p.on('console', (m) => {
    if (
      m.type() === 'error' &&
      !/ERR_BLOCKED_BY_CLIENT|ERR_FAILED|Failed to load resource/.test(m.text()) &&
      (!expectedError || !m.text().includes(expectedError))
    )
      issues.push(m.text());
  });
  if (init) await p.addInitScript(init);
  await p.goto(url + query, { waitUntil: 'load' });
  return p;
}
try {
  browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  metrics.browser = browser.version();
  await test('Gear pitch, tooth phase and opposite tangential velocities at every mesh', async () => {
    for (let i = 1; i < wheels.length; i++) {
      const a = wheels[i - 1],
        b = wheels[i],
        angle = Math.atan2(b.y - a.y, b.x - a.x);
      assert.ok(Math.abs(Math.hypot(b.x - a.x, b.y - a.y) - a.r - b.r) < 1e-9);
      assert.ok(Math.abs(a.r * a.ratio + b.r * b.ratio) < 1e-9);
      const phase = a.teeth * (angle - a.phase) + b.teeth * (angle + Math.PI - b.phase);
      assert.ok(Math.abs(Math.cos(phase) + 1) < 1e-8);
    }
  });
  assert.ok(wheels.every((w) => Math.hypot(w.x, w.y) + w.r < 1.34));
  const page = await pageFor();
  await test('Live hero WebGL and initial desktop portrait', async () => {
    await page.waitForSelector('html[data-scene=hero]', { timeout: 35000 });
    await page.waitForTimeout(550);
    await page.screenshot({ path: `${out}/hero-desktop.png` });
    assert.equal(await page.locator('.scene-shell canvas').count(), 1);
    metrics.hero = await page
      .locator('.scene-shell')
      .evaluate((element) => ({ ...element.dataset }));
    assert.ok(+metrics.hero.triangles > 1000 && +metrics.hero.triangles <= 100000);
    assert.ok(+metrics.hero.calls > 1 && +metrics.hero.calls <= 100);
  });
  await test('Pinned movement chapters, camera, reverse scroll and narrow landscape resize', async () => {
    await page
      .locator('.chapter-nav button')
      .nth(2)
      .evaluate((b) => b.click());
    await page.waitForSelector('html[data-scene=movement]');
    await page.waitForTimeout(650);
    assert.equal(await page.locator('.chapter.current .micro').textContent(), 'Tourbillon');
    await page.screenshot({ path: `${out}/movement.png` });
    await page
      .locator('.chapter-nav button')
      .first()
      .evaluate((b) => b.click());
    await page.waitForTimeout(250);
    assert.equal(await page.locator('.chapter.current .micro').textContent(), 'Escapement');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(300);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
    await page.setViewportSize({ width: 1440, height: 900 });
  });
  await test('Five craft panels including the last panel', async () => {
    const next = page.getByRole('button', { name: 'Next craft plate' });
    for (let i = 0; i < 4; i++) {
      await next.evaluate((b) => b.click());
      await page.waitForTimeout(120);
    }
    assert.equal(await next.isDisabled(), true);
    const x = await page.locator('.craft-panel').last().boundingBox();
    assert.ok(
      x.x >= -2 && x.x < 200,
      JSON.stringify(
        await page.locator('.craft-view').evaluate((view) => ({
          scrollY,
          scrollLeft: view.scrollLeft,
          panels: [...view.children].map((panel) => [
            panel.getBoundingClientRect().x,
            panel.offsetWidth,
            panel.style.transform,
          ]),
          viewport: innerWidth,
        })),
      ),
    );
  });
  await test('Live configurator and graphics context loss / restoration', async () => {
    await page.locator('#configure').evaluate((e) => e.scrollIntoView());
    await page.waitForSelector('html[data-scene=config]');
    await page.getByRole('radio', { name: '18K rose gold' }).check();
    await page.getByRole('radio', { name: 'Midnight blue' }).check();
    await page.getByRole('radio', { name: 'Chestnut calfskin' }).check();
    await page.waitForFunction(
      () => document.querySelector('.config-price [aria-hidden]').textContent === '$50,000',
    );
    assert.match(
      await page.locator('.form-summary').innerText(),
      /rose gold.*Midnight blue.*Chestnut/,
    );
    await page.screenshot({ path: `${out}/config.png`, timeout: 45000 });
    await page.evaluate(() => {
      const gl = document.querySelector('.scene-shell canvas').getContext('webgl2');
      window.loss = gl.getExtension('WEBGL_lose_context');
      window.loss.loseContext();
    });
    await page.waitForSelector('html:not([data-scene])');
    assert.equal(
      await page.locator('.config-art canvas').evaluate((plate) => getComputedStyle(plate).opacity),
      '1',
    );
    await page.waitForTimeout(450);
    await page.evaluate(() => window.loss.restoreContext());
    await page.waitForSelector('html[data-scene=config]', { timeout: 25000 });
    assert.equal(await page.locator('.scene-shell canvas').count(), 1);
    assert.match(await page.locator('.form-summary').innerText(), /HV–01.RG.MB.CT/);
  });
  await test('Session motion switch tears down pins, restores artwork and survives reload', async () => {
    await page
      .locator('.edition-controls button')
      .first()
      .evaluate((button) => button.click());
    await page.waitForSelector('html:not(.motion-active):not([data-scene])');
    assert.equal(await page.locator('.pin-spacer,.cursor,.scene-shell').count(), 0);
    assert.equal(await page.locator('.chapter:visible').count(), 4);
    await page.reload();
    await page.waitForFunction(() =>
      document.querySelector('.edition-controls button').textContent.includes('off'),
    );
    assert.equal(await page.locator('.scene-shell').count(), 0);
  });
  await test('Save-data mode avoids the 3D chunk', async () => {
    const p = await pageFor({}, () =>
      Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
    );
    await p.waitForTimeout(850);
    assert.equal(await p.locator('.scene-shell').count(), 0);
    assert.equal(
      await p.evaluate(() =>
        performance.getEntriesByType('resource').some((r) => r.name.includes('WatchScene-')),
      ),
      false,
    );
    await p.context().close();
  });
  await test('Slow connection keeps the poster; sound, header, cursor and marquee controls still work', async () => {
    const edition = await pageFor({}, () =>
      Object.defineProperty(navigator, 'connection', { value: { effectiveType: '3g' } }),
    );
    try {
      await edition.waitForSelector('html.motion-active');
      const sound = edition.locator('.hero-foot button').last();
      assert.equal(await sound.getAttribute('aria-pressed'), 'false');
      await sound.click();
      await edition.waitForFunction(
        () => document.querySelector('.hero-foot button:last-child[aria-pressed=true]') !== null,
      );
      await sound.click();
      assert.equal(await sound.getAttribute('aria-pressed'), 'false');
      await edition
        .locator('.macro')
        .first()
        .dispatchEvent('pointermove', { clientX: 200, clientY: 200 });
      assert.equal(await edition.locator('.cursor').innerText(), 'VIEW');
      await edition
        .locator('.comparison input')
        .dispatchEvent('pointermove', { clientX: 200, clientY: 200 });
      assert.equal(await edition.locator('.cursor').innerText(), 'DRAG');
      await edition
        .locator('.voice-window')
        .evaluate((strip) => strip.scrollIntoView({ block: 'center' }));
      await edition.mouse.move(1, 1);
      await edition.evaluate(() => scrollBy(0, 60));
      await edition.waitForFunction(
        () =>
          new DOMMatrix(getComputedStyle(document.querySelector('.site-head')).transform).m42 < -45,
      );
      const displacement = () =>
        edition.locator('.voice-track').evaluate(async (track) => {
          const length = track.scrollWidth / 2;
          const position = () => new DOMMatrix(getComputedStyle(track).transform).m41;
          const start = position();
          await new Promise((resolve) => setTimeout(resolve, 240));
          return ((position() - start + 1.5 * length) % length) - length / 2;
        });
      const down = await displacement();
      assert.ok(down < -0.1);
      await edition.locator('.voice-window').hover();
      const hover = await displacement();
      assert.ok(hover < 0 && Math.abs(hover) < Math.abs(down));
      await edition.evaluate(() => scrollBy(0, -60));
      await edition.waitForFunction(
        () =>
          new DOMMatrix(getComputedStyle(document.querySelector('.site-head')).transform).m42 > -1,
      );
      assert.ok((await displacement()) > 0);
      await edition.getByRole('button', { name: 'Pause notes' }).click();
      assert.equal(await displacement(), 0);
      assert.equal(await edition.locator('.scene-shell').count(), 0);
      assert.equal(
        await edition.evaluate(() =>
          performance
            .getEntriesByType('resource')
            .some((item) => item.name.includes('WatchScene-')),
        ),
        false,
      );
    } finally {
      await edition.context().close();
    }
  });
  await page.context().close();
  const calm = await pageFor({ reducedMotion: 'reduce' });
  await test('Reduced motion reads every chapter and all 36 configurations', async () => {
    assert.equal(await calm.locator('.chapter:visible').count(), 4);
    assert.equal(await calm.locator('.scene-shell').count(), 0);
    await calm.locator('.piece-fields select').selectOption('42');
    await calm.getByLabel('Caseback initials').fill('!a-b.çC');
    for (let c = 0; c < 3; c++) {
      for (let d = 0; d < 4; d++) {
        for (let s = 0; s < 3; s++) {
          for (const [i, val] of [c, d, s].entries())
            await calm.locator(`input[name="finish-${i}"]`).nth(val).check();
          const names = await calm
            .locator('.swatches input:checked')
            .evaluateAll((a) => a.map((x) => x.getAttribute('aria-label')).join(' / '));
          assert.equal(await calm.locator('.form-summary strong').textContent(), names);
          const selection = [c, d, s];
          assert.equal(
            await calm.locator('[name=reference]').inputValue(),
            inscription(selection, '42', 'ABC'),
          );
          assert.equal(await calm.locator('[name=piece]').inputValue(), '42');
          assert.equal(await calm.locator('[name=initials]').inputValue(), 'ABC');
          const restored = new URL(calm.url());
          assert.equal(restored.searchParams.get('ref'), code(selection));
          assert.equal(restored.searchParams.get('n'), '42');
          assert.ok(!restored.href.includes('ABC'));
        }
      }
    }
  });
  await test('Keyboard comparison and request validation, reservation, viewing, download', async () => {
    const slider = calm.getByRole('slider', { name: 'Dial side versus exposed movement' });
    await slider.focus();
    await slider.press('ArrowRight');
    assert.equal(await slider.inputValue(), '51');
    await slider.scrollIntoViewIfNeeded();
    const bounds = await slider.boundingBox();
    await calm.mouse.move(bounds.x + bounds.width * 0.51, bounds.y + bounds.height / 2);
    await calm.mouse.down();
    await calm.mouse.move(bounds.x + bounds.width * 0.82, bounds.y + bounds.height / 2, {
      steps: 6,
    });
    await calm.mouse.up();
    assert.ok(Number(await slider.inputValue()) >= 78);
    await calm.getByRole('button', { name: 'Request reservation' }).click();
    assert.ok(await calm.getByRole('alert').isVisible());
    assert.equal(await calm.locator('#email').evaluate((e) => e === document.activeElement), true);
    await calm.locator('#email').fill('collector@example.test');
    await calm.getByRole('button', { name: 'Request reservation' }).click();
    assert.ok(await calm.getByText('Your request is ready.').isVisible());
    assert.ok(
      (await calm.getByText('Download request').getAttribute('href')).includes(
        'collector%40example.test',
      ),
    );
    await calm.getByText('Return to form').click();
    await calm.getByText('Book a private viewing').click();
    assert.equal(await calm.locator('#intent').inputValue(), 'Private viewing');
    await calm.locator('#viewing').selectOption('Weekday afternoon');
    await calm.getByRole('button', { name: 'Request a private viewing' }).click();
    assert.ok(
      (await calm.getByText('Download request').getAttribute('href')).includes(
        'Weekday%20afternoon',
      ),
    );
  });
  await test('WCAG A/AA automated scan on the reduced-motion edition', async () => {
    await calm.getByText('Return to form').click();
    await calm.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    const scan = await calm.evaluate(() =>
      axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      }),
    );
    await writeFile(
      `${out}/accessibility.json`,
      JSON.stringify(
        scan.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
        })),
        null,
        2,
      ),
    );
    assert.deepEqual(
      scan.violations.map((v) => v.id),
      [],
    );
  });
  await calm.context().close();
  const mobile = await pageFor(
    { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    () => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
  );
  await test('Phone navigation, Escape, native craft controls and 320px reflow', async () => {
    await mobile.screenshot({ path: `${out}/hero-phone.png` });
    const toggle = mobile.locator('.mobile-menu summary');
    assert.equal(await toggle.getAttribute('aria-label'), 'Open navigation');
    await toggle.click();
    await mobile.keyboard.press('Escape');
    assert.equal(await mobile.locator('.mobile-menu').evaluate((menu) => menu.open), false);
    assert.ok(await toggle.evaluate((button) => button === document.activeElement));
    await mobile.getByRole('button', { name: 'Next craft plate' }).click();
    await mobile.waitForTimeout(250);
    assert.ok(await mobile.locator('.craft-view').evaluate((e) => e.scrollLeft > 50));
    await mobile.setViewportSize({ width: 320, height: 690 });
    assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await mobile.context().close();
  });
  await test('Disabled JavaScript, blocked entry and no-WebGL fallbacks', async () => {
    const off = await pageFor({ javaScriptEnabled: false });
    assert.ok(
      (await off.getByRole('heading', { name: 'Calibre 01 Tourbillon' }).count()) ||
        (await off.locator('h1').isVisible()),
    );
    assert.equal(await off.locator('.chapter:visible').count(), 4);
    await off.getByRole('link', { name: 'Open the enquiry sheet' }).click();
    assert.equal(await off.locator('#sheet-reference option').count(), 36);
    assert.match(await off.locator('.notice').innerText(), /Nothing is sent/);
    await off.locator('#sheet-intent').selectOption('Private viewing');
    await off.context().close();
    const p = await pageFor({}, () => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.includes('webgl') ? null : original.call(this, type, ...args);
      };
    });
    await p.waitForTimeout(1200);
    assert.equal(await p.locator('.scene-shell').count(), 0);
    assert.ok(await p.locator('.hero-plate').isVisible());
    await p.context().close();
    const c = await browser.newContext();
    await c.route('**/assets/index-*.js', (r) => r.abort());
    const b = await c.newPage();
    await b.goto(url);
    assert.equal(await b.locator('.chapter:visible').count(), 4);
    await c.close();
  });
  await test('Cold fast-4G static hero LCP and layout shifts', async () => {
    metrics.coldLoads = [];
    for (let sample = 0; sample < 3; sample++) {
      const c = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      });
      const p = await c.newPage();
      const cdp = await c.newCDPSession(p);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 85,
        downloadThroughput: 4_000_000 / 8,
        uploadThroughput: 1_500_000 / 8,
      });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await p.addInitScript(() => {
        window.vitals = { lcp: 0, cls: 0, shifts: [] };
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) {
            window.vitals.lcp = e.startTime;
            window.vitals.element = e.element?.tagName;
          }
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((l) => {
          for (const e of l.getEntries())
            if (!e.hadRecentInput) {
              window.vitals.cls += e.value;
              window.vitals.shifts.push({
                time: e.startTime,
                value: e.value,
                sources: e.sources?.map((source) => {
                  const element =
                    source.node instanceof Element ? source.node : source.node?.parentElement;
                  return [
                    element?.tagName,
                    element?.className,
                    source.previousRect.x,
                    source.currentRect.x,
                    source.previousRect.y,
                    source.currentRect.y,
                  ];
                }),
              });
            }
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await p.goto(url);
      await p.waitForTimeout(2800);
      metrics.fast4g = await p.evaluate(() => window.vitals);
      metrics.coldLoads.push(metrics.fast4g);
      await c.close();
      assert.ok(
        metrics.fast4g.lcp > 0 && metrics.fast4g.lcp < 2500,
        JSON.stringify(metrics.fast4g),
      );
      assert.ok(metrics.fast4g.cls < 0.001, JSON.stringify(metrics.fast4g));
    }
  });
  await test('Initial JS gzip budget', async () => {
    const files = await readdir(join(assetdir, 'assets'));
    let bytes = 0;
    for (const file of files.filter((file) => file.endsWith('.js'))) {
      const size = gzipSync(await readFile(join(assetdir, 'assets', file))).length;
      if (file.startsWith('WatchScene')) metrics.lazy3dGzipBytes = size;
      else bytes += size;
    }
    metrics.pre3dGzipBytes = bytes;
    assert.ok(bytes < 250000);
    assert.ok(metrics.lazy3dGzipBytes < 3000000);
  });
  await test('Runtime component error preserves the printable, script-free reservation path', async () => {
    const edition = await pageFor(
      { reducedMotion: 'reduce' },
      () => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          if (type === '2d' && this.closest('.config-art'))
            throw Error('qa-induced canvas failure');
          return original.call(this, type, ...args);
        };
      },
      'qa-induced canvas failure',
    );
    try {
      await edition.getByRole('radio', { name: '18K rose gold' }).click();
      await edition.waitForSelector('html.static-edition');
      assert.equal(await edition.locator('.chapter:visible').count(), 4);
      await edition.getByRole('link', { name: 'Open the enquiry sheet' }).click();
      assert.equal(await edition.locator('#sheet-reference option').count(), 36);
    } finally {
      await edition.context().close();
    }
  });
  await test('Hosted form: failed POST keeps data; successful retry sends the chosen viewing and finish', async () => {
    const hosted = serve(resolve('.qa/netlify'));
    await new Promise((ready) => hosted.listen(0, '127.0.0.1', ready));
    const address = `http://127.0.0.1:${hosted.address().port}`;
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    try {
      const edition = await context.newPage();
      let attempts = 0,
        fields;
      await edition.route(address + '/', async (route) => {
        if (route.request().method() !== 'POST') return route.continue();
        fields = new URLSearchParams(route.request().postData());
        await route.fulfill({ status: ++attempts === 1 ? 503 : 204, body: '' });
      });
      await edition.goto(address + '/enquiry.html');
      assert.equal(
        await edition.locator('form[data-netlify=true] #sheet-reference option').count(),
        36,
      );
      await edition.goto(address);
      await edition.getByRole('radio', { name: 'Black DLC titanium' }).check();
      await edition.locator('.piece-fields select').selectOption('42');
      await edition.getByLabel('Caseback initials').fill('!j9v');
      await edition.getByRole('link', { name: 'Book a private viewing' }).click();
      await edition.locator('#email').fill('collector@example.test');
      await edition.locator('#viewing').selectOption('Weekday afternoon');
      const send = edition.getByRole('button', { name: 'Request a private viewing' });
      await send.click();
      await edition.getByRole('alert').waitFor();
      assert.equal(await edition.locator('#email').inputValue(), 'collector@example.test');
      await send.click();
      await edition.getByRole('heading', { name: 'Request received.' }).waitFor();
      assert.equal(fields.get('reference'), 'HV–01.DL.PT.ON · Nº 42/88 · JV');
      assert.equal(fields.get('piece'), '42');
      assert.equal(fields.get('initials'), 'JV');
      assert.equal(fields.get('price'), '$39,800');
      assert.equal(fields.get('currency'), 'USD');
      assert.equal(fields.get('viewing'), 'Weekday afternoon');
      assert.equal(fields.get('form-name'), 'atelier-request');
    } finally {
      await context.close();
      hosted.close();
    }
  });
  await test('System motion switches release ten WebGL contexts and resume once per mount', async () => {
    const edition = await pageFor({ viewport: { width: 960, height: 720 } });
    try {
      for (let cycle = 0; cycle < 10; cycle++) {
        await edition.waitForSelector('html[data-scene=hero]', { timeout: 30000 });
        assert.equal(await edition.locator('.scene-shell canvas').count(), 1);
        await edition.evaluate(() => {
          window.lastContext = document.querySelector('.scene-shell canvas').getContext('webgl2');
        });
        if (!cycle) {
          await edition.evaluate(() => {
            window.qaDraws = 0;
            const draw = window.lastContext.drawElements;
            window.lastContext.drawElements = function (...args) {
              window.qaDraws++;
              return draw.apply(this, args);
            };
            Object.defineProperty(document, 'hidden', { configurable: true, value: true });
            document.dispatchEvent(new Event('visibilitychange'));
          });
          await edition.waitForTimeout(300);
          assert.equal(await edition.evaluate(() => window.qaDraws), 0);
          await edition.evaluate(() => {
            delete document.hidden;
            document.dispatchEvent(new Event('visibilitychange'));
          });
          await edition.waitForFunction(() => window.qaDraws > 0);
        }
        await edition.emulateMedia({ reducedMotion: 'reduce' });
        await edition.waitForFunction(
          () =>
            !document.querySelector('.scene-shell,.pin-spacer,.cursor') &&
            window.lastContext.isContextLost(),
        );
        if (cycle < 9) await edition.emulateMedia({ reducedMotion: 'no-preference' });
      }
      metrics.lostContextsAfterUnmount = 10;
    } finally {
      await edition.context().close();
    }
  });
  await test('High and medium depth/finishing paths on SwiftShader with emulated capability hints', async () => {
    for (const [width, expected] of [
      [1100, 'high'],
      [760, 'medium'],
    ]) {
      const edition = await pageFor(
        { viewport: { width, height: 760 } },
        () => {
          Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8 });
          Object.defineProperty(navigator, 'deviceMemory', { value: 8 });
          const original = WebGL2RenderingContext.prototype.getParameter;
          WebGL2RenderingContext.prototype.getParameter = function (parameter) {
            return parameter === 0x9246 ? 'QA hardware profile' : original.call(this, parameter);
          };
        },
        '',
        '?perf=1',
      );
      try {
        await edition.waitForSelector(
          `html[data-scene=hero] .scene-shell[data-quality=${expected}]`,
          { timeout: 30000 },
        );
        await edition
          .locator('.chapter-nav button')
          .first()
          .evaluate((button) => button.click());
        await edition.waitForSelector('html[data-scene=movement]');
        await edition.waitForTimeout(400);
        const receipt = edition.waitForEvent('download');
        await edition.getByRole('button', { name: 'Export performance JSON' }).click();
        const stats = JSON.parse(await readFile(await (await receipt).path(), 'utf8'));
        assert.equal(stats.highFocus.samples > 0, expected === 'high');
        assert.equal(
          stats.optics,
          expected === 'high' ? 'bloom/vignette/chromatic' : 'bloom/vignette',
        );
      } finally {
        await edition.context().close();
      }
    }
  });
  await test('Bundled scroll audit at desktop, phone and reduced motion', async () => {
    await run(process.execPath, ['tools/scroll-audit.mjs', url, `${out}/scroll`], {
      maxBuffer: 500000,
    });
    const reports = JSON.parse(await readFile(`${out}/scroll/report.json`, 'utf8'));
    for (const report of reports) {
      assert.equal(report.overflowX, false, report.profile);
      assert.equal(report.failedRequests.length, 0, report.profile);
      assert.deepEqual(
        report.consoleIssues.filter((s) => s.startsWith('error:') || s.startsWith('pageerror:')),
        [],
      );
    }
  });
  await test('No unexpected browser exceptions or console errors', async () =>
    assert.deepEqual(issues, []));
  for (const engine of [firefox, webkit]) {
    let other;
    const libraries = process.env.LD_LIBRARY_PATH;
    try {
      if (engine === firefox && process.env.QA_FIREFOX_LIBS)
        process.env.LD_LIBRARY_PATH = [process.env.QA_FIREFOX_LIBS, libraries]
          .filter(Boolean)
          .join(':');
      other = await engine.launch();
    } catch (error) {
      notRun.push({ engine: engine.name(), reason: String(error).slice(0, 2000) });
      continue;
    } finally {
      if (libraries === undefined) delete process.env.LD_LIBRARY_PATH;
      else process.env.LD_LIBRARY_PATH = libraries;
    }
    await test(`${engine.name()} ${other.version()}: calm edition, native choices and enquiry`, async () => {
      const edition = await other.newPage({
        reducedMotion: 'reduce',
        viewport: { width: 390, height: 844 },
      });
      await edition.goto(url);
      await edition.getByRole('radio', { name: '18K rose gold' }).check();
      assert.match(await edition.locator('.form-summary').innerText(), /50,000/);
      await edition.locator('#email').fill('collector@example.test');
      await edition.getByRole('button', { name: 'Request reservation' }).click();
      await edition.getByRole('heading', { name: 'Your request is ready.' }).waitFor();
      assert.equal(await edition.locator('.chapter:visible').count(), 4);
    });
    await other.close();
  }
} finally {
  await browser?.close();
  server.close();
  await writeFile(
    `${out}/report.json`,
    JSON.stringify({ metrics, results, issues, notRun }, null, 2),
  );
  console.log(metrics);
  if (results.some((r) => !r.passed)) process.exitCode = 1;
}
