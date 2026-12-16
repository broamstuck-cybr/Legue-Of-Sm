# Legue Of Sm — Visual critic log

## 2026-12-15 / initial overnight intake — REWORK

Baseline visual 068b990, active checkpoint ad74b51 (documentation/RAF harness). Actually inspected packaged canvas proofs at evidence/local/review-gfLaIy/{portrait,basin,depth,narrow,slash}.png; paired manifest SHA-256 ecabdf84d49c2c9140fd46bd6f6b9770e275eb2e857f0c6bddfec3610ecf0646 matches frozen ad74b51 package. Audit supplied baseline 35 tests, 612 frames sampled by the authored 20.4 s landscape clock. 1001 v2 MP4 is from earlier ed60122 and is a separate character study, not landscape proof and not real-time performance. Capture mode ≠ gameplay RAF.

| Axis | 0–100 | Actual finding | Next falsifier |
|---|---:|---|---|
| Silhouette & proportions | 76 | 1001's tied hair/scarf and layered shoulder read; sharp little hair edges and near shoulder crowd face/neckline, sampled head lighting can feel molded. Still doesn't approve side, back or motion. | Five fixed key-angle tests plus side and front 3/4 + rear. Inspect eye clarity and wardrobe separation at live pace, test grounded foot contact. Change one variable at a time. |
| Micro-surface & filigree | 70 | Basin has tangible chipped lip, water rings and seams but lip looks planar/too uniform at grazing angle; floor glare displaces grain detail. Torso seams read inconsistently. | Same-lens height/normal/roughness A/B; gritty dry high points, damp edge and pooled low points. Keep true silhouette/relief and isolate reflection. |
| Lighting & reflections | 76 | Valley layers, bridge/bell hierarchy and waterfall continuity read from available still; green/grey values bunch beyond ledge, stark near-black mirror edges and some bright spots flatten material. | Same FOV/exposure wet/shaft toggles, matched basin and valley; stabilize highlight source and fog separation without bloom as camouflage. Record actual RGBA16F and fallback separately. |
| Combat feel & VFX | 68 | Slash shape reads and follows sword angle, but luminous cyan masks hands/torso at impact. One pose photo doesn't prove cue timing, response or R. | Frame strips from anticipation/contact/recovery and special R sequence. Tune smaller bright core and bounded shake while preserving feedback; show wet-floor trail reflection without fake light leaks. |
| UI craft | Unscored | Narrow still actually shows environment, not visible HUD readiness. No fresh all-six matched evidence. | Capture 1280×720 and 375×667 with readable Vietnamese UI, contrast, action hints, actual modal focus/keyboard/touch and no overlap. Unscored vetoes. |
| 60 FPS stability | 50 | Real Intel Auto/WebGL2 1280×720 normal loop: 49.73 FPS lobby, 54.78 battle, p95 ≈33 ms. Failed 60/16.67 ms target; Balanced and multi-device not measured here. | Two repeatable same-machine tests, time pass budgets and hitches. Score floor(min(100, 100*lower FPS/60, 100*16.67/worst p95)). Fixed captures don't qualify. |

These are provisional critical scores attached to the observed package, not universal game ratings. Any axis below 90 or missing evidence = rework. Never promote a missing shot, browser compatibility, frame metric or capture to a pass.

### More evidence and limits

- Browser 148.0.7778.179: WebGL2 High Intel ANGLE Vulkan, 1280×720 internal and output, RGBA16F/depth24 GEQUAL/clear 0; linear frame peak 3.98828125 and 3,570 samples >1. Native Ultra canvas fixture Intel Gen12LP, 1728×972 internal→1280×720 output, RGBA16F/depth32float greater-equal/clear 0. 26 High/34 Ultra draw-counter samples are not true frame-loop budgets. Native present on physical display, dynamic UHD and other devices need separate proof. A fallback smoke reported Cinema; no HDR display output claim.
- Motion scout found hard hip-height clamp at ~1.054 s. Initial scratch gait variant showed hip 55.4→25.6 and stop knee 79.9→19.7 m/s²; high-rate scratch experiment at 240 Hz showed hip 251→29.1 and settle knee 186→22.3 m/s², not same protocol or integrated. Gate at 30/60/120/240 Hz: hip ≤30.5, mid-gait right knee ≤55, stop knee ≤25 m/s², preserve sole contact and footfall/audio time marks .415/.915/1.385/1.872/2.282 s. Thumb-to-scarf ~9 cm miss belongs to next main 1001 pass and should remain visual/positional gate, not a fixed claim.
- Audio: isolated 20.4 s world-first graph measured -34.7 LUFS/-19.9 dBTP; two memory cues, browser silence pre-gesture, mute gain 0 and isolated tail after skip. Do not attribute those exact measurements to final full-video mix until verified.

### Required next evidence matrix

1. Lobby hero macro and body frame (eyes, cloth, contact), front 3/4 and rear companion.
2. Wide valley (near-mid-far layers, bridge, crest, water landing).
3. Grazing floor (fixed exposure and lens, dry/satin/puddle, reflection and shafts A/B).
4. Mid-combo and three poses (windup, exact hit, settle), motion not inference from one still.
5. Actual R ultimate cinematic, exact timings/help and recovery/input return.
6. Wide + mobile-size **HUD visible** including settings and paused focus. No physical mobile claims without device testing.

Archive shot/frame time, camera, package SHA, browser/backend, quality/effective features, viewport and output sizes, proof fidelity and hashes. Recheck all six plus actual frame loop before release milestone review. Rework highest-risk art flaw and missing performance stability first; no speculative new zones/hero roster in place of creative polish.

### 2026-12-15 • 1001-01 / stance contact

**Gait subgate passed, release still REWORK.** Package 8ae1319d vs ecabdf84, same clock and camera, 1024×576. Actual 60 Hz step (not RAF): 162 High WebGL 2 frames each; 34 Ultra WebGPU frames each including contiguous f58–70 and f112–128. No JS/renderer errors. All 392 JPEGs decoded and hash-checked; draw count 34. The support ankle rolls without a flinch at 1.92 s and both feet hold after the stop. The torso now rides over the planted side instead of shifting onto the swinging boot. No change to the scenery-only opening. Keep baseline scores until a full review.

- Position second differences in m/s² at 60 Hz: peak mid-stride hip 55.38 → 8.66, right knee 166.42 → 38.76; settling right knee 79.90 → 14.44. Peak settling left shoe rotation 152.78 → 149.54°/s. Fixed travel, contact timestamps and sound cues. Motion now checked across 30, 60, 120 and 240 Hz.
- Independent whole-skin sweep: 80,281,786 edge samples, no strain outliers outside [0.5,1.5]; model minimum sole 3.000005–3.000006 mm. Test suite 36/36 and both packaged render paths verified. Original optical diagnostic still shows waxy fill, eyelids lose definition at grazing angles and the apparent hand-to-cowl adjustment misses by roughly 9 cm. No fresh live FPS claim from these captures.

### 2026-12-15 • 1001-02 / hand-to-cowl contact

**Candidate 9e9234f2 rejected, 9eb3e4ce retested.** The apparent adjustment missed the cloth by ~90 mm. In the rebuilt study the relaxed hand brushes a specific front fold. At 60 Hz the thumb-to-fabric distance stayed 1.50–1.64 mm over 10 frames, palm at least 13.2 mm away. The authored Blender warp pulls 4.54 mm then releases. Vertex-to-triangle checks are not a whole-character collision claim.

A six-angle macro at 37 cm exposed a dark diamond in the blue silk. The sample at (421,200) mapped to an original bodice vertex, not a sleeve. A targeted shoulder dart moved that crossing from 1.72 mm ahead of the cowl to 5.75 mm behind. Repeated six matched lenses on both native backends after the fix. Full skin regression: 86,908,930 edge samples without outliers, combined drape and rig. The opening remains environment-only. Next: fingertips/nails are too tubular and the upper lash almost disappears on the blink; overall status REWORK.

**Contact subgate passed.** Independent review of the corrected candidate checked the same 30 close rays at nine times from 4.400–4.917 s. All 270 hit the blue cowl first, with 5.532–7.303 mm clearance. The matched 57 High and 18 Ultra packaged samples retain the same lens and motion, including release. This is a brush, not a clasp.

### 2026-12-15 • 1001-03 / fingertips and shoulder detail

**Candidate b1449145.** The four exposed fingers had flat ends and leaf-like raised nails. The new mesh gives each an independent taper, curl and pad. One viewing angle exposed a pinprick of blue through the thumb. The subsequent pass closes both boundaries of each bare shell, including the thumb. All ten pass edge orientation and exact weld checks. The left thumb and palm clearances stay unchanged. The four other pads stay at least 40.05 mm away from the moving fabric.

