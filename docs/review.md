# Calibre 01 · frame review

**Status: independent visual review outstanding.** The historical grades below were assigned by the model that made the changes, on low-tier software renders of an earlier build. They are a defect backlog, not evidence of quality or acceptance. Do not average the grades or carry them forward onto the current layout.

For a fresh review use `npm run review -- proof` and the unscored frames in `.qa/review/proof/`; start with the images, not the old scores. On a physical GPU, also scroll forwards and backwards at reading speed. Ask a reviewer other than the implementer to record the device, renderer, scene, viewport and an observable problem or **no issue observed** for each of these tasks:

| Check | What to inspect | Independent result |
|---|---|---|
| Follow the watch | Point to the same case through the last craft plate, configurator, dossier and wrist. Note any apparent cut or collision. | Open |
| Read under glare | Read the entire phone dive caption and the allocation note at peak reflection; check live high-tier focus and text at 200% zoom. | Open |
| Find and operate the crown | Without coaching, wind from the knurls, lift and repeat. Check the gauge and firm stop, then try the keyboard alternative. | Open |
| Judge the material | Compare DLC rim, gold bevel, strap join and back engraving on a calibrated display. Distinguish a procedural approximation from a finish defect. | Open |

## Historical issue scores

Three production capture rounds, each with 12 scroll/interaction poses at three viewport sizes. `.qa/review/{before,after,final}/` contains native-resolution WebP copies, three contact sheets per round, and pose manifests. The original lossless PNGs remain alongside them locally; only the compact copies are included in the repository. These are live Chromium/SwiftShader frames, not the poster studio or a mock. The clock runs during capture. No DOM visibility assertion was used as a visual score.

The six digits in each grade are **focal clarity / depth and light / type legibility / spacing / plausible motion state / freedom from cheap-looking artifacts**, each from 0 (broken) to 5 (strong). Each cell reads **before → after → final**. `=` repeats the previous grade. These are editorial judgments from comparing raster compositions, luminance reductions, detail crops and the sequence, not measured accessibility grades or a human art director’s approval.

| Pose | 1440 × 900 | 1024 × 768 | 390 × 844 |
|---|---|---|---|
| Frontispiece | 545545 → = → = | 545445 → = → = | 445445 → = → 445545 |
| Sapphire dive | 443444 → = → 445444 | 443444 → = → 444444 | 332433 → 433443 → 444444 |
| Escapement | 443444 → = → 445444 | 443444 → = → 444444 | 332433 → 433443 → 444444 |
| Balance | 434544 → 445544 → = | 434444 → 444444 → = | 434444 → 444444 → = |
| Tourbillon | 434544 → 455544 → = | 434444 → 455444 → = | 434444 → 444444 → = |
| Power reserve | 445544 → = → = | 445444 → = → = | 444444 → = → = |
| Titanium | 545545 → = → = | 545445 → = → = | 445444 → = → = |
| Rose gold | 545545 → = → = | 545445 → = → = | 445444 → = → = |
| Black DLC | 445545 → = → = | 445445 → = → = | 444444 → = → = |
| Engraved back | 324443 → 455545 → = | 324443 → 454445 → = | 323443 → 444444 → = |
| Wrist study | 545545 → = → = | 545445 → = → = | 544444 → 545444 → = |
| Allocation | 335344 → 445545 → = | 335344 → 445445 → = | 335344 → 445444 → = |

Round one showed the exhibition back falling into the strap shadow, overlapping dial/train layers around the cage, a ledger watch competing with copy, and a bright macro surface behind the phone caption. Round two adds rear strip lighting, a chamfered back bridge, a closer reverse pose, lateral dial clearance, a registered space for the ledger watch, and physically calibrated wrist drawing sizing. The second phone dive still showed glare: the general scrim selector had higher specificity than the phone treatment. Round three corrects it. No high-tier optical pass is represented by the software low-tier contact sheets.

The aperture intentionally fills and crosses the frame; these are not twelve catalogue packshots. DLC reads principally by its rim, and the phone does not show all finish controls at the same time as the dial. Inspect the full PNGs on a calibrated display before signing off the material colour, engraving at arm’s length, and real-device scrolling.
