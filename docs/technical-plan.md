# Technical plan

React 18 and TypeScript own semantic content, form and configuration state. A Vite SSR build step pre-renders the same React tree into distributable HTML; the client hydrates it. GSAP and ScrollTrigger own DOM choreography. Lenis connects desktop wheel input to the GSAP ticker; touch remains native. One lazily imported R3F scene uses manual advancement, Three PBR materials and procedural geometry. Drei’s Lightformers bounce a local three-panel studio into a PMREM environment. Three-stdlib composes one finishing pass on medium/high; only high samples a depth texture. A native range input owns the comparison. The configurator, form and scene share one React selection. A global state library would duplicate it.

## Component map

`App` composes the edition and owns private collector state. `content` owns the 36-reference whitelist, edition ledger and canonical USD prices. `motion` surveys document anchors after pin refresh; one scroll-scrubbed scalar feeds `scene/rail`. The R3F canvas is fixed to the viewport for its entire lifetime. Only the projection, camera, light and model change; opaque craft and specification pages interrupt rendering, not world identity. A lost context shows the poster before resetting the renderer. `gearing` remains the sole source of train geometry and phase.

The collector controls use native inputs, SVG for the relative wrist study, Canvas2D for private cards and engraving, and Web Audio for gesture-activated sound. No new runtime library is needed. Build-time reference pages supply query-independent social metadata on plain static hosts. No initials are put in URLs, social metadata or public cards. The native enquiry keeps all information in successful form controls without requiring script.

## Original asset inventory and working budgets

| Asset                                            | Source / rights                                                                 | Delivery budget                                                       |
| ------------------------------------------------ | ------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Watch, exploded train, light studio and shader   | Original generated geometry and GLSL, produced for this project                 | No external model, HDRI or video; lazy scene JS under 3 MB compressed |
| Hero studio plate                                | Original procedural drawing, WebP; self-hosted                                  | ≤180 KB, preloaded and sized                                          |
| Five workshop plates and sectional illustrations | Original procedural geometry / canvas, WebP                                     | ≤150 KB per plate, lazy                                               |
| Wordmark, icons, noise and sound                 | Original drawn paths, generated noise and gesture-activated Web Audio           | ≤16 KB additional artwork; no recorded audio files                    |
| Playfair Display and Geist, Latin                | Fontsource redistribution of SIL Open Font License fonts, license texts shipped | ≤80 KB combined                                                       |
| Application entry                                | React, hydration, layout; motion and scene split separately                     | <250 KB gzip before 3D                                                |

High tier caps DPR at 2, with bloom, vignette, restrained colour separation and dive-only focus falloff. Medium caps at 1.5 with bloom/vignette; low caps at 1 with no post or animated field. Shadow sizes are 1024/512/off; particle counts 80/32/8. Reduce internal resolution before a tier change; require a much longer recovery window and respect the detected ceiling when recovering. `?perf=1` exposes measured intervals and exports a local JSON snapshot. Target <250 KB gzip pre-scene, <3 MB gzip lazy scene, <2.5 s static LCP on throttled 4G, zero CLS. These are budgets, not test results.

No supplied model or frame sequence: the source is the bevelled procedural watch, its normal map, sapphire optics and studio rig. Capture deterministic plates from this same renderer; keep working textures ≤1024². The 36 local OG images are build assets, never loaded into the launch viewport. No decoder, remote HDRI, conversion service or third-party runtime request. USD only: no additional currency was selected.

The five wheels share a 0.029-unit module. Adjacent axes are one sum of pitch radii apart; each follower rotates by `−driverTeeth / followerTeeth` times its driver's angle, with the initial tooth aligned to the next gap. Axial separation never changes this rotational relationship. The train is an illustrative cutaway, not a simulation of barrel torque or escapement impulses.

Hands read the local wall clock; the cage uses seconds divided by 60. The balance uses the continuous sine of a 4 Hz phase, not alternating bright frames. At long frame intervals its angular excursion shrinks, a perceptual stand-in for an undersampled oscillator. The optical crystal uses an IOR of 1.76 and two physical surfaces; its studio-strip refraction and soft dial reflection are approximations, not ray tracing. In the calm configurator the finish proof is photographed at 10:09; the unnumbered reverse photograph is paired with a readable private engraving proof.

Key risks: dynamic imports must never gate the poster or form; keyboard shortcuts must not trap visitors in either pin; GPU loss must reveal a plate before any renderer is rebuilt; no preview may imply an enquiry was transmitted. Original artwork and third-party usage terms are itemized in `credits.md`.

## Reservations and verification

The renderer deliberately imports `@react-three/drei/core/Lightformer.js` from **exactly 9.122.0** (manifest and lockfile). This avoids evaluating drei’s unrelated browser integrations in the local capture studio. Treat a drei upgrade as a path/API change: rebuild, recapture the studio and test all three tiers. Sharp’s public API decodes QA screenshots; there are no Playwright-internal imports.

Normal build/dev writes the prerendered documents to ignored `.generated/`. Vite serves those documents and copies the correct delivery variant into `dist/`. The tracked default HTML files are preview snapshots and change only with an explicit `node tools/prerender.mjs production --snapshot`. `SITE_URL` sets the absolute deployment origin in the static metadata and sitemap. On generic static hosts a query cannot select crawler metadata; share `/edition/HV-01.TI.PT.ON/?ref=HV-01.TI.PT.ON&n=01#configure` instead. Netlify query rewrite rules are included for root links. No query or public asset contains initials.

The default preview demonstrates a waitlist enquiry and affords a downloadable copy. Production can use Netlify Forms on Netlify or an explicitly configured HTTPS form endpoint on another static host. Only an accepted delivery receives the submitted success message. No payment is collected. The remaining allocation is fictional. QA covers keyboard, mobile layout, scroll reversal, generated gearing, all finishes, requests, rendering failure and production payloads. Device and network performance claims require measurements on the stated platforms.