Only the upper right blackened plate carries warm twin grooves. In the six-view material comparison the dark back and lower plates stayed unengraved; the fixture remained at 32 draws. Six hand views ran on each renderer, then 29 High and 15 Ultra frames in the package. All 38 common timestamps against the previous package have matching views and body poses. Packaged verification passed including the seven world/portrait/action views. The four garment GLBs total 112,242 triangles, up 3,728 from the prior checkpoint. This is not the whole character budget and no frame-time gain is implied.

**Hand and upper-plate subgate passed.** Independent review found 32 shared nail/skin border edges per remodeled tip. Thumb pixel (345,328) no longer reveals a pinhole in either renderer. The thumb and gripping-hand nails themselves are the earlier, separate nail geometry. No approval of facial motion or overall package quality.

### 2026-12-15 • 1001-04 / a glance before the smile

**Portrait candidate 55c2eb2e.** At 6.70 s the earlier upper lash had shrunk to a nearly invisible line. It now retains thickness during a real blink. From 6.95 to 7.40 s the two irises shift together from +1.741 to −2.091 mm in the resting skull coordinates. The one-corner movement follows the eye lock, reaches its peak near 7.8 s, then releases before the standing shot. Exposure is not keyed to this performance.

The first four-level light field flattened the nose in bright fill. Rejected that result; retained key-relative contours but restored normal response on the projecting cheek, central tip and lip. Thirteen fixed-light diagnostic views, including one Scarlet control, ran on each renderer. Mean absolute RGB delta across renderers was 1.25–1.59 code values per image (different sampling resolutions). The Scarlet control at the same WebGL 2 settings remained byte-identical to the earlier control. Soft front fill and saturated turquoise in the shadow side remain polish risks; no studio-quality equivalence claimed.

Packaged 1280 × 720, fixed 60 Hz simulation: 215 High and 39 Ultra readbacks. The camera, time and articulated pose matched all 61 + 39 paired pre-change samples. Across the gaze shot, the largest axial lens-uniform error against the animated corneal datum was 0.000116 mm and largest frame-to-frame change was 10.022 mm. This checks a lens calculation, not retinal acuity or native frame rate. The extra Settings proof caught a lens loss on the final frame of an unrelated lobby transition. The repair retains the destination focus and aperture including while paused. All 204 common study samples before and after the transition fix have identical encoded frame hashes and metadata.

Using the actual slider from −0.4 to +0.4 EV raised mean display-referred luma from 50.29 to 74.43 on High GL and 50.57 to 74.67 on Ultra. The emitted PNGs at +0.4 EV match with the panel open and closed on both backends (scene readback, not the HTML overlay). The 42 tests and 13-view package smoke pass, including a forced fallback.

**Eye and optics subgate passed.** Independent replay of the study reached the lobby at f744, then opened the live Settings panel immediately. Both modes held aperture 0.18 and axial focus 5.04532 m. The same user slider and Escape path retained the brighter frame. No vote on the full game or a measured 60 FPS target.

### 2026-12-15 • Controls 01 / the two thumbs

Before and after, a new disposable touch browser navigated from Skip to the lobby, opened Settings, switched to Controls, closed it, entered the fight and used the in-game stick, held attack, tapped Q, paused and resumed. The new 375 × 667 header keeps 7.5 CSS pixels between vitals and tools, occupies the top 74.3 pixels rather than 114 and labels the two different resources. The eight thumb targets at this size all measure at least 44 px. The actual pad produces an x displacement of 1.0725 m after release, then remains still. The held strike reaches attack2 before Q. Focus follows the primary lobby action, then the Settings and pause openers on their respective returns. 320 × 568 and 667 × 375 passed the same touch route. The smallest landscape targets measure 41 px; a physical phone and large-font scaling are not verified.

Independent comparison of the 1280 × 720 attack2 and heavy attack frames shows matching scene pixels. Real J plus timed Q/W/E/R earns two ultimates and defeats the gatekeeper at 106 HP. Per-frame simulation digest bddf275db9e0420b4827cecfc6bf378ac436efdd90c5380c64fd956b19c7f713 is unchanged. This is a deterministic visual test, not measured play speed.

**Scoped HUD pass. Overall rework.** At y626→627 below the thumb pad, an exposed edge still creates a 63/255 luma step after composition. This is present in the actual floor, not a control color. Do not hide it behind a larger control. The R cast still has no own camera. Heavy impact whites and diagonal R trails deserve a separate readability test.

### 2026-12-15 • Pace 01 / native RAF, Balanced

Single Intel RPL-U via desktop Chromium 148 ANGLE Vulkan, 1280 × 720 output, 1152 × 648 internal, 518 × 292 mirror and 1536-square shadows. Balanced on 351218f averaged 31.28 FPS at the lobby stage (378 frames in 12.08 s) and 32.32 while fighting (974 frames in 30.13 s across two attempts). Respective samples over 16.7 ms: 93.12% and 86.96%. Both intervals measured p50 / p95 / p99 of 33.3 / 33.4 / 50 ms. Seven lobby frames and 23 battle frames reached at least 50 ms. No visibility loss or frame over 100 ms. JS heap reported ~167 MB at all four boundaries, a coarse browser observation rather than a VRAM result.

**Rework.** Do not average this with the older Auto reference or infer a compositor cause from GPU timer deltas. Separate prior introduction probes reported little benefit switching off reflections and much larger opaque time than shafts. Preserve the visual settings until an isolated, repeated trial supports a tradeoff.

### 2026-12-15 • Vạn Ảnh: keep the grip, show the answer
- A tight first draft exposed the wrong side of a nearby guard; the first narrow shot then cropped the lifted hand, especially on an otherwise legal last-beat turnaround. Testing just the eyes had missed that target. The stroke also erased plate joints with a broad flash.
- The revised short push separates the scarf and eyes from the foliage; a half-body composition replaces the narrow hard crop. An off-hand guard crosses the brow for a beat, but the held hilt and first struck chest remain in frame in the test routes. At the first actual strike the lower, wider view shows who took the blow. No loss of controls. Reduced motion uses normal tracking throughout.
- Independent check of six WebGL 2 manifests, 198 samples. Same-camera wide correction from the fourth draft brought whole-frame pixels above display luma 243/255 down from 556 to 320 on the first strike and 467 to 263 on the second wave of R (boss encounter). A display-space diagnostic only; individual plate seams visible again on the boss shoulder and knee count more than the aggregate.
- Verdict: scoped insert and impact treatment cleared. Still rework: the bright gap under the phone thumb pad is actual stage geometry. This evaluation does not support a 60 FPS claim.

### 2026-12-15 • The shadow under the thumb pad was an opening
- Old package: the face of a box terminated at the same screen line as the controls. Hiding the border under a UI gradient would have hidden geometry in other camera angles. The first stair correction covered the default phone but failed a projected ray during a near-edge cast. A foundation that widens with depth carries the front stones into bedrock.
- GPU checks on 375×667: over x=17…106, mean absolute display-luma step y626→627 fell from 105.83 to 1.37 before the UI and 64.07 to 2.12 with it. Pixel changes start at row 550. The 320×568 turnaround and first contact show a continuous dark stone bank under both thumb areas, no bright sky strip. The extreme ±13.9 m cast is checked by CPU geometry rays, not a native camera override.
- The normal 1280×720 duel retained the same simulation, poses, lenses, draw counts and final 106 HP. Twenty-four of 25 wide raw frames have identical file hashes. Two pixels in the remaining image differ by one level; separate UI samples also have tiny edge differences around changing cooldowns. Macros, panorama, grazing stone and mid-combo pose all preserved. This is an independent pass for the footing, not the water or performance.

Real RAF, Balanced, 1280×720 output (1152×648 render): 30.75 FPS lobby and 31.88 battle. Both median/p95 were 33.3/33.4 ms. Two >100 ms battle stalls occurred over 30.15 seconds; this single run cannot isolate the source. Reported heap was 167 MB at each boundary (coarse JS estimate only). Keep frame pacing in rework.

### Rain on chipped courses · material gate only

REWORK → local pass. At fixed exposure, the former black blotches overwrote stone grit even when reflections were off. An over-dry revision then erased the diagonal cyan edge in the grazing photo. The retained version keeps the warm lantern bars, blade line and narrow blue moving response, broken by seams, with separate matte cap highlights. The percentage of the lower-left grazing crop with a strong on/off difference fell from 26.0% to 21.9% against the broad early mask. This measures image change, not water area. A small squared-off bright shape at the basin bevel still reads as a sharp reflection. The diagonal is now legible in both 16F paths. At f44 a different problem remains: a hard bend in the live trail; do not mask it by dulling the water.

Fresh non-capture Settings kept both off and on after reopening the browser document, including crossing Balanced and native Ultra. The high-tier switch does not affect the separate mirror switch. Real 1280×720 Balanced WebGL 2, separate from the fixed-clock evidence: 31.49 FPS lobby, 31.97 fight, p95 33.4/33.4 ms. The coarse JS heap is not physical VRAM. Overall REWORK remains in force.

