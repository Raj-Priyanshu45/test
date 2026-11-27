// Scroll audit for animation-heavy pages.
// Usage: npm i -D playwright && npx playwright install chromium
//        node tools/scroll-audit.mjs http://localhost:5173 [outDir]
// Notes: headless WebGL is software-rendered, so FPS here is NOT representative of real GPUs.
import { chromium } from "playwright";
import fs from "node:fs";

const url = process.argv[2];
const outDir = process.argv[3] || "scroll-audit-out";
if (!url) { console.error("Usage: node scroll-audit.mjs <url> [outDir]"); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });

const profiles = [
  { name: "desktop", viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" },
  { name: "mobile", viewport: { width: 390, height: 844 }, reducedMotion: "no-preference", isMobile: true, hasTouch: true },
  { name: "desktop-reduced", viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" },
];
const STEPS = 10;
const report = [];

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const p of profiles) {
  const ctx = await browser.newContext({ viewport: p.viewport, reducedMotion: p.reducedMotion, isMobile: p.isMobile, hasTouch: p.hasTouch });
  const page = await ctx.newPage();
  const errors = [], failed = [];
  page.on("console", m => { if (["error", "warning"].includes(m.type())) errors.push(`${m.type()}: ${m.text()}`); });
  page.on("pageerror", e => errors.push(`pageerror: ${e.message}`));
  page.on("requestfailed", r => failed.push(`${r.url()} ${r.failure()?.errorText}`));

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);

  await page.evaluate(() => {
    window.__frames = []; window.__long = 0;
    let last = performance.now();
    const loop = t => { window.__frames.push(t - last); last = t; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    try { new PerformanceObserver(l => { window.__long += l.getEntries().length; }).observe({ entryTypes: ["longtask"] }); } catch {}
  });

  const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let i = 0; i <= STEPS; i++) {
    const y = Math.round((total * i) / STEPS);
    await page.evaluate(v => window.scrollTo({ top: v, behavior: "instant" }), y);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${outDir}/${p.name}-${String(i).padStart(2, "0")}.png` });
  }

  const stats = await page.evaluate(() => {
    const f = window.__frames.slice(5).sort((a, b) => a - b);
    const avg = f.reduce((s, v) => s + v, 0) / (f.length || 1);
    return {
      frames: f.length, avgMs: +avg.toFixed(1), p95Ms: +(f[Math.floor(f.length * 0.95)] || 0).toFixed(1),
      longTasks: window.__long,
      overflowX: document.documentElement.scrollWidth > innerWidth + 1,
      hasCanvas: !!document.querySelector("canvas"),
    };
  });
  report.push({ profile: p.name, pageHeight: total + p.viewport.height, ...stats, consoleIssues: errors, failedRequests: failed });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(`${outDir}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
console.log(`Screenshots and report.json saved in ${outDir}/ (review the screenshots by eye).`);
