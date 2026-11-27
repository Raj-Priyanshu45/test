# Verification · persistent-world edition

## Follow-up: dependency and hardware gates

- **Reproducibility passed.** Copied the manifest and lockfile to an empty temporary directory, used a fresh cache, and ran `npm ci --no-audit --no-fund` with Node 22.23.5 / npm 10.9.9. The first sandboxed request failed DNS (`EAI_AGAIN`); the network-approved public-registry install added 117 packages. Separate `npm view` requests for `vite@8.3.8` and `gsap@3.15.1` returned the exact versions and SHA-512 integrities in the lockfile. The app also built with that installation. No resolution or lockfile edits. npm warned about the existing transitive `three-mesh-bvh@0.7.8`; this check is not an advisory audit.
- **Hardware qualification blocked.** Linux exposed device nodes, but Chromium Headless Shell 158.0.8127.18 could not create a hardware WebGL2 context with software rasterization disabled, on either the ANGLE GL or Vulkan backend. The hardware-only runner exited nonzero, reporting a null context and no identified adapter in `.qa/hardware.json`. No physical-GPU timings, high-tier sign-off or human legibility judgment were obtained. The software high/medium shader checks are functional coverage **only**.
- **To reproduce on a GPU desktop:** `npm ci && npm run build`, then `QA_CHANNEL=chrome QA_HEADED=1 npm run qa:hardware` (or `QA_CHANNEL=msedge`). It records the production canvas renderer, viewport, tier changes, active-frame intervals and a separate rolling window of actual high-tier frames with a nonzero depth-of-field aperture during three 18-second-total forward/reverse dive sweeps. A null renderer, software rasterizer, fewer than 60 high-focus samples, or p95 over 20 ms is not a passing desktop run. Copy the JSON with the device model, browser version, power mode and display refresh rate. On mobile/Safari, open `?perf=1`, scrub the same rail and export manually; repeat after ten minutes. The unsmoothed intervals include main-thread and presentation delays; they are not GPU timer queries.
- **Independent review is open.** Use the unscored proof set and tasks in `review.md`, then repeat the dive and crown gesture on a physical display. The historical grades are not acceptance evidence. No licensed product CAD, GLB or external frame sequence was supplied.

### Current production measurements

`npm run qa` completed **22/22 production checks and 12/12 collector checks**. This includes the original fallback, gearing, hosting-fixture, 36-reference and disposal checks. Additional checks stalled the actual scene request (poster remained available, exactly one request), hit the crown mesh with both mouse and emulated touch, and verified 40 → 64 → 72 hours over three equal strokes with no further ratchets at the stop. The native gauge and still edition were exercised separately. The development back-navigation check returned to Balance with one viewport canvas, two pins and no page exceptions.

Visibility was tested with **pixels**, not just a canvas count. At 1024 × 768, hiding just the live canvas changed 23.2%, 19.9% and 19.3% of the sampled right margin in Craft, Specs and Wrist respectively (any colour channel differing by more than 32/255). At 390 × 844, the corresponding figures were 11.3%, 11.3% and 10.7% on the reverse trip. The same recovered canvas remained mounted. All four WebGL draw entry points stayed idle past the ledger, then resumed when scrolling back. These checks establish visibility and behaviour, not beauty or CAD fidelity.

The raw production, collector, renderer, scroll and contrast reports are archived under `.qa/review/proof/evidence/`. The WebKit launch was attempted but blocked by missing host libraries. The Firefox calm-edition check ran; retail Safari/Edge, physical phones, a human screen-reader/colour review and real hosted enquiry delivery did not. The reduced-motion axe scan is automated coverage, not a conformance certificate.

| Check | Result | Interpretation |
|---|---|---|
| Initial and lazy JavaScript | 118,262 bytes pre-3D; 225,490 bytes lazy 3D, gzip | Both under the transfer budgets. No model or decoders in the latter. |
| Cold static hero | LCP **756 / 760 / 756 ms**; CLS **0 / 0 / 0** | Three fresh 390 × 844 Chromium contexts; 4 Mbps down, 1.5 Mbps up, 85 ms latency, 4× CPU slowdown. Image LCP, not field data. |
| Desktop scroll, SwiftShader | 318 sampled frame intervals, **181.5 ms average / 433.3 ms p95** | This software run is slower than the historical run and does not meet a 60 fps budget. The three formerly opaque folios now draw the watch. Do not extrapolate to a physical GPU. |
| Phone-sized scroll, SwiftShader | 426 intervals, **61.5 / 150 ms** | Misses 30 fps here. The phone viewport and touch input are emulated, not an Android device. |
| Reduced-motion desktop scroll | 662 intervals, **16.7 / 16.7 ms** | Static edition, not a 3D performance result. |

### Reading-surface stress test

An intermediate cold phone run measured **0.00236 CLS**, not zero: the edition-control group moved about 69 px when the permission-eligible tilt button appeared. The SSR layout now reserves three control positions without rendering an unavailable button. A dedicated check compares the group, motion and sound bounds with and without the tilt control; the cold-load suite now uses three fresh browser contexts. A second clean installation from the verified cache produced byte-identical `dist/assets` and `dist/index.html` to the working build.