### Mouse input and the guard hint · width is not height

The first 320×568 trial separated a real double-digit combo from the pause tools. In landscape the guard tip still touched the status panel after the entrance animation finished. Moving it into the open header column at 740×360 leaves 13.70 px to vitals and 13 px to tools. At 320 the settled hint clears the combo by 8.02 px and the skill discs by at least 204 px. The counter itself has 39.42 px before the toolbar. Evidence: real combo 11 at frame 611, wave-three entry with combo 15 at frame 774. No injected counts or enemies.

Same-lens hero, valley, grazing floor, live mid-combo, earned R and responsive UI inspected. A quick click produced one attack, holding J through primary-button release continued the chain, and pausing canceled a held button. The committed route checks the same natural duel after both input methods. Balanced: lobby 31.28, combat 31.97 FPS; p95 33.4 and 33.4 ms. Overall REWORK: the live second-strike ribbon kinks at frame 44, and frame pacing is below the 60 target.

### Second ground chain · a sampled trail, not a new glow

HOLD → local pass. The edge bent through a conspicuous polygonal corner as the tip moved over a metre in one sample. The offending feature came from the short live history, not the separately authored lower crescent. At identical f43–45, the live path now turns continuously, holds its tip and root stations and retains the bright but narrow cyan reflection. At f44 the on/off cyan difference in the same crop reads 7,775 pixels on High and 7,689 on Ultra. The later reversal still folds. Do not claim every skill has new trajectories.

Actual 1001 close view, valley, low floor, combo, earned R and 375×667 HUD inspected. Independent, uninstrumented Balanced replay measured 31.12 FPS in the lobby and 31.81 in play, p95 33.4/33.4 ms. These do not clear the 60 target.

### First paint · keep the frame already allocated

No change in art direction or quality tiers. Matched native 1001 close-up, valley, floor at grazing angle, second chain, ultimate preview and 375×667 DOM kept the same lighting, framing and controller hierarchy. The deterministic duel still ends after 1,523 ticks. Four of 73 raw captures differed in a total of eight pixels by one 8-bit step. No structural or timing regression identified; the scene is not declared bit-identical.

Independent Balanced RAF without memory instrumentation: lobby 31.24 FPS, battle 31.84, p95 33.4/33.4 ms. The 60 FPS target is still open.

### Reflection control · preserve the active image

Candidate HOLD → localized repair. On a genuine 375×667 browser resize, a deliberately delayed rejection attached to the superseded wide allocation originally cancelled the player’s latest ON. The old active group was safe; this was a missing retry, not a leak. The corrected path presents a 435×774 mirror on Ultra after that delayed response. A failure against the current size still rolls back instead of retrying forever. In a normal RAF session the OFF and ON preferences each survived a fresh page load.

All 12 matched direct PNGs and all seven phone raw and UI captures match exactly. Of 73 full-duel stills, 70 raw files match exactly and seven pixels across three files differ by one 8-bit level; all combat, camera and lens histories match with the same 1,523-tick victory. Balanced uninstrumented lobby 31.32 FPS, combat 32.02, p95 33.4/33.4 ms. The cross-backend live overlap still reaches 303.67 logical MiB; the 60 FPS gate remains open.

### Basin · hands have polished the shoulder, not the fracture

At 2.25 seconds the near rim used to light up in a row of broad pale rectangles. With the same camera and sun, that band now rolls over a slightly uneven crown. The dark inside edge and rough broken cheek remain. At 4.50 seconds the changed shading also reaches its reflection. The 7.25s wide frame sees the bowl only at the edge; the final valley and title do not change. The geometry, not exposure, accounts for the revision. The flat little grass silhouettes next to the bowl still deserve attention.

Six-shot inspection: 1001 portrait, valley, grazing wet stone, live chain, earned R and mobile HUD preserved. At 1280×720 Balanced the requested battle resources are 128.52 MiB. Real-time lobby 31.08 FPS, battle 31.76 FPS; p95 33.4/33.4 ms. These are not device-wide memory or mobile speed results.

### A readable hit total, only when requested

At frame 41, the 74 stamp stays outside the right shoulder rather than over either face or the sweeping blue arc. The receiver has 18 HP left. The next nominal 32 ends the encounter for that enemy at frame 59: the stamp reads 92, not 106. Suppress stamps throughout the ultimate, including when the cinematic camera is disabled. The controls and the 3D view retain their space even on the 320-wide portrait and 740-wide landscape samples. A white silhouette still hides too much of the opponent's armor on the opening combo. That is a material issue, not a reason to add another HUD element.

**Independent six-view pass, prior crown package plus current controls.** These are subjective art grades except the established timing floor. Coverage is not approval and does not imply every lens was sampled at every resolution.

| Axis | Grade | Source and remaining issue |
|---|---:|---|
| Silhouette | 76 | Crown portrait and side angle, previous matched 1001 study. Taper fringe groups and keep the brow clear. |
| Surface | 75 | Crown close A/B on High GL, Ultra GPU and 375 Balanced plus the wet-stone grazing controls. Better rim profile; armor and hair remain visibly artificial at inspection distance. |
| Lighting | 79 | Actor-free valley, title and grazing reflection. Keep the warm focal contrast, improve distant layering. |
| Combat | 81 | Full live battle, the reflected second stroke and earlier reversed-facing R checks. Ordinary contact is too white. |
| UI | 81 | Actual 1280 and 375 package plus prior 320 and 740 control layout; current opt-in figures are additional evidence, not an automatic score increase. |
| Performance | 49 | Crown at Balanced 1280×720: 31.08 lobby and 31.76 battle FPS; p95 33.4 ms. Far below the target. |

New default-off check at the same Balanced resolution: 31.2/31.97 FPS and p95 33.4/33.4 ms. Requested battle storage remains 128.52 MiB. These are neither a measurement of VRAM nor a timing claim for the optional readout.

### A contact on steel, not a suit of light

The opening combo now shows the struck shoulder and dark wrist across frames 41–44 while the narrow cyan stroke and its reflected image still move. The 1001 character keeps a glint on the near hand instead of a cyan wash across the jacket. In the same High frame 41 shoulder crop, 432 bright low-chroma pixels became seven. The outer blade arc retained 1,702 bright cyan pixels. These are localized checks, not whole-frame color grades. Both native High and Ultra show the same read in frames 39–45 with fixed optics and matched simulation.

The 375×667 reduced-motion route reproduces two simultaneous receiver states: at frame 1007 the guarded helmet crop remains byte-identical while the second receiver shows the localized pulse. The heavy, ultimate and guard-only views have no intended presentation change. A few isolated shader rounding differences remain in the full images, so this is not a claim of bit-for-bit rendering. The full High and reduced-motion duels both retain two earned R casts, the same HP, and the prior victory tick. The base HUD also passed a separate live two-touch portrait run.

Balanced 1280×720 ordinary playback measured 31.45/32.06 FPS lobby/battle (p95 33.4/33.4 ms). Requested battle buffers and textures: 128.52 MiB logical, not measured VRAM. Continued performance and portrait work remain necessary.

### Spend less on scenery hidden behind the court

One pass changed submission order, not the images or assets requested by the art direction. The foreground, armor layers and wet trim keep their tie order. Moving the two distant banks after them removes work on surfaces that are behind the hero or stone. The bowl, gate, settled valley, portrait, grazing steel and moving contact still read correctly. No geometry was removed and the mirror pass was left untouched.

**Exactness boundary.** Across the matched native routes, 71/74 High, 53/53 Ultra and 16/21 reduced portrait direct captures were byte-identical. The High exceptions affected eight pixels combined by at most one code. Portrait affected eleven pixels combined by at most two. On the same held state, repeated original-order draws also produced sparse floating-point differences in the opaque targets before scatter. The 375-wide victory and finale had sporadic candidate-only samples, so the control does not explain every residual. This is visual equivalence in the sampled views, not strict binary parity. Separate composited screenshots contain time-dependent HUD pixels; input, battle history, lens and world time stayed aligned. The full duel digest was unchanged. All seven live two-thumb route frames on the 375-wide phone viewport matched the original in both raw and UI-composited captures.

**Actual wall-clock playback, not a recording.** At 1280×720 Balanced WebGL 2 the original lobby/battle pair measured 31.45/32.06 FPS. The candidate measured 33.47/36.84 FPS, then the original again measured 31.32/32.07. Candidate p95 was 33.4/33.4 ms. Three more ordinary-play runs in B→B→A order gave six trials overall. Median per-run lobby FPS rose 31.32→33.32; battle 32.06→36.84. Across them the old→new pooled frame rates were 31.329→33.306 in the lobby and 32.033→36.8 in battle. Battle frames longer than 16.7 ms changed from 88.162% to 71.467%; ≥50 ms frames 71→36. Total intervals over 100 ms across both modes: 0→1. The later candidate trials still reached 99.9 and 100.0 ms. P95 did not materially improve. Each timed run followed the same key script and two live attempts, not a frame lock: the final sampled battle draw count varied with simulation and wall time. The separate deterministic route, not these FPS samples, tests gameplay parity. This is a throughput gain in the measured scenes on a single adapter, not a frame-pacing solution or locked 60 FPS. Camera, light, geometry, pass count and resolution are unchanged. Retain the authored resolution and storage layout. These are visible-tab samples in headless Chromium, not a measured physical display refresh.

