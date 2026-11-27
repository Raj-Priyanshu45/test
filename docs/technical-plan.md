# Technical plan

React 18 and TypeScript own semantic content, form and configuration state. A Vite SSR build step pre-renders the same React tree into distributable HTML; the client hydrates it. GSAP and ScrollTrigger own DOM choreography. Lenis connects desktop wheel input to the GSAP ticker; touch remains native. One lazily imported R3F scene uses manual advancement, Three PBR materials and procedural geometry. Drei’s Lightformers bounce a local three-panel studio into a PMREM environment. Three-stdlib supplies a high-tier four-tap highlight pass. A native range input owns the comparison. The configurator, form and scene share one React selection. A global state library would duplicate it.

## Component map

`App` composes the edition, movement, craft, configurator, specifications, workshop notes and reservation. `content` holds configuration and movement data. `art` shares drawing code across dial, gallery and fallback views. `motion` binds scroll chapters and the render ticker. `scene` owns model geometry, environment, shader, render targets and disposal. A single canvas is positioned within the active hero, movement or configurator art window. `tools` contains prerender, reproducible plate generation and browser checks.

## Original asset inventory and working budgets

| Asset                                            | Source / rights                                                                 | Delivery budget                                                       |
| ------------------------------------------------ | ------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Watch, exploded train, light studio and shader   | Original generated geometry and GLSL, produced for this project                 | No external model, HDRI or video; lazy scene JS under 3 MB compressed |
| Hero studio plate                                | Original procedural drawing, WebP; self-hosted                                  | ≤180 KB, preloaded and sized                                          |
| Five workshop plates and sectional illustrations | Original procedural geometry / canvas, WebP                                     | ≤150 KB per plate, lazy                                               |
| Wordmark, icons, noise and sound                 | Original drawn paths, generated noise and gesture-activated Web Audio           | ≤16 KB additional artwork; no recorded audio files                    |
| Playfair Display and Geist, Latin                | Fontsource redistribution of SIL Open Font License fonts, license texts shipped | ≤80 KB combined                                                       |
| Application entry                                | React, hydration, layout; motion and scene split separately                     | <250 KB gzip before 3D                                                |

High tier caps DPR at 2, adds a small highlight bloom, soft shadows and 80 dust motes. Medium caps at 1.5 with simple shadows, 32 motes and direct rendering. Low caps at 1, removes shadows and keeps 8 motes. Runtime frame samples lower the tier after sustained load. Reduced motion, Save-Data and WebGL failure use plates. DOM controls and the request summary work in either presentation. Quality/FPS are visible in development.

The five wheels share a 0.029-unit module. Adjacent axes are one sum of pitch radii apart; each follower rotates by `−driverTeeth / followerTeeth` times its driver's angle, with the initial tooth aligned to the next gap. Axial separation never changes this rotational relationship. The train is an illustrative cutaway, not a simulation of barrel torque or escapement impulses.

Key risks: dynamic imports must never gate the poster or form; keyboard shortcuts must not trap visitors in either pin; GPU loss must reveal a plate before any renderer is rebuilt; no preview may imply an enquiry was transmitted. Original artwork and third-party usage terms are itemized in `credits.md`.

## Reservations and verification

The default preview demonstrates a waitlist enquiry and affords a downloadable copy. Production can use Netlify Forms on Netlify or an explicitly configured HTTPS form endpoint on another static host. Only an accepted delivery receives the submitted success message. No payment is collected. The remaining allocation is fictional. QA covers keyboard, mobile layout, scroll reversal, generated gearing, all finishes, requests, rendering failure and production payloads. Device and network performance claims require measurements on the stated platforms.
