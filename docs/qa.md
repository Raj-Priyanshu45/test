# Verification · persistent-world edition

The measurements here are from local production builds, not from the earlier plate-swapping site. Preview and Netlify variants are built separately. The browser harness uses a loopback origin; hosted submission tests intercept requests rather than sending messages to an atelier. The manufacture and its allocations are fictional.

## Ran and passed

Final run: **22/22 original production checks and 10/10 collector checks passed**. The separate development and three-size pose audits also passed. No unexpected browser console errors, page exceptions or failed runtime requests were recorded in the bundled scroll profiles. Machine results are in `.qa/report.json`, `.qa/collector.json`, `.qa/poses/report.json`, `.qa/development.json` and `.qa/scroll/report.json`.

- TypeScript and Vite production build; separate hosted and preview form fixtures. The standard build emits all 36 reference HTML pages, matching 1200 × 630 JPEGs, manifest, canonical metadata, sitemap, robots and 404. No review or rating markup. A build/hash check confirmed both tracked HTML snapshots remained unchanged by a normal build.
- Original production suite: gearing, forward/reverse chapter pins, gallery endpoints, all 36 finish combinations, menu/focus, native comparison, motion switch, hidden tab, slow network, Save-Data, JS disabled/blocked, component failure, no WebGL, context recovery, ten renderer releases, high/medium render paths, cold-load vitals, gzip budgets and scroll audit. The hosted fixture rejects an initial POST and accepts the retry with the same private selection.
- Collector suite: local clock and 10:09 still angles, 4 Hz balance, one-minute cage, resolution-first adaptation and hysteresis, whitelisted URL restoration, taken-number rejection, sanitized private reference, payload, receipt, printable sheet, share/copy, identical PNG cards despite changed private initials, crown pointer/keyboard stop, wrist bounds/physical drawing size, simulated tilt permission, synthesized sound and hidden silence. A movement-rail loss reveals its plate before recovery, with one live viewport canvas. The quiet wrist section stops issuing draws. Performance JSON includes frame samples, graphics allocations and supported browser counters.
- Chromium Headless Shell **158.0.8127.18** exercised production interaction and graphics. Playwright Firefox **159.0** exercised the calm mobile-sized configuration and enquiry. These are not retail Chrome, Edge or Safari results. The reduced-motion axe-core WCAG A/AA scan returned **zero automated violations**; this is not an accessibility certification.
- Three-size pose/contrast audit and development/history check. Returning from the native sheet restored Balance, two pins and one canvas, with no development console errors. Production reload at the middle of the movement had **0 px** drift in the desktop audit. The final craft plate was reachable at all three widths.
- Three rounds of 12 live frames at 1440×900, 1024×768 and 390×844: **108 captures**, plus contact sheets and the full scored table in `review.md` and `.qa/review/`. Studio regeneration independently captured four fixed poses, 36 dial-side finishes and nine unnumbered reverse proofs.
- The standalone craft generator regenerated and decoded five 800×540 WebPs and one 96×96 grain tile in an isolated directory. Formatting checks on the changed application and tool code and `git diff --check` passed.

## Measured

| Measurement | Evidence / interpretation |
|---|---|
| Initial JavaScript | **116,849 bytes gzip**, including app, GSAP and motion, excluding the lazy scene; budget <250,000 bytes. |
| Lazy 3D | **225,186 bytes gzip**, procedural geometry and optics included. No model/decoder transfer; budget <3,000,000 bytes. |
| First-paint image | 67,788-byte self-hosted studio WebP; the launch document preloads it independently of JS. |
| Static hero LCP / CLS | **760 ms / 0** in the final cold Chromium run: 390×844, 85 ms latency, 4 Mbps down, 1.5 Mbps up, 4× CPU slowdown. The LCP element was an image. A local synthetic run, not a field percentile. |
| Geometry | **80 draw calls, 46,522 triangles** in the low-tier production hero; the studio omits atmospheric points. Counts vary by pose and pass. |
| Hero sampled contrast | **8.14:1**, **8.05:1**, **6.32:1** at 1440, 1024 and 390 px respectively. Two pointer positions, actual rendered background pixels. |
| Other sampled copy | Minimum **5.42:1** across the four active chapter paragraphs, configurator intro and allocation origin note at the same three sizes. These are sampled poses and passages, not every pixel of every animation. |
| Diagnostic export | `.qa/perf.json` is an actual local download. The panel reports the most recent 600 active-frame intervals, p95, total observed long tasks, bounded tier/scale history, and JS heap if the browser exposes it. Context restoration can make this short diagnostic window especially slow. |

| SwiftShader scroll profile | Average frame interval | p95 | Long tasks |
|---|---:|---:|---:|
| Desktop, full motion | 49.0 ms | 250.0 ms | 4 |
| Phone viewport, full motion | 38.8 ms | 116.7 ms | 5 |
| Desktop, reduced motion | 16.7 ms | 16.8 ms | 0 |

The full-motion software runs did **not** achieve the target hardware frame budgets in this environment. The development readout showed `LOW · 15 FPS · 1×` in its separate test. Neither result establishes performance on physical devices.

## Failed or blocked

- The first development audit exposed a real hydration mismatch when a generated snapshot preceded a JSX whitespace change. Development now renders current page and sheet markup from the Vite SSR module graph. The development history/hydration audit subsequently passed.
- An initial capture harness froze `Date.now()` and inadvertently stopped GSAP advancement; its studio readiness assertion also initially required a layout box for an otherwise empty HTML root. Both harness issues were corrected. Only completed captures are in the scored table.
- **WebKit launch was attempted and failed**: required GTK/GStreamer and related host libraries are unavailable. No WebKit interaction, Safari result, or physical-device result is inferred. Vite’s raw chunk advisory is expected for the lazy Three renderer. npm also reported one high-severity advisory during development-dependency installation; no forced upgrade or advisory remediation was performed.

## Not run / release checklist

| Platform or gate | Required sign-off |
|---|---|
| M1-class laptop | Measure sustained 60 fps target, p95 intervals, GPU/heap trend and high-tier dive focus over repeated forward/reverse rails, flips, resizes and context cycles. Check calibrated metal colour and engraving legibility. |
| Mid-range Android Chrome | Measure sustained 30+ fps, adaptive DPR before tier changes, thermal/battery behaviour, native flicks, background/resume and orientation. Export `?perf=1` before and after a ten-minute session. |
| iPhone Safari | Verify gesture-gated orientation denial/grant/revocation, safe-area layout, address-bar resizing, silent-mode/audio interruptions, wrist calibration, native share/download and sheet printing. |
| Desktop Safari and Edge / retail Chrome | Verify WebGL context loss during the dive, chapter bookmarks, keyboard crown, flip, slider focus, sharing fallback, reduced motion and print. Test VoiceOver/NVDA and 200% zoom; no human screen-reader pass was performed here. |
| Production host | Set `SITE_URL`, deploy the static reference paths, check a real crawler unfurl and 404 status, enable form detection or configure a validated HTTPS endpoint, and verify delivery from **both** forms. No hosted email, payment or inventory transaction was tested. |

Software-rendered frame times are **not representative of an M1 or phone GPU**. A successful release of ten contexts is not proof of zero retained heap objects. No physical-device FPS, live-user INP, field Web Vitals, long-session heap snapshots, human display sign-off or end-to-end hosted delivery is claimed. The physical wrist drawing needs calibration and the optical studio effects are approximations, not a ray-traced product photograph.
