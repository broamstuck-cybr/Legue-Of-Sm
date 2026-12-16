# Geometry before light

Inspect the original, approved 1001 turnaround and the current game close-up before changing shapes. Keep the scarf, face, proportions, crossed coat, boot contact and layered shoulder. An export is a model, not a substitute for the approved design. Don't use lights, bloom, fog or an overlaid image to hide joins.

## Asset contract

- Work in metres, Y up and +Z forward in glTF. The four 1001 sets share a neutral armature and exact translation-only inverse binds. The runtime currently consumes **at most two nonzero influences per vertex**; positive weights must sum to 1. The neutral rig has 26 registered bones, which is not the number consumed by each part. Blender's import adds a display-only bone shape; it is not an exported primitive.
- Make human limb transitions continuous in rest and in the intended poses. Use authored topology for fabric and flesh, clean modular intersections and bevels for plates/wood/stone. Do not replace a solid shoulder by overlapping visible balls or bend the cliff to fake grain. Put fine cracks, pores and fibres in material maps or restrained surface detail. Keep rooted rock silhouettes, contact steps and deliberate erosion.
- Document intentional openings. Hair locks, cloth borders, hems and cards can be open or nested; boot soles and closed metal/finger parts should read closed where exposed. UV/normal splits aren't tears. For shell analysis weld within the same authored piece only when positions, influences and morph deltas agree. Report tiny decorative faces separately from load-bearing panels.
- Do not trade the close-up or approved silhouette for an arbitrary triangle cap. Build any reduced mesh independently and prove matching projected outlines, eyes, hairline, cuffs and full stance at the actual zoom/tier. Stable 60 FPS remains a release target, not a claim of this asset check.

| Current shipped actor surfaces | Triangles |
| --- | ---: |
| Atelier: torso, cowl and sleeves | 18,620 |
| Bracers: plate, wraps and hands | 21,234 |
| Plume: shaped hair | 35,182 |
| Travel: hips, legs, boots and leather | 38,984 |
| 1001 other authored runtime surfaces (face, blade, accessories) | 16,162 |
| **1001 assembled indexed draw** | **130,182** |
| Scarlet Ronin **engine mesh** | 39,138 |
| Fiend **engine mesh** | 12,382 |
| Oni **engine mesh** | 12,682 |

These are measured base mesh triangles, not a total scene count, rigging recommendation, physical density target or GPU budget. Shared animated scarf strips/FX are separate. Measurements matter at actual views and include silhouettes, not just file size. Plume and Travel are the largest authored sets; don't decimate the face to meet someone else's 30k target.

## Deterministic witness (opt in, local, never bundled)

1. **Validate** with `node tools/geometry-gate.cjs` from the project directory. It prints indexed counts, bounds/weights and source assemblies. In a fresh local Blender, `blender -b --factory-startup -Y --offline-mode --python tools/import-geometry.py -- /absolute/ignored/output` imports the actual costume GLBs; it reads the armature and keeps imported topology. Choose a new output directory. The scripts refuse a live editing session or an existing destination. No external downloads. The import's rounded-position edge counts are only an advisory proxy, not morph- or weight-aware seam verification.
2. **Witness the shipped browser.** `node tools/geometry-gate.cjs --native evidence/local/new-geometry-run Legue-Of-Sm.html` runs offline on actual High/WebGL2. It samples three approved-study poses and six paired match ticks: Q entry 0, ordinary contact 41, airborne W 66, earned R 690, guard 993 and Oni 1225. Add `GEOMETRY_RIGHT=1` and a new output folder for mirrored f688. The genuine Q/J route verifies the known timeline and result; do not dress a synthetic pose as a live match.
3. **Read the geometry, not the grade.** `blender -b --factory-startup -Y --offline-mode --python tools/view-geometry.py -- /absolute/native-run /absolute/ignored/plates r-cast:smooth:1001 r-cast:wire:1001 w-lift:smooth:1001` renders matte using the lens and actual GPU vertices, but no in-game materials. Pass the imported blend instead of a capture to get front and three-quarter **outfit** rest views (the game assembles face/blade separately). `python3 tools/geometry-areas.py evidence/local/first-run evidence/local/mirrored-run` compares the posed authored sleeve/cuff area to rest; detached sheets and modeled folds are not skin collisions. Look at both sides, wrist, bent elbow and knee in silhouettes, then compare to direct game pictures and the approved face. For material-only improvements check the underlying geometry didn't move.

The optional probe reads the actual vertex/index uploads, matrix palette and original vertex shader. A separate transform-feedback context exports the post-skinned vertices. Small cross-runtime procedural floating-point drift is measured, not silently called bit-identical; the actor index buffers are checked byte-for-byte and actor kind is part of the key when IDs are reused between waves. The direct beauty PNG is taken in the same call as its draw, before composition clears the buffer, and is checked for blackout. The Blender renders are diagnostics, not screenshots of a second game or proof of an animation engine swap. No proxy geometry or QA code enters the packaged game.
