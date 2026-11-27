# Asset ledger

| Delivered asset | Maker / source | Rights and budget |
| --- | --- | --- |
| Calibre 01 geometry, tooth profiles, GLSL caustics, procedural PBR maps, studio lighting | Original Halden & Voss project artwork; `src/scene/`, `src/art.js` | No third-party model, texture, HDRI or decoder. Dial maps ≤1024²; strap maps 512². Lazy payload budget 3 MB gzip. |
| Hero portrait, movement and dial comparison, five craft plates | Original seeded Canvas drawings, `tools/art.mjs` | Self-hosted WebP. Hero 106,728 bytes; individual remaining plates 36,912–104,448 bytes. No image service or stock photography. |
| Mark, monogram, line icons, grain and mechanical tick | Original SVG paths, noise tile and Web Audio synthesis | No borrowed marks, recordings or licensed samples. |
| Playfair Display, Latin regular and italic | Playfair Display Project Authors, github.com/clauseggers/Playfair-Display, distributed by Fontsource | SIL OFL 1.1, `public/fonts/Playfair-OFL.txt`. 43,740 bytes combined. |
| Geist, Latin regular | Geist Project Authors, github.com/vercel/geist-font, distributed by Fontsource | SIL OFL 1.1, `public/fonts/Geist-OFL.txt`. 12,956 bytes. |
| Runtime libraries | React/React DOM, Three, R3F, drei, three-stdlib and Lenis | MIT; package licenses supplied with dependencies. GSAP/ScrollTrigger uses the GSAP Standard License, gsap.com/standard-license. No external runtime requests. |

The manufacture, its watches, names, viewing notes and allocations are fictional editorial content created for this experience.