### Four locks above the brow

The old part gathered too much hair into one dark wedge just above the eyebrows. In the same camera and light, the revised part exposes two unequal brow planes. The brighter glint on the front sweep is narrower and the irregular tips read as separate tufts. The temple ornaments, ponytail and scarf stay in their original positions. This change is intentionally subtle at gameplay distance; a sharp cheek terminator and some broad locks remain visible.

**Motion and contact.** Matched native High WebGL 2 (136 samples) and Ultra WebGPU (27 samples) through the walk, hand gesture, blink, gaze lead and closing pose. Same lens, pose metadata, cues and 34 draws during the study. The separate CPU replay checked the whole 745-sample rail at 60 Hz: joint matrices and moving scarf vertices hashed identically. Conservative separation from cowl and tails exceeded 48 and 120 mm respectively. No new intersection with the exposed face, pin or ear was found in the sampled geometry. The locks intentionally enter their scalp sockets. Every gaze tick has five sight rays per eye, 1,590 total, with zero rigid fringe hits. This is not a claim of visibility through closed eyelids.

**Cost and scope.** Same four Blender solid lock pieces, +412 bound vertices and +768 triangles, rebaked ambient occlusion. Logical requested storage in the Balanced 1280×720 battle changed from 128.52 to 128.56 MiB. Ordinary single-run lobby/battle: 33.1/36.31 FPS, p95 33.4/33.4 ms. Do not ascribe a change in frame rate to this small art adjustment from one sample.

### 2026-12-16 · Enlarged type and safe edges · scoped pass

**Rejected.** With enlarged text and simulated edge insets a 375-wide numeric health readout ran under the toolbar. On 320 the close button ran beyond the right edge. The first plausible reflow passed a rectangular UI test but laid the whole wave-three lesson over 1001. At 740×360, the last pause choice could fall offscreen. Rotating the smallest profile to 568×320 caught another failure: the natural guard prompt and Q overlapped by 10.2 CSS px. Even after that fix, centering the pause grid against the full screen put the outer three pixels of its left controls beyond an asymmetric inset.

**Accepted.** Let the meter row occupy its actual text width. On tight portraits, keep the optional frame counter beside it and the full name of the renderer in Settings. Retain the full three guard-breaking options. For the smallest landscape screens keep tools fixed and use the open strip below them for the lesson. At the wave-three cue the new 540×320 and 568×320 versions show at least 5 px separation to HUD neighbors and 16.7 px to the closest of three sampled points on 1001’s torso/head axis. At 667×375 these minima are 8 and 60.2 px. The 740 compact optional rate indicator still approaches the outer tip of the guardian’s crest. This check does not promise clearance from every animation or prove OS text scaling, screen-reader support, WCAG conformance or real-device touch comfort.

**Evidence scope.** 10 emulated coarse-pointer profiles: 320×568, 375×667, 540×320, 568×320 and 740×360; root text at 150% DPR 1 and 125% DPR 2; measured asymmetric safe insets. Joystick movement/release, held attack, Q and paired touches, modal close/return all passed. Every final reported action target at least 44 CSS pixels. The last pause-only correction was separately retested on the five relevant landscape cases, all 35 raw canvas frames unchanged. Three additional actual full 150% landscape header replays reached 1,523 steps, two R and 106 HP. The final change from the 6cbd7952 package is one short-landscape pause inset rule only. Its direct retests are both scales on 540 and 568 plus 150% on 740; the other CDP evidence and actual normal battle and phone captures are inherited from the immediately preceding package. In the full High browser duel, 73 matching raw viewpoints against the hair release have unchanged cameras, lens and gameplay. Four moving effects differ on 11 pixels total, at most 1 code value per channel; UI overlays intentionally change. The six-view review covers 1001, valley, wet floor, live attack, earned R and coarse touch, not every tier/size cross-product.

**Cost.** No new renderer resources; the preceding measured Balanced 1280×720 battle requested 128.56 MiB logically, not a physical VRAM measure. Normal uninstrumented Balanced 33.6 / 36.14 FPS lobby/battle, p95 33.4 / 33.4 ms. Single-run observation only. The wider project remains in critique.

### 2026-12-16 · Two short seams in the eastern ridge · 0016cbb2

A colour-only rain wash barely changed the large view. Reworking three courses into two uneven ledges gave the upper wall a lit edge and an interrupted dark return, without drawing a bright stripe all the way across the cliff. Keep this quiet; the waterfall and the bell, not the geology, are the focus. The valley is still stylised. No overall grade change.

The matched 2.25 / 7.25 / 12.25 / 16.25 / 18.50 s samples across all three configurations kept the same optics, clock and draw counts; the basin frame matched exactly throughout. At 16.25 s in High, 9,937 of 921,600 pixels changed by more than four levels, confined to the upper-right wall. This was a five-instant test per tier, not a new full-sequence approval. Views back toward the wall include legitimate differences in the arena and reflections too.

Independent pass for this change only. Offline High 75 samples against the preceding reflow series: same pose/camera/state history and 34-input outcome bddf275d. Native 375 test used emulated coarse touch, not a handset. Ordinary untraced 1280×720 Balanced: 33.52 lobby / 36.69 battle FPS; p95 33.4 / 33.4 ms. Single-run check, not a measured improvement.

### 2026-12-16 · Keep the light under the roof · 45d366de

At the 5.75 s gate entry, the opaque slate roof facing away from its wick used to shine like the paper beneath it. The roof now reads dark against the warm aperture with a quieter bronze cap. At 7.25 s the cropped lower-left lamp no longer takes the focus from the gate. One lamp still touches the rightmost 18 pixels of the High basin shot. The valley and title images matched the old ones on all three backends/quality combinations.

A separate control with the new shader but no vertex tags disambiguated distant changes: the actual relief in the Ultra 5.75 s and 7.25 s samples stayed on the lower-left roof, with no changed pixel at 9.5 s. Against the old shader, the untagged control itself had 11, 12 and 13 right-edge foliage pixels differing by more than four levels (maxima 12, 24 and 18). No claim of exact equivalence across unrelated code paths. The High main face crop is unaffected to the eye, and the whole portrait differs by at most one level.

Full on-screen sequence and touch details are in the ledger. Single untraced Balanced 1280×720 measurement: 33.52 lobby, 36.53 battle, p95 33.4 ms each. The two first game intervals after a natural loss and retry were 116.6 and 100 ms. A separate 0016cbb2 run also showed this before the art change (133.3, 100, 100 ms). Not classified as a cause or resolved here.

### 1001 · the fringe casts its own soft shadow (7b6091a2)

**Scoped pass, not a redesign.** A pigment-only trial barely changed the bright fill. A stronger circular cheek hollow looked like a bruise. Kept a tapered return under the cheekbone and three directional projections of the fitted fringe instead. On the same front, quarter, profile, low and blink shots the iris now reads as cool blue, not a second light. Shadow separates hair from forehead without flattening the far eyelid. Ears and the low-angle cheek remain broad and stylized.

* 15 matched diagnostic views per backend with the same actor, lens and pose. Both Scarlet angle controls were byte-identical. Live 720p character route compared 63 High WebGL 2 and 28 Ultra WebGPU pairs, including lid closure, re-opening, gaze shift and later settle. The 182 stored frames retained matching clock, camera, actor, optics and 34 draws. This is sampled motion, not a full re-recording.
* Matched 75 High scene records plus the seven 375×667 coarse-pointer witnesses. Same event outcome in 1,523 simulated steps with 106 HP and two earned R casts (bddf275d). The near gate has a small unrelated shader raster delta (24 pixels, largest channel change 4/255); basin, valley and grazing controls matched. Not claiming bit equivalence.
* 75 tests and both real backends passed. One fresh untraced 1280×720 Balanced GL run averaged 33.9/36.57 FPS (lobby/battle), p95 33.4 ms. The loss→retry boundary still included ~100 ms frames; zero strictly over 100 is not hitch-free. Not a performance improvement claim.

### Keep a still GL frame behind the end panel (33f25a56)

An unchanged stop menu showed the same 3D scene again and again. Retaining the browser’s presented GL surface avoids resubmitting it; the DOM, toasts, controls and audio remain live. No second canvas or screenshot sits underneath. Leave WebGPU submission alone: its headless compositor was dark behind the panel on both the old and trial code, so that path lacks a visible-retention proof.

