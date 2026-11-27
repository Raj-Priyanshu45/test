import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';

await mkdir('.qa', { recursive: true });
const report = {
  status: 'blocked',
  platform: `${process.platform}/${process.arch}`,
  at: new Date().toISOString(),
};
let server, browser;
try {
  server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
  const args = ['--enable-gpu', '--disable-software-rasterizer'];
  if (process.env.QA_ANGLE) args.push(`--use-angle=${process.env.QA_ANGLE}`);
  report.args = args;
  browser = await chromium.launch({
    channel: process.env.QA_CHANNEL || undefined,
    headless: process.env.QA_HEADED !== '1',
    args,
  });
  report.browser = browser.version();
  const session = await browser.newBrowserCDPSession();
  const { gpu } = await session.send('SystemInfo.getInfo');
  report.devices = gpu.devices;
  report.webglStatus = gpu.featureStatus.webgl2 ?? gpu.featureStatus.webgl;
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const identify = (probe) => {
    const canvas = probe
      ? document.createElement('canvas')
      : document.querySelector('.scene-shell canvas');
    const gl = canvas?.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) return null;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null;
    if (probe) gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  };
  report.errors = [];
  page.on('pageerror', (error) => report.errors.push(String(error)));
  page.on('console', (entry) => {
    if (entry.type() === 'error') report.errors.push(entry.text());
  });
  const hardware = (name) =>
    name && !/swiftshader|llvmpipe|softpipe|software|basic render|lavapipe|warp/i.test(name);
  report.probe = await page.evaluate(identify, true);
  const identified =
    gpu.devices.some((device) => device.vendorId && device.deviceId) ||
    /Apple (?:GPU|M\d)/i.test(report.probe || '');
  if (!hardware(report.probe) || !identified)
    throw Error('No identifiable hardware WebGL2 context. No hardware timing collected.');
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?perf=1`);
  await page.waitForSelector('html[data-scene=hero]');
  report.renderer = await page.evaluate(identify, false);
  if (!hardware(report.renderer))
    throw Error('The production canvas did not select a verifiable hardware renderer.');
  await page
    .locator('.chapter-nav button')
    .first()
    .evaluate((button) => button.click());
  await page.waitForSelector('html[data-scene=movement]');
  await page.evaluate(async () => {
    const start = scrollY + document.querySelector('#movement').getBoundingClientRect().top;
    const distance = innerHeight * 2.35;
    await new Promise((resolve) => {
      const begin = performance.now();
      const scrub = (now) => {
        const fraction = Math.min(1, (now - begin) / 18000);
        scrollTo(0, start + distance * (0.19 - 0.11 * Math.cos(fraction * Math.PI * 6)));
        if (fraction < 1) requestAnimationFrame(scrub);
        else resolve();
      };
      requestAnimationFrame(scrub);
    });
  });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export performance JSON' }).click();
  report.performance = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  if (report.errors.length || report.performance.renderer !== report.renderer) {
    report.status = 'invalid-run';
    throw Error('The dive emitted errors or the measured renderer changed.');
  }
  if (report.performance.highFocus.samples < 60)
    throw Error('Fewer than 60 high-tier depth-of-field frames; high path not qualified.');
  report.status = 'measured';
  if (report.performance.highFocus.p95Ms > 20 || report.performance.tier !== 'high') {
    report.status = 'missed-target';
    throw Error(
      'The high tier was not sustained or high-focus p95 exceeded the desktop 20 ms pacing gate.',
    );
  }
} catch (error) {
  report.reason = String(error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  await server?.close();
  await writeFile('.qa/hardware.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}
