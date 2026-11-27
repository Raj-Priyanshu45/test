import { chromium } from 'playwright';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
const directory = process.argv[2] || 'public/art';
const browser = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
try {
  const page = await browser.newPage();
  const source = await readFile('src/art.js', 'utf8');
  await page.addScriptTag({ content: source.replace(/export function /g, 'function ') });
  await mkdir(directory, { recursive: true });
  const grain = await page.evaluate(() => {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 96;
    const context = tile.getContext('2d');
    const image = context.createImageData(96, 96);
    let seed = 881;
    for (let offset = 0; offset < image.data.length; offset += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      image.data.fill(seed >>> 24, offset, offset + 3);
      image.data[offset + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    return tile.toDataURL('image/png').split(',')[1];
  });
  await writeFile(join(directory, 'grain.png'), Buffer.from(grain, 'base64'));
  for (let index = 0; index < 5; index++) {
    const url = await page.evaluate((plate) => {
      const canvas = document.createElement('canvas');
      canvas.width = 800;
      canvas.height = 540;
      macro(canvas.getContext('2d'), canvas.width, canvas.height, plate);
      return canvas.toDataURL('image/webp', 0.9);
    }, index);
    await writeFile(
      join(directory, `craft-${index}.webp`),
      Buffer.from(url.split(',')[1], 'base64'),
    );
  }
} finally {
  await browser.close();
}
