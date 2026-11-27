import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import sharp from 'sharp';
import { editions, code, reference, readEdition, taken, price, money } from '../src/content.ts';
import { watchTime } from '../src/scene/time.ts';
import { governor } from '../src/scene/quality.ts';

const checks = [],
  errors = [];
async function check(name, test) {
  try {
    await test();
    checks.push({ name, passed: true });
    console.log('PASS', name);
  } catch (error) {
    checks.push({ name, passed: false, error: String(error) });
    console.error('FAIL', name, String(error));
  }
}
const server = await preview({
    build: { outDir: '.qa/netlify' },
    preview: { host: '127.0.0.1', port: 0 },
    logLevel: 'error',
  }),
  origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
async function visit(settings, path = '/', init) {
  const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, ...settings });
  context.setDefaultTimeout(17000);
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(origin + path);
  return page;
}
const quiet = { reducedMotion: 'reduce' };
async function marginPixels(page) {
  const { width, height } = page.viewportSize();
  const clip = {
    x: Math.round(width * 0.71),
    y: Math.round(height * 0.27),
    width: Math.round(width * 0.23),
    height: Math.round(height * 0.46),
  };
  const capture = async () =>
    sharp(await page.screenshot({ clip }))
      .removeAlpha()
      .raw()
      .toBuffer();
  const live = await capture();
  const cover = await page.addStyleTag({
    content: '.scene-shell canvas{visibility:hidden!important}',
  });
  try {
    const paper = await capture();
    let changed = 0;
    for (let offset = 0; offset < paper.length; offset += 3) {
      if (
        Math.max(
          ...[0, 1, 2].map((channel) => Math.abs(live[offset + channel] - paper[offset + channel])),
        ) > 32
      )
        changed++;
    }
    return changed / (paper.length / 3);
  } finally {
    await cover.evaluate((node) => node.remove());
  }
}
const download = async (page, button) => {
  const result = page.waitForEvent('download');
  await button.click();
  const item = await result;
  return { bytes: await readFile(await item.path()), name: item.suggestedFilename() };
};
try {
  await check(
    'Ratio-independent local hands, 60-second cage, four visual cycles and static 10:09',
    () => {
      const date = new Date(2026, 2, 12, 16, 30, 15, 0),
        angles = watchTime(date),
        turn = 2 * Math.PI;
      assert.equal(angles.minute, (-turn * 30.25) / 60);
      assert.ok(Math.abs(angles.second + turn / 4) < 1e-12);
      assert.equal(angles.hour, (-turn * (4 + 30.25 / 60)) / 12);
      assert.equal(angles.cage, angles.second);
      assert.ok(Math.abs(watchTime(new Date(+date + 62)).beat - 1) < 0.001);
      assert.ok(Math.abs(watchTime(new Date(+date + 250)).beat) < 1e-9);
      const still = watchTime(date, true);
      assert.equal(still.minute, (-turn * 9) / 60);
      assert.equal(still.hour, (-turn * 10.15) / 12);
      assert.deepEqual(still, watchTime(new Date(+date + 3700000), true));
    },
  );
  await check(
    'Resolution-first degradation, sustained recovery, hysteresis and hardware ceiling',
    () => {
      const control = governor('high');
      for (let index = 0; index < 2; index++) control.sample(45);
      assert.deepEqual(control.value(), { scale: 0.84, tier: 'high' });
      for (let index = 0; index < 8; index++) control.sample(45);
      assert.equal(control.value().tier, 'medium');
      const low = control.value();
      for (let index = 0; index < 10; index++) control.sample(12);
      assert.deepEqual(control.value(), low);
      for (let index = 0; index < 120; index++) control.sample(12);
      assert.deepEqual(control.value(), { scale: 1, tier: 'high' });
      const mobile = governor('medium');
      for (let index = 0; index < 90; index++) mobile.sample(index % 2 ? 12 : 33);
      assert.deepEqual(mobile.value(), { scale: 1, tier: 'medium' });
    },
  );
  await check(
    'All 36 static social pages have matching local JPEG, canonical and fictional Product metadata',
    async () => {
      assert.equal(taken.size, 25);
      for (const selection of editions) {
        const ref = code(selection),
          html = await readFile(`.qa/netlify/edition/${ref}/index.html`, 'utf8');
        assert.ok(html.includes(`property="og:image" content="https://`));
        assert.ok(html.includes(`/og/${ref}.jpg`));
        assert.ok(html.includes(`/edition/${ref}/`));
        const schema = JSON.parse(html.match(/type="application\/ld\+json">(.*?)<\/script>/s)[1]);
        assert.equal(schema.sku, ref);
        assert.match(schema.description, /fictional/i);
        assert.ok(!schema.aggregateRating && !schema.review);
        const image = await sharp(`.qa/netlify/og/${ref}.jpg`).metadata();
        assert.equal(image.width, 1200);
        assert.equal(image.height, 630);
      }
      for (const asset of ['site.webmanifest', '404.html', 'robots.txt', 'sitemap.xml'])
        assert.ok((await readFile(`.qa/netlify/${asset}`)).length > 40);
    },
  );
  await check(
    'Deep-link restore and reload; invalid/taken parameters cannot select an unavailable piece',
    async () => {
      const page = await visit(quiet, '/edition/HV-01.RG.MB.AT/?ref=HV-01.RG.MB.AT&n=42');
      try {
        await page.waitForFunction(() => document.querySelector('[name=piece]').value === '42');
        assert.equal(await page.locator('[name=price]').inputValue(), '$50,000');
        await page.reload();
        await page.waitForFunction(
          () => document.querySelector('.piece-fields select').value === '42',
        );
        await page.goto(origin + '/?ref=%3Cinvalid%3E&n=02');
        await page.waitForSelector('html.edition-ready');
        assert.equal(await page.locator('[name=piece]').inputValue(), '01');
        assert.equal(await page.locator('[name=price]').inputValue(), '$38,000');
        assert.equal(await page.locator('.piece-fields option:disabled').count(), 25);
        assert.equal(readEdition(new URL(origin + '/?n=99')).piece, '01');
        assert.equal(readEdition(new URL(origin + '/?n=7')).piece, '01');
      } finally {
        await page.context().close();
      }
    },
  );
  await check(
    'Anonymous Web Share/copy links and export PNG; private sheet and receipt retain sanitized inscription',
    async () => {
      const page = await visit(quiet, '/?ref=HV-01.RG.CH.CT&n=42', () => {
        Object.defineProperty(navigator, 'share', {
          configurable: true,
          value: async (data) => (window.shared = data.url),
        });
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: {
            writeText: async (text) => {
              window.copied = text;
            },
          },
        });
      });
      try {
        await page.getByLabel('Caseback initials').fill(' 2a-βb*cZ');
        assert.equal(await page.getByLabel('Caseback initials').inputValue(), 'ABC');
        await page.getByRole('button', { name: 'Flip to caseback' }).click();
        assert.match(await page.locator('.engraving-proof').innerText(), /42.*ABC/);
        assert.equal(
          await page.locator('.config-art img').getAttribute('src'),
          '/art/reverse/11.webp',
        );
        await page.locator('.config-art img').evaluate((image) => image.decode());
        assert.equal(await page.locator('[name=price]').inputValue(), '$50,000');
        await page.getByRole('button', { name: 'Share configuration' }).click();
        const shared = await page.evaluate(() => window.shared);
        assert.equal(new URL(shared).search, '?ref=HV-01.RG.CH.CT&n=42');
        assert.ok(!shared.includes('ABC'));
        await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }));
        await page.getByRole('button', { name: 'Share configuration' }).click();
        assert.equal(await page.evaluate(() => window.copied), shared);
        const card = page.getByRole('button', { name: 'Download configuration card' }),
          first = await download(page, card);
        assert.equal(first.name, 'HV-01.RG.CH.CT-42.png');
        assert.equal((await sharp(first.bytes).metadata()).width, 1200);
        await page.getByLabel('Caseback initials').fill('XYZ');
        const second = await download(page, card);
        const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
        assert.equal(digest(first.bytes), digest(second.bytes));
        await page.route(origin + '/', (route) =>
          route.request().method() === 'POST'
            ? route.fulfill({ status: 204, body: '' })
            : route.continue(),
        );
        await page.locator('#email').fill('collector@example.test');
        await page.getByRole('button', { name: 'Request reservation' }).click();
        const receipt = decodeURIComponent(
          await page.getByText('Download request').getAttribute('href'),
        );
        assert.match(receipt, /Nº 42\/88 · XYZ/);
        await page.getByRole('link', { name: 'Printable enquiry sheet' }).click();
        assert.equal(await page.locator('#sheet-piece').inputValue(), '42');
        assert.equal(await page.locator('#sheet-initials').inputValue(), 'XYZ');
        assert.equal(
          await page.locator('[name=reference]').inputValue(),
          'HV–01.RG.CH.CT · Nº 42/88 · XYZ',
        );
        await page.locator('#sheet-reference').selectOption({ index: 35 });
        assert.equal(
          await page.locator('[name=reference]').inputValue(),
          reference(editions[35]) + ' · Nº 42/88 · XYZ',
        );
        assert.equal(await page.locator('[name=price]').inputValue(), money(price(editions[35])));
      } finally {
        await page.context().close();
      }
    },
  );
  await check(
    'Crown keyboard, resisted pointer travel, firm stop; wrist bounds and physical case scale',
    async () => {
      const page = await visit(quiet);
      try {
        const crown = page.locator('#wind-crown');
        await crown.focus();
        await crown.press('Enter');
        await crown.press('Space');
        assert.equal(await crown.inputValue(), '12');
        await crown.press('ArrowRight');
        assert.equal(await crown.inputValue(), '13');
        await crown.scrollIntoViewIfNeeded();
        const bounds = await crown.boundingBox();
        await page.mouse.click(bounds.x + bounds.width * 0.5, bounds.y + bounds.height * 0.5);
        assert.ok(Number(await crown.inputValue()) >= 50);
        await crown.press('End');
        await crown.press('Enter');
        assert.equal(await crown.getAttribute('aria-valuenow'), '72');
        assert.match(await crown.getAttribute('aria-valuetext'), /fully wound/);
        const wrist = page.locator('#wrist-range');
        await wrist.focus();
        const size = () =>
          page
            .locator('#wrist circle[r="20.5"]')
            .evaluate((node) => node.getBoundingClientRect().width);
        const before = await size();
        await wrist.press('Home');
        assert.equal(await wrist.inputValue(), '13');
        await wrist.press('End');
        assert.equal(await wrist.inputValue(), '21');
        assert.equal(await size(), before);
        assert.ok(Math.abs(before - (41 * 96) / 25.4) < 0.5);
        assert.match(await page.locator('.wrist-dims').innerText(), /47.8 mm lug-to-lug/);
        assert.equal(await page.getByRole('button', { name: 'Enable tilt' }).count(), 0);
      } finally {
        await page.context().close();
      }
    },
  );
  await check(
    'Orientation permission is explicit, denial adds no listener, opt-out and reduced motion detach',
    async () => {
      const page = await visit(
        { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } },
        '/',
        () => {
          Object.defineProperty(navigator, 'connection', { value: { saveData: true } });
          window.grant = false;
          window.listened = 0;
          window.requests = 0;
          Object.defineProperty(window, 'DeviceOrientationEvent', {
            configurable: true,
            value: class {
              static async requestPermission() {
                window.requests++;
                return window.grant ? 'granted' : 'denied';
              }
            },
          });
          const add = window.addEventListener.bind(window),
            remove = window.removeEventListener.bind(window);
          window.addEventListener = (type, ...args) => {
            if (type === 'deviceorientation') window.listened++;
            return add(type, ...args);
          };
          window.removeEventListener = (type, ...args) => {
            if (type === 'deviceorientation') window.listened--;
            return remove(type, ...args);
          };
        },
      );
      try {
        const tilt = page.getByRole('button', { name: 'Enable tilt' });
        await tilt.waitFor();
        const bounds = await tilt.evaluate((button) => {
          const group = button.parentElement;
          const position = () =>
            [group, group.firstElementChild, group.lastElementChild].map((element) =>
              element.getBoundingClientRect().toJSON(),
            );
          const withTilt = position();
          button.style.display = 'none';
          const withoutTilt = position();
          button.style.removeProperty('display');
          return { withTilt, withoutTilt };
        });
        assert.deepEqual(bounds.withTilt, bounds.withoutTilt);
        assert.deepEqual(await page.evaluate(() => [window.requests, window.listened]), [0, 0]);
        await tilt.click();
        assert.equal(await page.evaluate(() => window.listened), 0);
        await page.evaluate(() => (window.grant = true));
        await tilt.click();
        await page.waitForFunction(() => window.listened === 1);
        await page.getByRole('button', { name: 'Disable tilt' }).click();
        await page.waitForFunction(() => window.listened === 0);
        await tilt.click();
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.waitForFunction(() => window.listened === 0);
        assert.equal(
          await page.getByRole('button', { name: /enable tilt|disable tilt/i }).count(),
          0,
        );
      } finally {
        await page.context().close();
      }
    },
  );
  await check(
    'Synthesized balance, click and ratchet require a gesture and remain silent when hidden',
    async () => {
      const page = await visit(quiet, '/', () => {
        window.tones = [];
        const original = AudioParam.prototype.setValueAtTime;
        AudioParam.prototype.setValueAtTime = function (value, ...args) {
          if ([1820, 670, 910].includes(value)) window.tones.push(value);
          return original.call(this, value, ...args);
        };
      });
      try {
        await page.waitForSelector('html.edition-ready');
        assert.deepEqual(await page.evaluate(() => window.tones), []);
        await page.getByRole('button', { name: 'Sound off' }).click();
        await page.locator('#wind-crown').press('Enter');
        await page.waitForFunction(() =>
          [910, 670, 1820].every((value) => window.tones.includes(value)),
        );
        const count = await page.evaluate(() => {
          Object.defineProperty(document, 'hidden', { configurable: true, value: true });
          document.dispatchEvent(new Event('visibilitychange'));
          window.dispatchEvent(new Event('hv-ratchet'));
          return window.tones.length;
        });
        await page.waitForTimeout(280);
        assert.equal(await page.evaluate(() => window.tones.length), count);
      } finally {
        await page.context().close();
      }
    },
  );
  await check(
    'One visible world through craft, dossier and wrist, offscreen suspension, mid-rail recovery and JSON export',
    async () => {
      const page = await visit({}, '/?perf=1');
      try {
        await page.waitForSelector('html[data-scene=hero]');
        await page.evaluate(
          () => (window.firstWorld = document.querySelector('.scene-shell canvas')),
        );
        await page
          .locator('.chapter-nav button')
          .nth(2)
          .evaluate((button) => button.click());
        await page.waitForSelector('html[data-scene=movement]');
        assert.equal(
          await page.evaluate(
            () => window.firstWorld === document.querySelector('.scene-shell canvas'),
          ),
          true,
        );
        const bounds = await page.locator('.scene-shell').boundingBox();
        assert.deepEqual(bounds, { x: 0, y: 0, width: 1024, height: 768 });
        await page.evaluate(() => {
          window.extension = window.firstWorld
            .getContext('webgl2')
            .getExtension('WEBGL_lose_context');
          window.extension.loseContext();
        });
        await page.waitForSelector('html:not([data-world])');
        assert.equal(
          await page.locator('.move-art img').evaluate((node) => getComputedStyle(node).opacity),
          '1',
        );
        await page.waitForTimeout(350);
        await page.evaluate(() => window.extension.restoreContext());
        await page.waitForSelector('html[data-scene=movement]');
        assert.equal(await page.locator('.scene-shell canvas').count(), 1);
        assert.equal(await page.locator('.chapter.current .micro').textContent(), 'Tourbillon');
        await page.waitForFunction(() =>
          /Avg \d/.test(document.querySelector('.perf-panel').textContent),
        );
        const result = await download(
          page,
          page.getByRole('button', { name: 'Export performance JSON' }),
        );
        const report = JSON.parse(result.bytes);
        assert.ok(
          report.averageMs > 0 &&
            report.p95Ms > 0 &&
            report.tierChanges.length &&
            report.gpu.geometries > 0,
        );
        assert.ok('jsHeapBytes' in report && 'longTasks' in report);
        assert.match(report.renderer, /swiftshader/i);
        assert.equal(report.highFocus.samples, 0);
        await writeFile('.qa/perf.json', result.bytes);
        await page.evaluate(() => {
          window.rebuiltWorld = document.querySelector('.scene-shell canvas');
        });
        const folios = [
          ['craft', 'craft'],
          ['specifications', 'specs'],
          ['wrist', 'wrist'],
        ];
        const margins = [];
        const inspectFolio = async ([id, name]) => {
          await page.locator(`#${id}`).evaluate((node) => node.scrollIntoView({ block: 'center' }));
          await page.waitForSelector(`html[data-scene=${name}]`);
          assert.equal(
            await page.evaluate(
              () => window.rebuiltWorld === document.querySelector('.scene-shell canvas'),
            ),
            true,
          );
          const fraction = await marginPixels(page);
          margins.push({ ...page.viewportSize(), name, changedFraction: fraction });
          assert.ok(
            fraction > 0.015,
            `${name}: only ${fraction} of the specimen margin shows the live model`,
          );
        };
        for (const folio of folios) await inspectFolio(folio);
        await page.setViewportSize({ width: 390, height: 540 });
        await page.waitForTimeout(350);
        await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
        await page.waitForSelector('html:not([data-scene])');
        await page.evaluate(() => {
          window.draws = 0;
          const gl = document.querySelector('.scene-shell canvas').getContext('webgl2');
          for (const name of [
            'drawElements',
            'drawArrays',
            'drawElementsInstanced',
            'drawArraysInstanced',
          ]) {
            const draw = gl[name];
            gl[name] = function (...args) {
              window.draws++;
              return draw.apply(this, args);
            };
          }
        });
        await page.waitForTimeout(350);
        assert.equal(await page.evaluate(() => window.draws), 0);
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(350);
        for (const folio of folios.reverse()) await inspectFolio(folio);
        assert.ok(await page.evaluate(() => window.draws > 0));
        await writeFile('.qa/folio-visibility.json', JSON.stringify(margins, null, 2));
      } finally {
        await page.context().close();
      }
    },
  );
  await check(
    'The chapter-four mesh accepts mouse and touch strokes; the ratchet stops at six turns',
    async () => {
      for (const touch of [false, true]) {
        const page = await visit(
          touch ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : {},
        );
        try {
          await page.waitForSelector('html[data-scene=hero]');
          await page
            .locator('.chapter-nav button')
            .nth(3)
            .evaluate((button) => button.click());
          const handle = page.locator('.crown-grip');
          await handle.waitFor({ state: 'visible' });
          await page.waitForTimeout(200);
          const cdp = await page.context().newCDPSession(page);
          await page.evaluate(() => {
            window.ratchets = 0;
            addEventListener('hv-ratchet', () => window.ratchets++);
          });
          const stroke = async (travel) => {
            const rect = await handle.boundingBox(),
              x = Math.round(rect.x + rect.width / 2),
              y = Math.round(rect.y + rect.height / 2);
            if (touch)
              await cdp.send('Input.dispatchTouchEvent', {
                type: 'touchStart',
                touchPoints: [{ x, y }],
              });
            else {
              await page.mouse.move(x, y);
              await page.mouse.down();
            }
            try {
              assert.equal(await handle.getAttribute('data-grip'), 'mesh');
              if (touch)
                await cdp.send('Input.dispatchTouchEvent', {
                  type: 'touchMove',
                  touchPoints: [{ x, y: y - travel }],
                });
              else await page.mouse.move(x, y - travel, { steps: 3 });
            } finally {
              if (touch)
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
              else await page.mouse.up();
            }
          };
          await stroke(128);
          assert.equal(await page.locator('#wind-crown').inputValue(), '40');
          await stroke(128);
          assert.equal(await page.locator('#wind-crown').inputValue(), '64');
          await stroke(128);
          assert.equal(await page.locator('#wind-crown').inputValue(), '72');
          const ticks = await page.evaluate(() => window.ratchets);
          assert.ok(ticks >= 3);
          await stroke(80);
          assert.equal(await page.evaluate(() => window.ratchets), ticks);
          await page
            .locator('.chapter-nav button')
            .first()
            .evaluate((button) => button.click());
          await handle.waitFor({ state: 'hidden' });
        } finally {
          await page.context().close();
        }
      }
    },
  );
  await check(
    'Curtain tracks the actual scene import once, and uncovers the poster if it stalls',
    async () => {
      for (const stalled of [true, false]) {
        const context = await browser.newContext();
        const page = await context.newPage();
        let release,
          requests = 0;
        const hold = new Promise((resolve) => {
          release = resolve;
        });
        try {
          await page.addInitScript(() => {
            window.curtain = { seen: false, ready: [], end: null };
            new MutationObserver((records) => {
              for (const record of records) {
                for (const node of record.addedNodes)
                  if (node.classList?.contains('loader-seal')) window.curtain.seen = true;
                for (const node of record.removedNodes)
                  if (node.classList?.contains('loader-seal')) {
                    window.curtain.ready = (node.dataset.ready || '').split(' ');
                    window.curtain.end = performance.now();
                  }
              }
            }).observe(document, { childList: true, subtree: true });
          });
          await page.route('**/assets/WatchScene-*.js', async (route) => {
            requests++;
            if (stalled) await hold;
            await route.continue();
          });
          await page.goto(origin);
          await page.waitForFunction(() => window.curtain.end !== null);
          const curtain = await page.evaluate(() => window.curtain);
          assert.ok(curtain.seen && curtain.end < 1750, JSON.stringify(curtain));
          assert.deepEqual(
            curtain.ready.sort(),
            stalled ? ['fonts', 'poster'] : ['fonts', 'poster', 'scene'],
          );
          if (stalled) {
            assert.equal(
              await page.locator('.hero-plate').evaluate((node) => getComputedStyle(node).opacity),
              '1',
            );
            assert.equal(await page.locator('.scene-shell').count(), 0);
          }
          release();
          await page.waitForSelector('html[data-scene=hero]');
          assert.equal(requests, 1);
          await page.reload();
          await page.waitForSelector('html[data-scene=hero]');
          assert.equal(await page.evaluate(() => window.curtain.seen), false);
        } finally {
          release();
          await context.close();
        }
      }
    },
  );
  await check('New-feature pages emitted no unexpected page exceptions', () =>
    assert.deepEqual(errors, []),
  );
} finally {
  await browser.close();
  await server.close();
  await writeFile('.qa/collector.json', JSON.stringify(checks, null, 2));
  if (checks.some((item) => !item.passed)) process.exitCode = 1;
}