**Ordinary 1280×720 Balanced, fresh native headless Chromium contexts.** Three control and three trial sessions, in A·C·C·A·C·A order. The first A was the preceding 7b6091a2 check, not an adjacent extra run. In each run held J lost, then the public control retried once. The first sampled RAF interval across the loss→battle boundary was 100 / 100 / 116.7 ms on A and 16.6 / 16.6 / 16.8 ms on C. The worst of the first six battle intervals after retry was 100 / 116.6 / 116.7 ms vs 50 / 49.9 / below 49.8 ms. This measures the callback boundary, not click latency or physical presentation. Prior and next active samples are counted; idle menu callbacks are not gameplay frames.

Median per-run rates were 33.35→33.35 lobby, 36.17→36.63 battle. Every p95 stayed 33.4 ms; the ~66.6 ms spike at 10.17 s remained. End draw counts ranged 35–44: the timed script is identical but the final enemy timeline is not. Coarse JS heap counters ranged 148–188 MB, not hardware memory. This is a useful retry improvement, not a broad frame-rate, device or power claim.

Seven pause variants and the legitimate win and loss each retained identical PNGs through a settled interval and one forced fresh presentation. Rotating to 421×729 and back, actual GL context restoration, changing EV/reflections and returning from native Ultra all produced the right new frame. A trusted browser focus change into a local child frame paused a moving character; after resume and natural deceleration there was no continued stick motion. Headless tab changes emitted no trusted visibility events. The additional hidden→visible handler check and pageshow re-presentation signal were explicitly synthetic.

On the packaged game, all 75 High and seven 375×667 raw scene hashes matched the preceding build. Six composed Oni images differed in 51 pixels total by 1/255, limited to the vitals strip. Clock, lens, pose and full duel were unchanged (1,523 steps, 106 HP, two earned casts, bddf275d). The deterministic path renders on demand; it proves that the game did not change, not that the retention path works. That is why the ordinary interactive tests above are separate. All 78 tests, the five reproducible stop witnesses, WebGL and native WebGPU smoke passed. One extra run of the shipped benchmark printed 16.6, 33.4, 33.3, 33.3, 50, 33.3 ms across retry; not included in the three-by-three medians.

### Pay the opponent build before the first hit (3beb3368)

The standard 30-second field used to miss the worst stalls because the first two kits had already appeared during its warm-up. A separate sparse diagnostic recorded 98 ms building the first pair, 237 ms for Scarlet and a new slot, and 36 ms for the Oni; the corresponding GL upload calls each returned in at most 1.2 ms. Submission duration is not GPU completion. With early CPU preparation, all five meshes were ready well before the map transfer in that diagnostic. The actual uploads still happened at first draw.

Fresh 1280×720 Balanced, native Intel headless WebGL 2, 1152×648 main, 518×292 reflection, normal RAF. No capture hooks, traces or readbacks during sampling. Three controls (33f25a56) and three candidates in A·B·B·A·A·B order. The final launch was repeated after a host disconnect left **no** report; the replacement is the sole third B observation. Values in the table are per-run maxima of the existing callback intervals, not input latency.

| Window | A (ms) | B (ms) | Median A → B |
|---|---|---|---|
| Initial battle | 133.2 / 150.1 / 133.3 | 50.1 / 66.7 / 50.0 | 133.3 → 50.1 |
| First reinforcements | 300.0 / 283.3 / 316.6 | 33.4 / 50.0 / 33.5 | 300.0 → 33.5 |
| Expected boss window | 33.4 / 66.7 / 66.6 | 50.0 / 33.4 / 33.4 | 66.6 → 33.4 |

The boss delta is not universal. The earlier windows are the reason to keep the change. First logged positive-delta RAF since navigation was **slower in all three**: 5673 / 5656 / 5581 vs 5772 / 5891 / 5869 ms. The median +213 ms (+3.77%) is within this pass's 5% ceiling, not free. Coarse JS heap buckets were 167–177 vs 177–199 MB; this is not an attribution or VRAM measurement. Sealed foe arrays account for about 10.7 MiB moved earlier. The 512 atlas path intentionally does not opt in.

Median steady rates were 33.65 → 32.98 lobby and 36.57 → 36.55 battle. Every B lobby reading was below every A reading. All p95 values were still 33.4 ms. The loss→retry boundary stayed 16.6–16.7 ms. This is targeted relief for the first live encounters, not a general FPS improvement.

75 High and 7 each at 375×667 Balanced and Smooth raw image hashes matched 33f25a56. Same cameras, gameplay and two earned R; 1,523 steps / 106 HP / bddf275d. Small composed-only raster changes. 82 tests, WebGL 2 and WebGPU spot checks. Nine High composed images had 4–75 differing pixels on a status or skill edge. One Smooth image differed at ten pixels in a one-pixel-wide control edge. All seven Balanced touch composites matched. Review was scoped to first-encounter playability. It does not clear a strict no-startup-regression criterion; the extra startup cost is the next task.

### Same material, shorter cold start (c33ec1f4 vs 3beb3368)

**Acceptance.** All 84 albedo and detail mip SHA-256 pairs matched, including two constrained profiles without canvas or decompression. This compares like profiles: the fallback itself is not required to reproduce the full renderer’s leaf or mineral data. Actual High composition, low blade/stone grazing, portrait, live combo, earned R and 375×667 touch retained the approved look. All 75 High raw scene hashes and clocks matched, as did both seven-shot handheld layouts including the HUD. Thirteen High composed captures varied by 4–137 pixels apiece in small HUD regions. This is scene parity, not byte-identical screenshots. The 34-input test reached 106 HP and two ultimates over the same 1,523-step duel. Independent review approved this scope.

**Latency, not another frame-rate fix.** Three fresh, ordinary Balanced WebGL 2 runs per side on the same 1280×720 setup. Median first recorded positive-delta callback since navigation dropped from 5884.9 to 5167.7 ms (−717.2 ms, 12.19%). Every candidate beat every control. This recovered the 213 ms startup cost of the previous step; the earlier 5656.3 ms pre-preparation result is from a different batch. The proxy does not timestamp the first painted frame. Median worst callbacks during the opening and reinforcements held at 50.1 and 33.4 ms. Lobby and battle medians were 33.19→33.07 and 36.66→36.77 FPS, both p95 still 33.4 ms. Coarse JS counter ranges rose from 157–188 to 167–212 MB alongside smaller named worker arrays; no whole-heap or resident-memory inference. The earlier opponent preparation remains in place. The material work did not address the broad tree-shadow shapes in the foreground.

### Leaf openings and light-phase stability (cccbbfbf vs c33ec1f4)

**Keep.** The canopy casts broken bands across the first paving stones, not an opaque rectangular shadow at the blade. Wet glints, support foot, scarf, eyes, lantern and earned cut-in remain legible. This is a motivated lighting correction, not a global grade. The distant valley retains its composition. Some leaf clusters and cliff facets remain stylized.

**Isolation.** Eleven matched times per side on High, phone-width Balanced, Smooth and native Ultra, plus a High pair without shafts. In that direct-only 1280×720 lobby pair, 21,689 pixels in the lower-left 390×173 stone sample changed by more than ten codes in at least one channel; mean luma gained 11.47/255. An 86×86 head crop was exact there; with shafts, that sample gained 6.90/255 from atmospheric light. This is not pixel parity outside the canopy. At frames 1312→1313 in two 60-sample, 60 Hz lobby holds per tier, a 0.08 mm aim drift previously re-phased the shadow. In the stationary paving crop, Smooth mean absolute luma difference was 1.343/255 before, 2.470 with just cutouts, 0.386 after stabilization. High was 0.619 → 1.125 → 0.516. Wind and occasional moving highlights remain visible.

**Play and cost.** Independent scoped pass. The same 75 High and seven 375-wide touch samples retain their simulation, time, lens and camera records. A 34-command duel reached victory in 1,523 steps, 106 HP and two earned R (bddf275d). Both native shader paths and 89 tests pass. Separate Balanced WebGL 2 timer queries (542 samples, zero disjoint) measured median shadow GPU time rising 1.131→1.236 ms lobby and 1.238→1.324 ms combat. Ordinary uninstrumented 1280×720 runs (1152×648 internal, A/E/E/A) gave two-run means of 33.385→33.27 and 36.76→36.18 FPS. All p95 values remained 33.4 ms; battle p99 by run was 33.4/33.4 → 33.5/49.9 ms. This is a small accepted art cost on one Intel machine, not a speedup.

**Compact baseline.** A separate single run per preset on c33ec1f4 before the new lighting: Smooth at 972×548 gave 35.31/39.79 FPS; Auto descended from 998×560 to 802×452 and gave 34.88/40.73 FPS. All p95 values were 33.4 ms. Worst callbacks during opening/reinforcement windows were 116.7/300 ms on Smooth vs 49.9/33.4 ms on Auto. Windows are proxies, not precise event markers.

### Smooth: bring the next wave in without holding the first (7259a293 vs cccbbfbf)

