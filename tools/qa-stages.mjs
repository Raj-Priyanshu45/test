import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import utilities from 'playwright-core/lib/utilsBundle';

const address = process.argv[2];
if (!address) throw new Error('Supply the local preview URL.');
await mkdir('.qa/poses', { recursive: true });
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const report = [];
function luminance(rgb) {
  const linear = rgb.map((value) =>
    value <= 10 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4,
  );
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}
async function heroContrast(page) {
  const regions = await page
    .locator('.hero-copy .eyebrow,.hero h1 .mask>*,.hero-copy p')
    .evaluateAll((elements) =>
      elements.map((element) => {
        const bounds = element.getBoundingClientRect(),
          style = getComputedStyle(element);
        return {
          color: style.color
            .match(/[\d.]+/g)
            .slice(0, 3)
            .map(Number),
          large: parseFloat(style.fontSize) >= 24,
          left: Math.ceil(bounds.left),
          right: Math.floor(bounds.right),
          top: Math.ceil(bounds.top),
          bottom: Math.floor(bounds.bottom),
        };
      }),
    );
  const hidden = await page.addStyleTag({ content: '.hero-copy{visibility:hidden!important}' });
  try {
    let worst = Infinity;
    for (const side of [0.2, 0.8]) {
      await page.mouse.move(page.viewportSize().width * side, page.viewportSize().height * side);
      const sample = utilities.PNG.sync.read(await page.screenshot());
      for (const region of regions) {
        let brightest = 0;
        for (let row = region.top; row < Math.min(sample.height, region.bottom); row += 2) {
          for (let col = region.left; col < Math.min(sample.width, region.right); col += 2) {
            const offset = 4 * (row * sample.width + col);
            brightest = Math.max(
              brightest,
              luminance(Array.from(sample.data.subarray(offset, offset + 3))),
            );
          }
        }
        const ratio = (luminance(region.color) + 0.05) / (brightest + 0.05);
        assert.ok(ratio >= (region.large ? 3 : 4.5), `Hero contrast ${ratio.toFixed(2)}:1`);
        worst = Math.min(worst, ratio);
      }
    }
    return +worst.toFixed(2);
  } finally {
    await hidden.evaluate((element) => element.remove());
  }
}
try {
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: width < 500,
      isMobile: width < 500,
    });
    const page = await context.newPage();
    await page.goto(address);
    await page.waitForSelector('html[data-scene=hero]', { timeout: 30000 });
    await page.waitForTimeout(1250);
    const measurement = {
      width,
      height,
      contrast: await heroContrast(page),
      chapters: [],
      craft: [],
    };
    for (const index of [0, 1, 2, 3]) {
      await page
        .locator('.chapter-nav button')
        .nth(index)
        .evaluate((button) => button.click());
      await page.waitForSelector(
        `html[data-scene=movement] .chapter[data-chapter="${index}"]:not([aria-hidden=true])`,
      );
      await page.waitForTimeout(400);
      measurement.chapters.push(await page.locator('.chapter.current .micro').innerText());
      await page.screenshot({ path: `.qa/poses/${width}-chapter-${index + 1}.png` });
    }
    if (width === 1440) {
      await page
        .locator('.chapter-nav button')
        .nth(2)
        .evaluate((button) => button.click());
      await page.waitForTimeout(250);
      const before = await page.evaluate(() => scrollY);
      await page.reload();
      await page.waitForSelector('html[data-scene=movement] .chapter.current[data-chapter="2"]', {
        timeout: 15000,
      });
      measurement.reloadDrift = await page.evaluate((before) => Math.abs(scrollY - before), before);
      assert.ok(measurement.reloadDrift <= 5);
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.waitForTimeout(300);
      await page.setViewportSize({ width, height });
    }
    for (let position = 1; position < 5; position++) {
      await page
        .getByRole('button', { name: 'Next craft plate' })
        .evaluate((button) => button.click());
      await page.waitForTimeout(180);
      measurement.craft.push(
        await page.locator('.craft-view').evaluate((view) => ({
          left: view.children[4].getBoundingClientRect().left,
          scrollLeft: view.scrollLeft,
          width: view.children[0].offsetWidth,
          transform: view.children[0].style.transform,
          scrollY,
          current: document.querySelector('.gallery-controls .micro').textContent,
        })),
      );
    }
    console.log(JSON.stringify(measurement));
    report.push(measurement);
    const last = measurement.craft.at(-1).left;
    assert.ok(last >= -2 && last < width * 0.16, `Last plate at ${last}px, viewport ${width}px`);
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile('.qa/poses/report.json', JSON.stringify(report, null, 2));
}
