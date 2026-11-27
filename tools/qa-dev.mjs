import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  await server.listen();
  const url = `http://127.0.0.1:${server.httpServer.address().port}`;
  browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(url);
  await page.waitForFunction(
    () => /(?:LOW|MEDIUM|HIGH) · \d+ FPS/.test(document.querySelector('.scene-debug')?.value || ''),
    null,
    { timeout: 60000 },
  );
  const debug = await page.locator('.scene-debug').evaluate((output) => output.value);
  await page
    .locator('.chapter-nav button')
    .nth(1)
    .evaluate((button) => button.click());
  await page.waitForSelector('html[data-scene=movement] .chapter.current[data-chapter="1"]');
  await page.goto(`${url}/enquiry.html`);
  await page.goBack();
  await page.waitForSelector('html[data-scene=movement] .chapter.current[data-chapter="1"]', {
    timeout: 30000,
  });
  assert.equal(await page.locator('.scene-shell canvas').count(), 1);
  assert.equal(await page.locator('.pin-spacer').count(), 2);
  assert.deepEqual(errors, []);
  const evidence = { debug, backNavigation: 'Balance', canvases: 1, pins: 2, errors };
  await mkdir('.qa', { recursive: true });
  await writeFile('.qa/development.json', JSON.stringify(evidence, null, 2));
  console.log(evidence);
} finally {
  await browser?.close();
  await server.close();
}