**Decision.** Keep a small cold-start cost rather than a recurring first reinforcement pause. In six fresh native WebGL 2 launches ordered A/C/C/A/C/A, Smooth 512 at 1280×720 (972×548 internal) gave median worst opening callbacks of 133.3→66.6 ms. Reinforcements fell from 300.1 to 49.9 ms, with all candidate maxima at or below 50 ms. These are time windows, not precise spawn markers. The first positive logged callback got slower on every run: control 3607.8/3598.2/3547.1 ms, candidate 3646.1/3682.6/3903.0 ms. The median increase was 84.4 ms (2.35%). This is not first paint. The slowest candidate exceeded the control median by 304.8 ms.

The steady medians were essentially flat: lobby 35.64→35.72 FPS and battle 39.68→39.90, both p95 still 33.4 ms. No active-scene callback over 100 ms in those steady intervals. Coarsened page JS heap readings shifted from 103 to 116 MB at the median; they omit worker and driver behavior and do not describe peak device memory. The real comparison includes the smaller tree-shaken build, not a controlled worker-only attribution.

**Appearance and input.** 116/116 raw images and their time, combat, camera and lens metadata matched (75 High, 27 Smooth, seven 375-wide Balanced and seven 375-wide compact Auto). Nine High and eight Smooth composites differed only in small HUD regions, 5–196 pixels per image; both phone HUD sets matched. Both wide runs completed the same 34-command, 1,523-step victory at 106 HP and two earned ultimates. Native WebGPU smoke and 94 tests pass. The remaining visible problem under review is that ordinary attacks carry both soles along the ground.

### Heel-to-toe drive through the three basic strikes (ef5d0099 vs 7259a293)

**Kept.** Previously both boots moved with the pelvis during the drive. In the paired straight and reverse gameplay views the front sole now seats on the same ring as the heel behind it rises; the catching knee bends before touchdown. These are led by a controlled reach rather than a faster cut. The alternate frontal diagnostic confirms that the apparent overlap of the shins in the oblique wind-up clears as load transfers. The heroic study, opening and still pose were not the target.

**Rejected and rechecked.** An earlier trial held the loaded foot but threw the other ankle as much as 492 mm between adjacent 60 Hz samples under a rapid diagonal turn. The two reproduced turn windows now keep that ankle close to 185 mm per sample or less. This is a limit on a new problem introduced by the trial: the old flat slide did not originally produce the same snap. Severe steering can still slip. Under a close inspection of one sharp turn, ten short hip-crease edges dipped below the usual 0.50× length for a frame (minimum 0.482×). The 21-frame detail check showed no opening. No claim of perfect locking across all directions or of retargeting other moves.

**Regression.** 97 tests and native WebGL 2 / WebGPU smoke passed. 75 matched High shots and 159 event rows preserve combat, cameras and clock. Pose follows through the eyes, grip and arc; the greatest focus change in those events is 0.154 mm. The 34 commands still win at 1,523 steps with 106 HP and two earned casts. The 375-wide touch route, 320-wide opposite-facing cast and 52-step Ultra prefix pass. Two runs per build, Balanced A/B/B/A: lobby 33.03→33.24 FPS and battle 37.11→36.72 FPS, p95 lobby 33.4→33.4 and battle 33.4→33.4 ms. Those short headless-native runs do not establish a speed change or 60 FPS.

### The gutter below the rain basin (6a763fd7 vs ef5d0099)

The earlier gutter looked like a straight bright strip; the drip landed too near a leaf. Use one dark chipped notch, damp moss on the exposed face and a few short reflections in a recessed channel. From the moving lens a bead separates, falls into open water and leaves a short-lived ring. The upper basin stays level: it is collecting exterior rain, not overflowing through a solid rim. The former continuous front line and the narrower first attempt that lost the landing on a phone were rejected.

**Paired evidence.** 158 High frames per build at 30 Hz, including the cut to the gate. Twelve views each at High/1280, Balanced/375 and native Ultra/1280 retain the same grade, lens and clock. At 2.25 s, 19,188 High pixels (2.08%) differ by more than four channel values; the distant raw valley and raw title-shot controls are identical in all three. The court rebake is small but not invisible. A few pixels outside the close-up change, especially other shots of the actual bowl. No extra draw or character beat.

**Regression.** 98 tests and the native WebGL 2 / WebGPU smoke pass. Full 34-command route: identical 1,523 steps, HP 106 and two earned ultimates. The 375 touch route also holds. Ordinary Balanced A/B/B/A mean: lobby 32.82→32.69 FPS, battle 36.35→36.93 FPS, p95 lobby 33.4→33.4 and battle 33.4→33.4 ms. These short headless runs are checks on cost, not a speed or 60 FPS claim.

### Wind at the rear step (3c7159c7 vs 6a763fd7)

The earlier paired triangles looked like two loose flags, especially on the right of the basin. The first repair stopped too early and left an obvious style change halfway across the next shot. In this pass, green leaves and a few dry ends grow at the broken seams and on small uneven patches of moss. The wind catches the upper curve while the collars stay buried. Negative space between clumps lets the wet stone and single falling bead lead. Some angular vegetation remains outside this strip.

**Paired views.** 323 High samples per build at 30 Hz through the two authored edits; same lens, simulation, UI state, exposure and draw counts. Each frame is unique within its take. The first three valley frames match exactly. Twelve holds each at High/1280, Balanced/375 and Ultra/1280 retain the valley and title views. The edited strip also appears behind the fighter and in the reflected court, so this is not whole-frame identity. The near bank and the face keep their separate values.

**Checks.** 99 tests, native GL and GPU smoke, 375 touch and an earned 1,523-tick victory with 106 HP and two ultimates. Balanced means, two ordinary runs per build: lobby 33.4→33.36 FPS, battle 36.54→36.64 FPS, p95 33.4→33.4 and 33.4→33.4 ms. The mean of the two battle p99 values shifts from 41.7 to 50 ms; three of the four runs measured 50 ms, with one control at 33.4. There were no >100 ms steady battle intervals. This is an art and cost check, not a sustained speedup.

### 1001: give the raised shoulder a real connection (c1576d5f vs 3c7159c7)

**Read against the approved three-view design.** In the prior portrait, the inner rim ended in open air. The oblique angle looked through the sleeve: one ray reached the far surface at 1.279 m. In the same lens the new cap meets it at 1.187 m. A dull lining and a single bowed strip now join the upper layer to the sleeve. The turned edge is warm enough to read against dark metal, with no new bright insignia. At study frame 462 both the formerly hollow join and the repair are visible. The moving scarf gesture mostly hides the join, and frame 591 is a silhouette check, not a dramatic full-body upgrade. The reference still has a more compressed shoulder profile and finer, lighter hair; this pass does not change those proportions.

**Rejects and motion.** A stiff strip crossed the second layer during W. A later version over-stretched a few short edges. The accepted fit had zero outliers in 87,690,148 edge checks against the 0.5–1.5× range across 1,258 fixed poses, plus the airborne skill in actual play. Seventy-seven matched poses per backend include 38 successive samples of the gesture. Fifty-two more views use the normal combat route on each backend. Right-facing High is a separate earned-cast branch; neither its camera nor the fighter was repositioned for inspection. The previously modeled rear scarf knot is still strongly stylized.

**Release gate.** 99 tests, actual GL and WebGPU, the ordinary full duel, and the narrow touch route. Two Balanced samples per build, in A/B/B/A order: lobby 33.4→33.34 FPS, battle 36.54→36.65 FPS; lobby p95 33.4→33.4 and battle p95 33.4→33.4 ms. No steady battle interval exceeded 100 ms. In the approximate first reinforcement window the control maxima were 33.4/33.4 ms and the candidate maxima 50/50.1 ms, without event markers to attribute the change. The machine was on AC, package temperatures at the four run endpoints were 47–52 °C, and the package throttle counter did not rise. This is a scoped garment review, not a higher overall score or a speedup.

### Lobby: let the face outrank the lanterns (6e4741e5 vs c1576d5f)

The first experiment dimmed the light but left hard circular spots above still-orange pillars. Reject. The accepted version has broad paper falloff and less light on the nearest pedestals. It keeps a warm sill below the flame. The fire maple remains orange, but more of the contrast now belongs to the eyes, shoulder and scarf. The main button remains brighter by design.

**Where the effect shows up.** In the uncomposited 1280×720 High lobby, two projected warm lamp regions fell from 226.3 to 167.1 and 166.3 in 90th-percentile luma. The same eye-centered ellipse stayed at 170.7 and every pixel inside it matched. In the actual screen with the menu, the nearer sampled window fell from 147.8 to 100.0; the other is already behind the dark title panel. In the opening 375×667 Balanced lens these lamps are out of frame. There, the change is mostly the canopy: warm pixels in the top fifth of the raw scene went from 80.9 to 69.2, with the facial window unchanged at 168.8. After a genuine orbit, the two visible apertures fell from 227.3/230.1 to 172.5/179.6. These are sampled display values, not light-meter readings or an estimate of what a player sees first.

