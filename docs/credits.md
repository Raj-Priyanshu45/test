# Asset ledger

| Delivered asset | Maker / source | Rights and budget |
| --- | --- | --- |
| Calibre 01 geometry, tooth profiles, GLSL caustics, procedural PBR maps, studio lighting | Original Halden & Voss project artwork; `src/scene/`, `src/art.js` | No third-party model, texture, HDRI or decoder. Dial maps ≤1024²; strap maps 512². Lazy payload budget 3 MB gzip. |
| Five craft plates and grain | Original seeded Canvas drawings, `tools/art.mjs` | Self-hosted WebP/PNG. No image service or stock photography. The watch proofs come from the separate 3D studio capture. |
| Mark, monogram, line icons, grain and mechanical tick | Original SVG paths, noise tile and Web Audio synthesis | No borrowed marks, recordings or licensed samples. |
| Playfair Display, Latin regular and italic | Playfair Display Project Authors, github.com/clauseggers/Playfair-Display, distributed by Fontsource | SIL OFL 1.1, `public/fonts/Playfair-OFL.txt`. 43,740 bytes combined. |
| Geist, Latin regular | Geist Project Authors, github.com/vercel/geist-font, distributed by Fontsource | SIL OFL 1.1, `public/fonts/Geist-OFL.txt`. 12,956 bytes. |
| Runtime libraries | React/React DOM, Three, R3F, drei, three-stdlib and Lenis | MIT; package licenses supplied with dependencies. GSAP/ScrollTrigger uses the GSAP Standard License, gsap.com/standard-license. No external runtime requests. |
| Turned bezel profile, bevelled lug mesh, guilloché normal, optical sapphire shader, floor reflection, engraved texture and studio plates (four poses and 36 finishes) | Original project geometry, shaders, procedural texture and renderer capture, `tools/capture-plates.mjs` | Project-original artwork; no external GLB, HDRI, photo or decoder. Only the selected proof is fetched. |
| Orthographic wrist silhouette, scale drawing, confirmation, layered balance/ratchet/UI sounds | Original SVG geometry and Web Audio synthesis | Project-original; no likenesses or recorded samples. |
| Nine unnumbered reverse plates | Same project-owned studio, captured for each case/strap pair | No baked-in personal letters or conflicting serial number. The private proof supplies the selected inscription. |
| Anonymous PNG configuration cards and 36 social JPEGs | Local watch proofs, type and original layout; `tools/social.mjs` | Original compositions; downloaded cards use the bundled OFL typefaces, build typography uses the system serif/sans. |
| Depth, caustic and finishing passes | Original GLSL; three-stdlib composer (MIT) | No LUTs, external maps or shader artwork. |
| Build-time image processing and headline splitting | sharp (Apache-2.0), libvips (LGPL-2.1-or-later), GSAP SplitText (GSAP Standard License) | Image processing is development/build-only. SplitText is bundled locally. |
| Review screenshots and contact sheets | Local Playwright captures of the project’s own geometry, copy and OFL typefaces | Project-generated QA evidence; never requested by the launch page. |
| `study-craft.webp`, `study-flank.webp`, `study-wrist.webp` | Original local renders of the procedural Calibre 01 at rail 2.25, 3.32 and 3.62 | Same project artwork and studio as the launch plates; no third-party mesh, CAD data or photography. |

The manufacture, its watches, names, workshop notes and allocations are fictional editorial content. There are no reviews, ratings or third-party endorsements.
