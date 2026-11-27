import { chromium } from 'playwright';
import { preview } from 'vite';
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const round = process.argv[2] ?? 'before';
if (!['before', 'after', 'final', 'proof'].includes(round))
  throw Error('Expected before, after, final or proof.');
const directory = `.qa/review/${round}`;
await mkdir(directory, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' }),
  origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const frames = [];
let browser;
try {
  browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: width < 500,
      hasTouch: width < 500,
      timezoneId: 'Europe/Zurich',
    });
    try {
      const page = await context.newPage();
      page.on('console', (message) => {
        if (message.type() === 'error') console.error(message.text());
      });
      page.on('pageerror', (error) => console.error(error.message));
      await page.goto(origin);
      await page.waitForSelector('html[data-scene=hero]');
      await page.evaluate(() => document.fonts.ready);
      const stop = async (selector, position = 0.5) =>
        page
          .locator(selector)
          .first()
          .evaluate((node, position) => {
            const rect = node.getBoundingClientRect();
            window.scrollTo({
              top: scrollY + rect.top + (rect.height - innerHeight) * position,
              behavior: 'instant',
            });
          }, position);
      const files = [];
      const shoot = async (name, section) => {
        if (section) await page.waitForSelector(`html[data-scene=${section}]`, { timeout: 15000 });
        await page.waitForTimeout(550);
        const file = `${directory}/${width}-${name}.webp`;
        files.push(file);
        const original = file.replace(/\.webp$/, '.png');
        const pixels = await page.screenshot({ path: original, timeout: 30000 });
        await sharp(pixels).webp({ quality: 92, smartSubsample: true }).toFile(file);
        const frame = await page.evaluate(() => ({
          scene: document.documentElement.dataset.scene ?? 'quiet',
          quality: document.querySelector('.scene-shell')?.dataset.quality,
          scroll: Math.round(scrollY),
          overflow: document.documentElement.scrollWidth > innerWidth,
          chapter: document.querySelector('.chapter.current .micro')?.textContent,
        }));
        frames.push({ width, height, name, file, ...frame });
      };
      await shoot('hero', 'hero');
      await page.evaluate(() => {
        const movement = document.querySelector('#movement'),
          r = movement.getBoundingClientRect();
        const distance = innerWidth > 880 ? innerHeight * 2.35 : r.height - innerHeight;
        scrollTo(0, scrollY + r.top + distance * 0.205);
      });
      await shoot('dive', 'movement');
      for (let index = 0; index < 4; index++) {
        await page
          .locator('.chapter-nav button')
          .nth(index)
          .evaluate((button) => button.click());
        await shoot(`chapter-${index + 1}`, 'movement');
      }
      if (round === 'proof') {
        await stop('#craft');
        await shoot('craft', 'craft');
      }
      for (const [index, name] of ['titanium', 'rose', 'dlc'].entries()) {
        await page
          .locator('[name=finish-0]')
          .nth(index)
          .evaluate((button) => button.click());
        await stop('#config-art');
        await shoot(name, 'config');
      }
      await page.locator('.piece-fields select').selectOption('42');
      await page.getByLabel('Caseback initials').fill('AV');
      await page
        .getByRole('button', { name: 'Flip to caseback' })
        .evaluate((button) => button.click());
      await stop('#config-art');
      await page.waitForTimeout(850);
      await shoot('engraving', 'config');
      if (round === 'proof') {
        await stop('#specifications');
        await shoot('dossier', 'specs');
      }
      await stop('#wrist');
      await shoot('wrist', 'wrist');
      await stop('#reserve');
      await shoot('reserve', 'reserve');
      const tiles = await Promise.all(
        files.map(async (file, index) => ({
          input: await sharp(file)
            .resize({ width: 300, height: 230, fit: 'contain', background: '#0e110e' })
            .png()
            .toBuffer(),
          left: (index % 3) * 300,
          top: Math.floor(index / 3) * 230,
        })),
      );
      await sharp({
        create: {
          width: 900,
          height: Math.ceil(files.length / 3) * 230,
          channels: 3,
          background: '#0e110e',
        },
      })
        .composite(tiles)
        .jpeg({ quality: 90 })
        .toFile(`${directory}/${width}-contact.jpg`);
      console.log(`${round}: ${width}×${height}, ${files.length} frames`);
    } finally {
      await context.close();
    }
  }
} finally {
  await writeFile(`${directory}/frames.json`, JSON.stringify(frames, null, 2));
  await browser?.close();
  await server.close();
}