**Controls.** Across 78 High, 32 Balanced and 35 Ultra native pairs, the clock, camera, lens, controls and draw workload were unchanged. The High sequence covers all 53 samples through the 0.8-second battle handoff. Checkpoints include a held photo, Settings, reflected and non-reflected views, and bloom off. One headless Ultra menu was still settling by 0.014 CSS pixels; compare the raw frame, not the compositor. On all three first lobby views the projected head area was byte-identical. The full High duel repeated 1,523 steps, 106 HP, two earned ultimates and the same inputs. Narrow touch controls repeated too.

**Limits.** No intentional change to the intro or settled combat, but not exact exterior pixels. The raw High gate differed at five pixels (one >4 codes; max 14). The Ultra gate differed at 147 (11 >4, max 24); the Ultra basin maximum was two. Matched distant valley frames were exact. Among 63 High combat/end samples the largest per-image count over four codes was 97 out of 921,600. The largest channel difference was 33 on a different sample. At 375, two skill pixels changed by more than four (max nine) and repeated on pause. Photo mode retains the source scene, including the lobby treatment on the wet courtyard. Do not carry this lighting into the landscape by default.

**Playback.** 101 tests and real backend checks. Two ordinary Balanced runs per package in A/B/B/A order averaged 33.34→33.17 FPS in the lobby and 36.66→36.54 in battle. P95 was 33.4→33.4 and 33.4→33.4 ms respectively. Battle p99 per control was 50/50 ms versus 33.5/49.9 ms on the candidate. No steady battle interval exceeded 100 ms. Host sampled on AC at 48–53 °C, unchanged package throttle count. The small FPS decline (0.17 and 0.12) is not a speedup. This clears a narrow composition change only.

### 2026-12-16 · Thăng Vân: keep the flash, recover the pose

**Problem.** The W launch turned both figures into a merged cyan cutout. In the frame immediately after the freeze the opponent's shoulder, 1001's forearm and the hand/face gap were particularly hard to separate. This was not principally a bloom problem. The ordinary-contact response helped the caster but let the target refill with blue as its initial armor pulse decayed. D instead keeps the point illumination on the scene, and holds a narrow response on the landed W receiver. At the same camera the black plate rims and bracer read between the impact spark and the rising bright arc. The arc still covers the wrist in part of the swing. A nearby *unstruck* figure can still catch strong point light.

**Direct take.** Compared the shipping control 6e4741e5 with 64f8214d. No grade, FOV or actor edit. Counted 85 backend draws for 85 uninterrupted battle steps at 1/60 per take. For contact shots we saved the canvas in the same task as each step f53–72, before any same-time redraw. High WebGL 2 and Ultra WebGPU at 1280×720, and Balanced in a 375×667 reduced-motion browser viewport (keyboard, not a device), all kept the same normal attack history. Q → held J → W delivers a nominal 32-damage hit to a foe with only 18 HP left. A second real High take, Q → W without J, applies 32 and visibly lifts the survivor with 23 HP. A third take deliberately misses with W: no receiver flag and no hit, 14/17 matched raw samples byte-identical and nine changed pixels over the rest, at most two codes.

**Reading f63.** Counted blue-dominant pixels (G−R >52 and B−R >60) in fixed-size body ellipses projected from each actor, not segmentation masks. On High the hero went 1,706→522 and target 2,899→1,029. On Ultra 1,727→538 and 2,945→1,060. The High impact patch still reads p90 luma 246.0→245.6/255. The arc crop retained 1,985 pixels above 222 luma (same count, not necessarily the same pixels), and the broad strong-cyan count went 11,086→11,080. On the alternate living contact the target count fell 2,846→812 with the center holding 249.1. By f66 the High body color counts and impact p90 match.

**What a redraw means.** The regular gallery and surface-toggle pair agree as equal-redraw comparisons. They are not the same view as an uninterrupted tick. In both High builds all 22 natural strike energy packets matched across capture methods: effects reconstruct energy before the multiplier. However the captured camera eye moved by up to 52.71 mm relative to the uninterrupted version, consistent with the regular redraw sampling the camera after its shake and punch envelopes had decayed. Model palette entries between methods differed by ≤1.44e-6. Control versus treatment within each method matched camera and pose exactly. Do not attribute a between-method framing difference to material work.

**Controls.** The separate 1,523-tick public-input High duel retained all 34 commands, both earned Vạn Ảnh, victory with 106 HP, and the bddf275d simulation digest. 251 W/R samples kept identical incoming light energy and pose; only 16 classification words changed (f59–66, f1136–43). At the second landed W the formerly white Oni silhouette reads as overlapping metal again. Real guard and R marks remain distinct, not blanket bit parity. Of 51 non-W images in this replay, the largest per-frame count changing more than four code values is 19 of 921,600. In a separate Ultra normal/matte comparison, 64 pixels exceeded four codes on the ordinary combo. On the Ultra opening gate, 11 did; the maximum was 24. No intentional world, soundtrack or R change. The integrated 75-view High suite matched the original state/clock/lens/command trace (maximum 15 pixels above four codes in any of those views); the 375px touch suite kept input and focus behavior, with two single-code differences across seven raw views. The touch suite is separate from the reduced-motion keyboard replay.

**Playback.** 102 tests and both native backend checks. Two ordinary Balanced passes per package, A/B/B/A: mean lobby FPS 32.67→33.09, battle 36.63→36.77. Mean per-run p95 33.4→33.4 and 33.4→33.4 ms, respectively. P99 battle 49.9/49.9 ms on the control vs 33.5/49.9 on D. No steady battle interval over 100 ms. First recorded callback 5,368→5,521 ms (+153 ms, +2.85%); the first D opening had a 66.7 ms interval versus about 50 on the other openings. These are short samples, not proof of startup causation. Native Intel WebGL 2, 1152×648 internal, AC/48–52 °C at the endpoints, no change in the package throttle counter. Evidence supports this material scope, not a speedup.

### The gate, beneath the west lamp — 2026-12-16

**Why this frame.** At 5.17s the bottom bar actually hides most of the west aperture at 1280×720. The wide distraction was the loose orange halo spilling up across the cap. On the 375×667 layout the same lens track exposes the very bright cut-off face below it. Treat the paper and the spill, not the exposure or camera. On the revised view the cap again looks solid and the wick stays honey colored behind a darker upper lip. The bell and waterfall remain framed in the opening, with three slow actor-free shots and the original title hold.

**What was measured.** 24 matched views per tier (High, Auto, Balanced at 375px, Ultra), with raw renders on all four and ten composited page samples on each GL tier. At 5.17s in the actual portrait page, the original 3,232 warm-bright pixels in x0–92/y467–615 had p90 luma 224.2→150.4 of 255 after treatment. Fixed selection on the original: R>200, G>130, R−B>60. In the desktop High page the top of the cap still has a warm rim. Over the fixed cap/halo area x155–534/y500–674, the originally warm subset (R>75, R−G>22, R−B>42) had median luma 67.1→44.4. These are measured display levels, not a change in light units or EV.

**Motion.** 133 consecutive 1/60s steps through the near lamp (f310–442), retaining raw and full UI for both 375px runs. The peak adjacent-frame mean absolute red change on the lower-left 102×200 area fell from 3.10 to 2.89 code values. The glow recedes with the lip; it does not switch off on a timer. In a broad x66–306/y143–413 gate region the only >4-level changes at any tick sit in its lower-left corner x66–77/y407–413 (max 7). In the stricter upper opening x19–344/y190–380 all 133 composed A/B frames matched pixel-for-pixel. Paired scene times, cameras, lens, controls and draw counts agree. These are fixed-step browser samples, not physical handset or real-time frame-rate tests.

**Limits.** All sampled GL basin, late-gate, valley and title raw controls matched, as did the Ultra valley and title. Ultra still has isolated lower-right residuals away from the light (18, 21, 18 pixels changing >4 at f544,600,638 with maxima 20,13,20) and one 5-level basin pixel at f226. Report the measured scope, not whole-frame equality. The canopy, pedestal lighting, wet-stone response and surrounding amber haze are not independently regraded.

**Release checks.** 104 tests and both native backends. The High 1,523-tick match repeated all 34 commands and two earned ultimates, finishing at 106 HP. Across 74 High controls outside the lamp, 11 pixels exceeded four levels (no more than two in a single image). The official 375px touch checks preserved seven raw images; ten display pixels on one cooldown edge differed. Mean lobby rates 32.68→33.26 FPS, arena 36.45→36.97 on two ordinary Balanced runs per build, A/B/B/A. Mean per-run p95 33.4→33.4 and 33.4→33.4 ms respectively. Neither sample set had a steady battle interval over 100 ms. One later boss window reached 49.9 ms after versus 33.4/33.5 before. The first reported callback averaged 5.455→5.443 s. Same 1152×648 internal target, 1280×720 output; coarse JavaScript heap reports ranged from 157 to 188 MB and are not GPU memory. This is a lighting check, not a speedup claim.

