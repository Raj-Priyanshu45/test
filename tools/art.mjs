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
  const assets = [
    ['hero', 940, 960, 'hero'],
    ['front', 700, 650, 'front'],
    ['back', 700, 650, 'back'],
    ...Array.from({ length: 5 }, (_, i) => [`craft-${i}`, 800, 540, 'macro', i]),
  ];
  for (const [name, w, h, kind, index] of assets) {
    const url = await page.evaluate(
      ({ w, h, kind, index }) => {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const c = canvas.getContext('2d');
        if (kind === 'macro') macro(c, w, h, index);
        else if (kind === 'hero') portrait(c, w, h);
        else {
          c.translate(w * 0.49, h * 0.5);
          c.scale(w / 392, w / 392);
          watch(c, { straight: true, view: kind === 'back' ? 1 : 0 });
        }
        return canvas.toDataURL('image/webp', 0.9);
      },
      { w, h, kind, index },
    );
    await writeFile(join(directory, `${name}.webp`), Buffer.from(url.split(',')[1], 'base64'));
  }
} finally {
  await browser.close();
}
