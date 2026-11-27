import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 820, height: 820 } });
  page.on('pageerror', console.error);
  await page.route('**/__studio', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta charset="utf-8"><style>*{margin:0}.scene-shell{position:fixed;inset:0}</style><div id="studio"></div><script type="module">import { expose } from "/tools/studio.tsx"; window.expose=expose;</script>',
    }),
  );
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/__studio`);
  await page.waitForSelector('html[data-world]', { state: 'attached', timeout: 90000 });
  await mkdir('public/art/finishes', { recursive: true });
  await mkdir('public/art/reverse', { recursive: true });
  const capture = async (name, rail, finish = [0, 0, 0], flip = false, piece = '01') => {
    const image = await page.evaluate(
      ([rail, finish, flip, piece]) => window.expose(rail, finish, flip, piece),
      [rail, finish, flip, piece],
    );
    await writeFile(`public/art/${name}.webp`, Buffer.from(image, 'base64'));
  };
  for (const [name, rail] of [
    ['craft', 2.25],
    ['flank', 3.32],
    ['wrist', 3.62],
  ])
    await capture(`study-${name}`, rail);
  if (!process.argv.includes('--folios')) {
    await capture('hero', 0);
    await capture('movement', 1.62);
    await capture('front', 3);
    await capture('back', 3, [0, 0, 0], true);
    for (let material = 0; material < 3; material++)
      for (let strap = 0; strap < 3; strap++)
        await capture(`reverse/${material}${strap}`, 3, [material, 0, strap], true, '');
    for (let material = 0; material < 3; material++)
      for (let dial = 0; dial < 4; dial++)
        for (let strap = 0; strap < 3; strap++)
          await capture(`finishes/${material}${dial}${strap}`, 3, [material, dial, strap]);
  }
  console.log(
    process.argv.includes('--folios')
      ? 'Captured three folio studies'
      : 'Captured seven fixed poses, nine reverse proofs and 36 finish proofs',
    await page.locator('.scene-shell').evaluate((node) => ({ ...node.dataset })),
  );
} finally {
  await browser?.close();
  await server.close();
}