### Live combo count · backing only

The white count and gold LIÊN KÍCH disappeared into a break in the canopy. A shallow ink wash follows their two heights, without adding an outline or molding the label into a permanent HUD panel. Watch the count change from one to two digits during the actual fight. Both figures are legible without taking space from the guard hint. The 480 × 320 view keeps its earlier styling; it still needs a separate large-type pass.

**Matched captures.** At 375 px, matching the bright strokes of the first two-hit count to its own glyph-hidden background estimates median contrast of 1.76 → 11.69 at the original exposure and 1.37 → 10.52 at +1.5 EV. At 1280 px, the gold caption beside 15 improves from 2.57 to 9.73; at 740 × 360 with 150% root type and emulated insets, 1.93 → 9.52. These are screenshot diagnostics, not a text standard or device certification.

**Limits.** On six packaged A/B profiles, 67 raw renders matched; 40 of 65 UI pairs used the wash. All 25 others matched, including seven short landscape frames. Two active pairs have 24 additional pixels differing by more than four codes outside the wash, on vitals and ability rims. A peripheral enemy can pass behind the counter. The three 783-step submitted-input sequences agree through the guard hint. The independent click-through and evade probes ran against the DOM and real controls without graphics. No frame-rate claim.

### Short landscape · separate meters, count and guard

At 480 × 320 with 150% root text and asymmetric safe areas, the old 11-hit label entered the vitals by 17.95 CSS pixels and the toolbar hid health digits. In the real wave-three cue at frame 774, the guard message covered the center of 1001 and overlapped both skills. The count now flows under the actual meter height. The crest fits the remaining space rather than moving the health text. The guard text opens in a fixed right lane under the tools; optional FPS moves above the thumb pad. Nothing interactive moves or shrinks.

**What held.** Same 783-step battle prefix on each 480/125%, 480/150% and 539/150% coarse browser trial. At 480/150%, 5 px between count and health, 8.02 px horizontal between the health plate and toolbar, at least 12.47 px between settled guard and Q/R, and 21.21 px minimum to three sampled points on 1001. Readable Vietnamese at the original size. A native touch replay moved, struck, cast, cancelled and retried with the same eight hit targets (smallest 44 CSS px). Closing Settings returns focus; Pause still scrolls when its short card exceeds the viewport.

**Limits.** Scope 480 to below 540 CSS px, landscape, coarse pointer and height at least 320. 540 and 375 portrait tested as no-change controls; 72 paired raw samples matched, not every possible viewport. Browser text and safe-area emulation are not physical-device or compliance results. No change to the renderer, simulation, timing or shipped script.

### Geometry gate · not a new mesh

Ordinary contact, airborne W, raised R from each direction and the Oni exchange were checked in the exact packaged game. Use the direct same-tick game beauty alongside Blender matte and wire derived from the vertex-stage export. The black results of early post-compositor grabs are not imagery evidence. The 1001 GLBs were also imported directly in the local DCC; its generated bone-display helpers are not costume geometry.

At f690 and mirrored f688 the exposed offhand sleeve reads over-gathered even without material, but its measured J07 panel area is 0.833–1.192× rest with no triangles below half or above 1.5× in that pair. This is an authored fold/art issue, not a demonstrated collapse, a hole, or an IK bug. Preserve true fabric construction. The left study and W still require visual checks if folds move; the W pose varies more on the opposite arm.

The referenced package remains byte-identical. Six actual match instants, three actor-study instants and the mirrored cast, not frame-rate, physics simulation or broad artistic acceptance.

### Offhand sleeve · bias, not a skin repair

The stock matte and wire show heavy circumferential gathers in the extended sleeve, not collapsing weights. Replace the repeated lobes with two broader diagonal pulls, leave the original shoulder and cuff seats and follow the new surface with the same stitch. Blender rebakes nearby cloth occlusion where the new fold moves. Only 609 sleeve and 60 stitch positions moved; the attach grid, underlying joins, triangles/material setup, UVs, vertex weights and bind were retained.

At the same shipping lens frame 690 in R reads as tied fabric under the forearm roll. The local area ratios remain 0.830–1.186× in sampled R. The mirrored camera masks some of the changed sleeve with the scarf; it was a clearance check, not equal proof of improvement from both views. Ten exact matched pose anchors and the adjacent W/R windows at their 60 Hz scripted cadence retain timing and contact. The clean face crop is a sampled witness, not a promise of bit-for-bit whole frames. Small AO, shadow and reflection residuals are expected. Do not confuse this tailoring slice with broader anatomy, costume or fps approval.


### Twin-cut blue scarf · one identity cue

The approved 1001 has two tapering cyan ribbons. During the earned R close-up, the old fabrics sometimes read as one broad sail. The two narrower, unequal cuts stay within the prior width and preserve the cowl attachment, simulated paths and cloth material.

**Exact packaged proof.** 117 matched native A/B images, vertices and indices, with 29 consecutive 60 Hz frames per R trace in both directions and 375 px reverse. The left lift clearly separates the tails; the shoulder still occludes them where expected on the reverse. The ordinary native 1,523-tick replay wins with 106 HP and two earned R on both packages. 104 CPU tests, the same 375 touch route and actual WebGL 2 and WebGPU HDR validation pass.

**Limits.** Fixed-tick proof is not a device FPS result. Every uninstrumented 1280×720 Balanced A/B/B/A p95 sample was 33.4 ms. This is a scoped visual improvement, not a whole-game clearance.

### 16 December · Lantern squares on software renderers

The direct comparison of the old flank reveals occasional hard orange rectangles at the lanterns. The same discontinuity occurs in the lobby and on the two sides of the combat camera on SwiftShader and Mesa llvmpipe. This defect is independent of the chain silhouette. Material numbers travel with the interpolated normal. A fractional residual makes exact comparisons fail, so the halo's circular mask can be skipped. Round only the numeric tag before branching for surfaces and particles.

The Mesa comparison of c8fef6a3 and 7b5bed00 at 348, 765 and 774 resolves the box. All 36 sampled records match for combat, camera, lens, draw count and frame dimensions. Both test routes finish at 1,523 steps with 106 HP. Desktop High and narrow Balanced are software captures. The isolated software WebGL and WebGPU shader checks compiled all seven stages. This verifies the affected visuals and execution on the sampled software path. Physical GPU performance remains open.

### 16 December · The silhouette above the court

**Main, lamp mask.** On the left of the lobby, inspect the orange boundary around the smaller lamp. This pair isolates the shader change.

| d1fb185 · previous | 7d566ed · corrected |
| --- | --- |
| [![Square boundary behind the little lamp](../media/review/court/before.jpg)](../media/review/court/before.jpg) | [![Soft edge on the same lamp](../media/review/court/lantern.jpg)](../media/review/court/lantern.jpg) |

**Review branch, 130a36e.** At step 774, a row of links and the hero's profile meet. On the new edge the quieter shape of the falls separates the hair and scarf from the wall. Retain the iron at the gate. Lower just the two outer spans into fitted stone and leave space around each lantern. The low rim is harder to see in the wet shadows. Inspect that detail from the reverse before accepting it.

| 7d566ed · main | 130a36e · art/hac-mon-court-edge |
| --- | --- |
| [![High, links behind the fighter](../media/review/court/span.jpg)](../media/review/court/span.jpg) | [![High, silhouette against mist](../media/review/court/basalt.jpg)](../media/review/court/basalt.jpg) |
| [![Balanced, narrow control](../media/review/court/span-narrow.jpg)](../media/review/court/span-narrow.jpg) | [![Balanced, narrow trial](../media/review/court/basalt-narrow.jpg)](../media/review/court/basalt-narrow.jpg) |

The linked JPEGs preserve the full frames of the WebGL 2 canvas at 1280 × 720 High and 375 × 667 Balanced. The narrow viewport ran on desktop. The 36 camera records, lens settings, simulation samples and renderer counters match across the three packages. Both replay routes reach victory in 1,523 simulation ticks at 106 HP. The comparison uses selected ticks from `tools/court-read.cjs`. The face remains partially hidden by dark fringe at 690. The white flash on the target at 348 still eats into the pose.

The trial uses 1,344 triangles for the two replacement spans, down from 4,160, and a fresh bake of the court light. Both new edge tests check winding, seam closure and lamp clearance. All 110 CPU checks pass.

**Timing is unresolved.** A separate real-time Balanced run on shared Mesa llvmpipe gave main 2.97 FPS in the lobby and 2.32 in battle. For the trial this was 1.65 and 2.67. The large lobby variation and software backend preclude a speed conclusion. Review both packages in A/B/B/A order on a native GPU before deciding on the trial.
