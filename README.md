# Halden & Voss — Calibre 01 Tourbillon

A static launch edition for a fictional independent watchmaker in Le Sentier. One hand-wound calibre, 88 numbered pieces, 36 case/dial/strap references. The site starts with a complete illustrated catalogue; motion and the procedural watch are enhancements. No external image service, HDRI, analytics or payment SDK.

## Run and build

Use Node 22.12 or newer and npm. From this directory:

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Publish `dist/` at the site root. Vite prints the local URL. The build regenerates `index.html` and `public/enquiry.html` from React before bundling. The 3D chunk is intentionally separate; the raw-chunk-size advisory is not a measure of initial JS transfer.

## Reservation delivery

- **Local preview:** email and selections stay in the page. The visitor can download their chosen reference, price and enquiry details as plain text. A preview never reports a delivered enquiry or takes payment.
- **Netlify:** enable form detection in the site's Forms settings before deploying. `netlify.toml` selects the live build. The script-free enquiry sheet declares `atelier-request` for Netlify's HTML scanner; the main experience posts the corresponding URL-encoded fields. Set the notification recipient in Netlify. Test both forms on the deployed domain.
- **Vercel or another static host:** build with `VITE_REQUEST_ENDPOINT` set to your intake service's HTTPS URL. It must accept URL-encoded POSTs (`form-name`, `email`, `intent`, `configuration`, `reference`, `price`, `viewing`), allow the launch origin if cross-origin, and return a non-2xx status for rejected requests. For native HTML submissions, return a human-readable confirmation or redirect. `VITE_*` values are public: never put a secret in them.
- **No JavaScript:** `enquiry.html` offers every reference and private-viewing preference. In a live build it submits natively; in preview visitors can print it or save it to PDF. The native reference option includes finish, code and price together. Revalidate prices on a real intake service; these are client-side quotes, not a payment authorization.

The allocation number and testimonials are fictional. No inventory service, payment collection or email delivery is implied by the preview.

## Tour and controls

Scroll through the sapphire at six o’clock, or use the four numbered chapter buttons. In the craft gallery use the arrows, a native touch swipe, or the left/right keys with the gallery focused. The configurator uses native radio groups. The comparison accepts pointer drag and native range keys. Sound starts only after activation. **Motion off** selects the illustrated edition for the session; a system reduced-motion preference takes precedence. The renderer's quality/FPS readout is development-only.

## Verification and artwork

```sh
npx playwright install --with-deps chromium firefox webkit
npm run qa
node tools/qa-stages.mjs http://localhost:4173
node tools/qa-dev.mjs
npm run art
```

`npm run qa` builds isolated preview and Netlify variants in `.qa/`, serves them on temporary loopback ports, and runs interaction, fallback, accessibility, graphics and scroll checks. The separate pose audit takes the URL of a running preview; it writes three viewport series and samples actual hero-background pixels behind text. `npm run art` regenerates the local artwork; rebuilding the site does **not** require a browser. See `docs/qa.md` for measured results and outstanding device work.

## File tree

```text
docs/
  direction.md          Design brief, §8 storyboard and motion tokens
  technical-plan.md     Architecture, gearing, budgets and quality policy
  credits.md            Artwork provenance and bundled font licenses
  qa.md                 Checks run, measurements, failures and exclusions
public/
  art/                  Hero, five craft plates, front/back plates, grain
  fonts/                Three local WOFF2 files and both OFL notices
  enquiry.css           Printable sheet styles
  enquiry.html          Generated native form / preview worksheet
  mark.svg              Manufacture monogram
src/
  App.tsx               Semantic edition, configuration and requests
  EnquirySheet.tsx      Script-free enquiry document
  art.js                Seeded drawing and configurable poster
  content.ts            Product data, editorial copy and reference pricing
  main.tsx              Hydration and static recovery boundary
  motion.ts             GSAP choreography, Lenis, pin/cursor lifecycle
  render.tsx            Prerender entry points
  requests.ts           Build-time delivery policy
  style.css             Typography, layout and media variants
  scene/
    WatchScene.tsx      Render clock, camera, shader, lighting and tiers
    gearing.ts          Pitch radii, bearings, tooth phases and ratios
    model.ts            Watch construction, finishes and disposal
tools/
  art.mjs               Regenerate the procedural artwork
  prerender.mjs         Generate the two HTML documents
  qa-build.mjs          Prepare isolated production fixtures
  qa-dev.mjs            Development panel and history restoration
  qa.mjs                Browser, accessibility, resource and delivery tests
  qa-stages.mjs         Chapter poses, sampled contrast and gallery sizing
  scroll-audit.mjs      Bundled scroll-audit harness
index.html              Generated launch document
shell.html              Static head, preloads and bounded intro guard
netlify.toml            Static deployment settings
package.json            Scripts and exact runtime dependency versions
package-lock.json       Reproducible dependency resolution
tsconfig.json           Strict TypeScript checks
dist/                   Production output (generated)
.qa/                    Local evidence, screenshots and fixtures (ignored)
```
