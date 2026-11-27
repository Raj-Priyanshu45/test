# Verification record — Calibre 01

Tested 27 November 2026 with Node 22.23.5, the locked npm dependencies and production gzip responses on loopback. `npm run build` passed; `npm run qa` passed **22 of 22 executed checks** across the preview and Netlify-build fixtures. A browser that could not launch is recorded separately, not counted as a pass.

## Measured results

| Check | Result | Scope |
| --- | ---: | --- |
| JavaScript before the 3D import | **111,382 bytes gzip** | Sum of entry (58,156), GSAP (27,202) and motion (26,024). Budget: <250,000. |
| Lazy watch chunk | **220,879 bytes gzip** | Separate from first-paint HTML, stylesheet, fonts and poster. No mesh, HDRI or decoder downloads. |
| Static hero LCP | **864 ms** | Cold Chromium mobile emulation, 390×844, 85 ms latency, 4 Mbps down / 1.5 Mbps up, 4× CPU slowdown. LCP element was the hero image. |
| Layout shifts | **CLS 0** | Same cold navigation and observation window; not a field or whole-session percentile. |
| Hero render | **76 draw calls, 41,804 triangles** | Three renderer counters on the low tier, no postprocessing. |
| Sampled hero text contrast | **8.86:1 / 8.67:1 / 7.45:1** | Lowest sampled ratios at 1440×900, 1024×768 and 390×844 respectively. Background pixels sampled behind the title, eyebrow and paragraph at two pointer positions. Not proof about every possible frame. |
| Reduced-motion accessibility scan | **0 flagged violations** | axe-core WCAG A/AA tags through 2.2, on the interactive reduced-motion edition. Not a manual WCAG certification. |

## Ran and passed

- **Product and conversion:** all 36 combinations carry their finish names into the form. A live rose-gold configuration finishes at $50,000. Invalid email keeps focus at the field; both reservation and viewing produce the correct downloadable preview. A separate live-build fixture verifies the native form registration, rejected submission, retained data and accepted retry against a mocked POST receiver.
- **Watch and scroll:** common pitch, initial tooth/gap alignment and opposite tangential speeds at all four meshes; live hero and configurable watch; forward and reverse chapter selection; 1024px resize; all five gallery plates. A separate pose audit captures all four chapter centres at three sizes. Reloading the tourbillon chapter at 1440×900 restores it with **0 px drift**.
- **Inputs and motion:** keyboard and pointer-drag comparison, phone menu and Escape/focus return, native phone gallery, 320px reflow, session motion switch, explicitly enabled and disabled sound, cursor context labels, direction-aware header, and marquee direction, hover speed and pause. The test checks sound state, not the acoustic quality of a speaker.
- **Failure paths:** JavaScript disabled, blocked application entry, injected component exception, unavailable WebGL, Save-Data and simulated 3G. The static enquiry sheet exposes all 36 references. Context loss immediately reveals the plate; restoration keeps the configuration. High and medium rendering paths run with emulated capability hints. Ten reduced-motion/unmount cycles release ten previous WebGL contexts, with one live scene per mount; synthetic tab visibility stops and resumes drawing.
- **Engines:** Chromium Headless Shell 158.0.8127.18 covers the complete production suite. Playwright Firefox 159.0 covers the reduced-motion configurator, reservation, confirmation and chapter content at 390×844.
- **Bundled scroll audit:** 11 screenshot stops each for desktop, emulated phone and reduced-motion desktop. No horizontal page overflow, failed requests, unexpected console errors or page exceptions in those profiles. Machine reports and screenshots are in `.qa/report.json`, `.qa/accessibility.json`, `.qa/scroll/` and `.qa/poses/`.
- **Development and artwork:** the development-only panel reported `LOW · 11 FPS` on software rendering. Visiting the native enquiry sheet and navigating back restored the Balance chapter with one scene canvas, two pins and no console errors. The art generator reproduced all nine asset names into a separate QA directory without modifying the shipped plates; drawing/compression output is not assumed byte-identical across rasterizers. Formatting checks passed for the changed app and QA code.

## Frame timing

The scroll audit uses SwiftShader, not an M1 or a phone GPU. Desktop full-motion averaged **49.6 ms** per sampled frame (p95 **200.0 ms**, 1 long task); emulated phone **40.7 ms** (p95 **133.3 ms**, 2 long tasks); reduced desktop **16.7 ms** (p95 **16.7 ms**, 0 long tasks). These software-rendered full-motion figures do **not** meet the hardware frame budgets and cannot establish how the real target devices perform.

## Failures and exclusions

- Recovery found a brand-link accessible-name mismatch, an interruptible price counter that restarted on unrelated choices, and incorrect raw-pixel restoration inside a pin. Those paths were corrected and retested. A screenshot also timed out when two software-rendered browser suites competed; the final production suite ran separately and passed.
- **WebKit launch was attempted but blocked** by missing GTK/GStreamer/media runtime libraries on this Ubuntu Core host. No WebKit result, Safari result or Edge result is inferred from Chromium. No retail Chrome or physical iPhone, Android or M1 laptop was tested.
- No physical touch/inertia or address-bar tests, assistive-technology session, human visual sign-off, Lighthouse run, field INP/LCP/CLS, real-GPU capture, or long-session JS heap profile. Releasing contexts is not proof of zero memory growth under every workload.
- No live Netlify/Vercel deployment, email delivery or payment transaction. The preview never sends email. Enable form detection or configure the intake endpoint, test a real submission and confirm the recipient before inviting collectors. Allocation remains fictional; there is no payment or inventory backend.

## Release checklist

On an M1 laptop and mid-range Android, record the full rail in both directions, then change case/dial/strap and revisit the gallery. Measure sustained FPS, p95 frame time and memory with the selected tier. On iPhone Safari and desktop Safari/Edge, repeat a mid-pin rotation/resize, back navigation, comparison drag and keyboard enquiry. With VoiceOver or NVDA, check the four chapter controls, grouped choices, invalid email and success focus. Finally, verify delivery from both the interactive form and the script-free sheet on the deployed domain.