Production Chromium/SwiftShader screenshots, first with the actual scene and then with a white layer immediately above the canvas and below the DOM. Text ink was removed for sampling without removing its backing. This contrast run preceded the final footer control-slot correction; none of the sampled passages or their backing surfaces changed. The final production suite and unscored proof images include the correction. The numbers are minimum sampled contrast ratios, not a WCAG certification or a real-GPU eye check.

| Viewport | Live hero | Live copy minimum¹ | White-field minimum, including hero |
|---|---:|---:|---:|
| 1440 × 900 | 9.34:1 | 8.52:1 | 5.62:1 |
| 1024 × 768 | 9.34:1 | 8.52:1 | 8.52:1 |
| 390 × 844 | 9.34:1 | 8.31:1 | 8.31:1 |

¹ Four active chapter paragraphs, configurator introduction, technical values, wrist dimensions and allocation origin note. The audit also reached the fifth craft plate at every width and measured zero desktop mid-rail reload drift. An initial full-frame capture timed out; the completed run used a composited white cover rather than hiding the live canvas, with a 45-second capture timeout. The first suspension check also caught an excessively conservative fixed ledger cutoff. The corrected cutoff uses the projected product bounds rather than turning the wrist section off.

### Changed files in this pass

| Area | Files |
|---|---|
| Page and telemetry | `src/App.tsx`, `src/collector.tsx`, `src/motion.ts`, `src/style.css`, `src/perf.tsx` |
| World and direct manipulation | `src/scene/WatchScene.tsx`, `src/scene/rail.ts`, `src/scene/model.ts`, `src/scene/crownGrip.ts` |
| Studio and proof capture | `tools/capture-plates.mjs`, `tools/review.mjs`, `public/art/study-craft.webp`, `public/art/study-flank.webp`, `public/art/study-wrist.webp`, `.qa/review/proof/` |
| Verification | `package.json`, `tools/qa.mjs`, `tools/qa-collector.mjs`, `tools/qa-stages.mjs`, `tools/qa-hardware.mjs` |
| Direction and evidence | `README.md`, `docs/direction.md`, `docs/technical-plan.md`, `docs/credits.md`, `docs/review.md`, `docs/qa.md`, `.qa/review/scores.md` |

`npm run dev` serves the hydrated SSR edition; `npm run build && npm run preview` serves the static distribution. Regenerate only these three margin proofs with `npm run art:watch -- --folios`. The lockfile, train geometry source, tracked default HTML snapshots, and script-free enquiry sheet were not edited.

## Historical baseline (before this follow-up)

The remaining baseline measurements describe the earlier persistent-world build, including its now-superseded render pause on the wrist page. Do not use these numbers as current release results. Preview and Netlify variants were built separately; submission tests intercepted requests rather than sending mail.

### Baseline checks

Final run: **22/22 original production checks and 10/10 collector checks passed**. The separate development and three-size pose audits also passed. No unexpected browser console errors, page exceptions or failed runtime requests were recorded in the bundled scroll profiles. Machine results are in `.qa/report.json`, `.qa/collector.json`, `.qa/poses/report.json`, `.qa/development.json` and `.qa/scroll/report.json`.

- TypeScript and Vite production build; separate hosted and preview form fixtures. The standard build emits all 36 reference HTML pages, matching 1200 × 630 JPEGs, manifest, canonical metadata, sitemap, robots and 404. No review or rating markup. A build/hash check confirmed both tracked HTML snapshots remained unchanged by a normal build.
- Original production suite: gearing, forward/reverse chapter pins, gallery endpoints, all 36 finish combinations, menu/focus, native comparison, motion switch, hidden tab, slow network, Save-Data, JS disabled/blocked, component failure, no WebGL, context recovery, ten renderer releases, high/medium render paths, cold-load vitals, gzip budgets and scroll audit. The hosted fixture rejects an initial POST and accepts the retry with the same private selection.
- Collector suite: local clock and 10:09 still angles, 4 Hz balance, one-minute cage, resolution-first adaptation and hysteresis, whitelisted URL restoration, taken-number rejection, sanitized private reference, payload, receipt, printable sheet, share/copy, identical PNG cards despite changed private initials, crown pointer/keyboard stop, wrist bounds/physical drawing size, simulated tilt permission, synthesized sound and hidden silence. A movement-rail loss reveals its plate before recovery, with one live viewport canvas. The quiet wrist section stops issuing draws. Performance JSON includes frame samples, graphics allocations and supported browser counters.
- Chromium Headless Shell **158.0.8127.18** exercised production interaction and graphics. Playwright Firefox **159.0** exercised the calm mobile-sized configuration and enquiry. These are not retail Chrome, Edge or Safari results. The reduced-motion axe-core WCAG A/AA scan returned **zero automated violations**; this is not an accessibility certification.
- Three-size pose/contrast audit and development/history check. Returning from the native sheet restored Balance, two pins and one canvas, with no development console errors. Production reload at the middle of the movement had **0 px** drift in the desktop audit. The final craft plate was reachable at all three widths.
- Three rounds of 12 live frames at 1440×900, 1024×768 and 390×844: **108 captures**, plus contact sheets and the full scored table in `review.md` and `.qa/review/`. Studio regeneration independently captured four fixed poses, 36 dial-side finishes and nine unnumbered reverse proofs.
- The standalone craft generator regenerated and decoded five 800×540 WebPs and one 96×96 grain tile in an isolated directory. Formatting checks on the changed application and tool code and `git diff --check` passed.

### Baseline measurements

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

### Baseline failures and blockers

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
