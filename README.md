# Halden & Voss — Calibre 01 Tourbillon

A fictional independent manufacture, one hand-wound calibre, 88 numbered pieces. The default titanium reference is US$38,000. No deposit is collected. This edition upgrades the existing React/TypeScript site: the printed catalogue, server-rendered enquiry, hydration boundary and generated gear train remain in place.

## Run and build

Node 22.12+ and npm:

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Publish `dist/` at the site root. Set `SITE_URL` to the real HTTPS origin **before building**; the default `https://halden-voss.example` is deliberately not a production canonical. No browser or GPU is needed for a normal build. Vite’s uncompressed 500 kB chunk advisory refers to the lazy renderer, not initial JS transfer.

## Collector controls

- Follow the sapphire dive or choose a numbered chapter. In the fourth chapter, stroke the knurled crown upwards and lift to take another turn. The equivalent gauge takes a click, drag, arrow keys or Enter/Space; it stops at 72 hours. The four captions remain ordinary articles in the still edition.
- Choose any of 36 finishes, an available number, and up to three engraving letters. Flip the watch to see its exhibition back. Engraving has no surcharge. The 25 disabled numbers belong to a fictional ledger, not a live inventory service.
- Shared links restore the finish and number. Neither shared links, public social images nor downloadable PNG cards carry initials or an email. The **private** request download and printable enquiry do carry the inscription.
- The wrist study uses a common millimetre coordinate system. Calibrate it against the short edge of a standard payment card for physical size; display pixels alone cannot establish real-world scale. Its elliptical wrist profile is an approximation, not a fitting guarantee.
- Sound is off until a gesture. Tilt is opt-in on eligible touch devices. System reduced motion takes precedence over the session motion switch. The quiet edition shows 10:09 and needs no GPU. Add `?perf=1` for active-frame statistics, supported heap/long-task counters, tier history and a JSON download.

## Distribution and enquiries

**Preview:** the visitor prepares a download, not a delivered order. **Netlify:** enable Forms detection and notifications; `netlify.toml` selects the live build. **Other static hosts:** set `VITE_REQUEST_ENDPOINT` to an intake service you control. It must accept URL-encoded POSTs and return a non-2xx status for rejection; a native submission also needs a readable confirmation. Prefer a same-origin endpoint. Never put credentials in `VITE_*` variables.

Fields are `form-name`, `configuration`, `reference`, `piece`, `initials`, `price`, `currency` (USD), `email`, `intent` and `viewing`. The private reference includes the number and optional initials. An HTTPS service must independently validate the configuration, quoted price and allocation before processing a real request. No payment, inventory lock or real email service is included. Without JS, the native form still sends the finish/reference/price together in the selected `configuration` option and the number and letters in separate controls.

The build writes 36 social JPEGs to `public/og/`, plus 36 static HTML entries under `dist/edition/`. Share uses these paths, so unfurling does not depend on a crawler executing JavaScript. Static servers cannot choose HTML metadata by a query alone. Netlify query rewrites are provided; on other hosts use the path-based link. Verify unfurling and delivery on the actual deployment.

## Regenerate and verify

```sh
npx playwright install --with-deps chromium firefox webkit
npm run art                  # five workshop plates and grain
npm run art:watch            # live-model studio proofs, deterministic 10:09
npm run build
npm run qa                   # isolated preview + hosted fixtures, original + collector suites
node tools/qa-stages.mjs     # real-pixel contrast, three widths, chapters, reload, gallery
QA_CHANNEL=chrome QA_HEADED=1 npm run qa:hardware  # on a GPU desktop; no software fallback
node tools/qa-dev.mjs        # development readout and history restoration
npm run review -- final      # 12 production frames at each of three sizes
npm run review -- proof      # current unscored frames, including Craft and dossier; leaves historical scores alone
```

The browser tools open temporary loopback servers. Run the graphics suites sequentially on software rendering. Set `PLAYWRIGHT_BROWSERS_PATH` and host library paths if using a nonstandard browser installation. The development server renders fresh page and sheet markup. Normal builds use `.generated/`; neither dev nor build overwrites the tracked preview HTML snapshots. To intentionally refresh those snapshots only: `node tools/prerender.mjs production --snapshot` (with preview delivery settings).

## File tree and changed files

```text
.gitignore                          Ignored generated documents, images and QA evidence
package.json, package-lock.json      Scripts; exact build-time sharp dependency
vite.config.ts                      SSR documents, build distribution, development sheet
shell.html, index.html               Source shell and complete preview snapshot
docs/
  credits.md, direction.md           Rights ledger; §8 choreography, camera and motion tokens
  technical-plan.md                  Architecture, budgets, tier policy, hosting details
  review.md, qa.md                   Per-pose scored table; measured results and exclusions
public/
  404.html, site.webmanifest         Static distribution metadata and missing-folio page
  enquiry.html                      Complete native preview snapshot
  art/{hero,front,back,movement}.webp
  art/study-{craft,flank,wrist}.webp   Three static proofs for the live folio margin
  art/finishes/                     36 dial-side studio proofs (case × dial × strap)
  art/reverse/                      9 unnumbered case/strap backs for the private still proof
  og/                               36 build-generated, anonymous reference images
src/
  App.tsx, EnquirySheet.tsx          Collector state, native controls, receipts and delivery
  main.tsx, content.ts               Hydration, reference whitelist, editorial bench notes
  collector.tsx, perf.tsx            Engraving, winding, wrist, sharing, tilt, local telemetry
  motion.ts, style.css               One scroll driver, accessible split type, layouts and scrims
  scene/
    WatchScene.tsx, model.ts         Fixed world, studio, procedural watch and resource disposal
    rail.ts, time.ts, quality.ts     Camera stops, wall-clock angles, resolution/tier governor
    crownGrip.ts                    Projected 3D winding target and mesh hit test
    atmosphere.ts, optics.ts        Caustic field, depth-aware finish and disposal
    gearing.ts                      Existing unmodified source of tooth pitch, phase and ratios
tools/
  art.mjs, capture-plates.mjs, studio.tsx
  document.mjs, prerender.mjs, metadata.mjs, social.mjs
  qa-build.mjs, qa.mjs, qa-stages.mjs, qa-collector.mjs, review.mjs
  qa-dev.mjs, scroll-audit.mjs       Existing development and scroll checks, retained
  qa-hardware.mjs                   Hardware-only identification and high-focus dive sampling
.generated/                         Build intermediates (ignored)
dist/                               Deployment, including sitemap.xml, robots.txt, _redirects
.qa/review/{before,after,final}/     Native screenshots, contact sheets, pose manifests
.qa/review/scores.md                Historical self-scores; not independent acceptance
.qa/review/proof/                   Unscored multi-size handoff for independent review
```

`docs/review.md` lists independent art-direction tasks. `docs/qa.md` separates laboratory measurements from physical-device, accessibility and deployment checks still needed before launch. The desktop hardware gate requires an identifiable non-software renderer, at least 60 actual high-tier dive samples, and a p95 interval ≤20 ms. Its `.qa/hardware.json` records a blocker instead of a time when WebGL2 is unavailable. This short test is not a sustained M1 or phone benchmark.
