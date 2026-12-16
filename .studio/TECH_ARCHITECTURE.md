# Legue Of Sm — Architecture and migration gates

Baseline code ad74b51 (README and RAF tools), visuals 068b990. Preserve modular, buildable offline pipeline: native GLSL/WGSL, Three.js math, JS/ESM + esbuild, not TSL, Vite, TypeScript or a full ECS. A TSL prototype may proceed in scratch only after generated shader parity, performance, tested local-file delivery and fallback are proven.

| Component | Actual boundary |
|---|---|
| Startup and preferences | src/main.js orchestration; controls.js, ui.js, ui.css, page.html; tools/build.cjs emits self-contained HTML including Worker, fonts and local assets. tools/browser.cjs/README reproduce the offline package and browsers. No runtime network or service required. |
| Simulation | combat.js fixed 120 Hz DOM-free simulation with effects, camera and audio as consumers. camera.js/director.js own presentation time and separate default world vs actor rails. Diagnostic capture step is deterministic, normal browser RAF different. |
| Rendering | render.js controls layouts, target lifetimes, adaptive scale and backend. gl.js native WebGL 2, gpu.js native WebGPU, paired shaders.js, math.js reversed projection. GL RGBA16F where supported else RGBA8; WebGPU native Ultra with capability gate; reversed near/larger and clear 0. Output is ACES-style fitted curve then SDR transfer, not display HDR. |
| Pass order | Sun shadow → wet planar mirror incl. linked FX → beauty and depth → scatter/bloom → tone/present. Sole/contact terms, fog and directional baked data; no general ray-traced GI, SSR, dynamic HDR display or fully dynamic time-of-day claim. |
| Procedural world | materials.worker.js produces packed maps and mip payload off-thread; stonepack.cjs, bake-skylight.cjs, bake-gorge.cjs and assets/light store authored static light/height. world, gorge, valley, garden, moongate, stone are separate composition/mesh responsibilities. Current worker 512/1024 presets; larger sizes only evaluation. |
| Character | character, atelier, face, wardrobe, pose, mesh plus original model asset and art/README. Weighted parts, hand-authored proportions, directional hair sheen and procedural secondary motion. 1001 alone uses the portrait distance field described below. No blanket claim of full cloth collision or outlines. |
| Audio | audio.js synthesizes weather/score/combat; lazy unlock by browser gesture, volume settings, film-only tail isolation verified in scratch/browser. Check merged source before claiming exact distributed capture checksum. |
| Evidence | tests/, tools/check-shaders.cjs, render-smoke.cjs, playthrough.cjs, check-motion.cjs, benchmark.cjs. Record before/after on pinned package SHA; evidence/local excluded from Git. One code owner, integrator only writes package and named private checkpoints. |

## Extension contracts

1. Material ABI: version proposal separately from existing shader channels. Original face SDF remains separate from albedo and world lightmaps: its own guarded region of detail slice 6, with world data occupying detail 4–5. Control data is linear. Proposed R=AO, G=shade/crease threshold, B=metal/specular response, A=ramp choice, plus explicit roughness and height fields. Deterministic seed/dimensions/mips, bounded allocation, validation, typed-array transfers and cancellation. World atlas must never be silently repacked based on this proposal.
2. Shader & terrain: validate GLSL/WGSL with same angle/exposure/toggles, actual offscreen >1.0 samples, next to native presentation check; stress failing GPU upgrade to preserve previous state. Check signed normals, world and as-tested depth semantics, and memory/performance from each candidate. Safe POM only on selected interior surfaces (not edges), with finite step count, grazing guard, and near/far LOD.
3. Performance: isolate shadow, mirror, beauty and post; test culling, smaller reflection updates or tighter caster bounds first. Preserve feet/weapon reflections and visible cloth detail. Measure 1280×720 normal RAF with >=12 s stable lobby and >=30 s battle plus warmup, repeat same machine/workload/quality; record median/p95/p99, >=50 ms hitches, attainable resolution, adapter/driver/browser, memory and per-pass GPU timings only where actually measured. Benchmark Auto and Balanced separately. Fixed capture/render-still timing never validates FPS.
4. Verification: npm test, npm run verify -- --cpu, then dedicated native PROOFS=1 REQUIRE_HDR=1 REQUIRE_WEBGPU=1 npm run verify; use tools/benchmark.cjs separately without other GPU jobs. Six-angle HUD-on/off proof, stress actions and explicit failures recorded before commit. Never merge ripped art, unknown-license code or compiled donor packaging. Private user repo and prior games stay untouched by experiments.

### CowlBrush stream / 1001

Packed glTF 2.0 POSITION and NORMAL sparse morphs deform the folded scarf and rolled lip before skinning. The two panels are spine-only. Their unused secondary influence fields store X delta plus one and Y delta; integer tint lanes encode normal XYZ and Z delta. Fractional values retain actual dye and occlusion. The rendering paths use one existing uniform component for the brush curve. This changes no texture units or draw submissions. `check-skin.cjs` includes 216 shoulder clearance rays and a refitted tree over actual dyed cloth triangles to check the matching finger skin across the gesture.

### Distal shells and one inlay

The shoulder mask uses only material `lamella` on the upper rigid plate. UV.z, a free slot only on that single-bound panel, stores a signed orientation converted to [0,1]. A separate material branch carves two tapered UV lines using distance, derivative-aware thickness, a normal offset and a roughness change on the exterior. The fade does not affect the metal silhouette. The paired signatures are new original artwork, not a copied emblem.

### Portrait channels and exposure

The worker writes four continuous signed edge distances into the guarded lower-left quarter of detail slice 6. Coordinates are skull-local metres mapped to the 216 × 248 mm chart. Evaluate the angle of the studio key in skull space, interpolate distances, then apply a derivative-aware penumbra. The curve data, sampled in millimetres at yaw 30/60/90/120°, are original; opposite casts reflect the X coordinate. A bounded vertical chart offset represents pitch. Per-scene timing, color space and existing lightmaps are unchanged. The pose matrix basis is reused for the reflected pass; shadows see the same facial motion.

The almond-cornea branch uses UV.xy as head coordinates and UV.zw as aperture coordinates. The pair of gaze offsets in the actor uniform is millimetres, not a UV translation of the eye mesh. The spare Y component of the shape vector carries a small cheek and mouth-corner lift for 1001. Focus is axial depth in world metres, consistent with the reverse-Z sample inversion. The player EV is still the only exposure setting. Capture diagnostics record actual lens and gaze uniforms; inaccessible automatic-exposure controls are not advertised.

### Public-input gallery

Run `node tools/gallery.cjs` at the project root against the offline package. Optional argument: a preserved earlier HTML path. Use `PHONE_ONLY=1` with `PHONE_WIDTH` and `PHONE_HEIGHT` for an isolated coarse viewport or `WIDE_ONLY=1` for the keyboard replay. Defaults are 375 × 667, 1280 × 720 and Balanced. The camera follows player navigation, never an injected position. Native Chromium touch events pass through the browser’s hit testing, pointer capture and release. For each actual WebGL 2 UI composition retain canvas and page PNG separately. Ultra uses direct canvas evidence; a headless WebGPU page capture can be black. The script writes local hashes and diagnostics below evidence/local, never the distribution tree.

The zero-based battle route queues Q before held J, then requests the next skill every 45 input ticks. The combat engine chooses whether to accept each request. Assert the actual second swing, full meter, two earned R events and victory instead of granting resources. The digest covers every fixed tick’s pose-independent gameplay state. A UI or presentation edit must not change that digest without explicit gameplay review. Fixed frame stepping must not be presented as a performance result.

### Isolated timing

`QUALITY=Balanced node tools/benchmark.cjs` uses real RAF and an ephemeral profile. The optional local HTML argument fixes the release under test; the script hashes it before and after. Compare lobby and battle separately. Draws and Chromium JS heap are inspected only at the interval boundaries. Do not run with gallery exports, screen capture, other GPU benchmarks or profiler queries. JS heap figures may be unavailable or quantized; they omit driver texture storage, resident GPU memory and surrounding browser overhead.

### Vạn Ảnh uses the simulation's own first strike

The shot samples the existing R phase, not a second wall clock or a pause. At the first active instant in artTiming.r the insert ends. During anticipation, project the animated eyes to the lens plane, limit the camera's proximity to guards by relative distance, and back up on a narrow display to include the raised wrist. The first strike can hit behind a reversed cast; the sweep therefore follows the affected span instead of pointing into empty space. The hidden tracking camera continues to advance and blends fully back before recovery. An existing spare light scalar confines the foreground/background treatment to the shot; it never writes the user's exposure. Reduced motion bypasses the cut and its stage treatment.

The capture route queues Q before holding J, requests Q/W/E/R through actual input, and waits for the real meter to fill. The combat-step digest excludes camera state by design. An alternate replay holds ArrowRight only on frame 682; compare that digest only to the matching opposite-input replay. Touch-sized duel profiles use keyboard events; the independent phone-only path dispatches native touch input. Shot samples and compositor screen grabs are not a GPU timer.

### Mobile retaining courses
The court includes one continuous, splayed stone apron on the foreground side of the walk plane. Neighboring sections share the same profile at each station; face seams are inset into the color and joints stagger across courses. All new geometry is below the walk surface, bundled into the existing court draw and excluded from the reflection mesh list. It does not change the original combat boundary, camera, control positions or device insets. The ray test checks the actual winding of its triangles behind the lower phone UI, including low, wide camera sweeps and the legal limits of player travel.

### Paver runoff and parallax

The cap fan packs a centre-to-edge ramp and a slab flag in existing spare texture coordinates. Clamping jitter on short chipped corners keeps all 1,576 cap triangles outward; the complete deck uses the same index list as the stepped support. A channel beside the rear outlet, two transverse troughs and one near-dais fan pick up rain preferentially. Porosity breaks the bank, with damp roughness distinct from actual mirror weight.

High, Cinema and Ultra may spend up to seven gradient-preserving depth samples on dry creases, referencing a 6 mm virtual depth. Fade against distance, wet core and cap edge. No new material image, vertex attribute, surface pass, collision shift or floor silhouette displacement. Smooth, Balanced and Auto use the normal response alone. The tile switch writes to the shared scene uniform before each backend reuses that region for blur. Surface QA: CHECK_SURFACE=1 FLOOR_ONLY=1 SLASH_FRAMES=1 WIDE_ONLY=1 QUALITY=High node tools/gallery.cjs. This captures f33–51 through game input, with actual mirror-off companions and a normal-only control at f41.

### Primary-button capture and independent inputs

Only a primary mouse on the battle canvas starts a tap. A hold contributes another attack source beside the keyboard and touch button. Up, cancellation, capture loss, releasing the left button of a chord, blur and mode changes all retire that source. Pause/retry clear all held input; a new run also retires the previous guard hint. The Settings guide and README expose the new action.

Use CHECK_LAYOUT=1 MOUSE_ATTACK=1 node tools/gallery.cjs for the full desktop route plus touch controls. Use CHECK_LAYOUT=1 TOUCH_DUEL=1 PHONE_WIDTH=320 PHONE_HEIGHT=568 node tools/gallery.cjs and repeat at 740×360 for coarse-pointer layout with keyboard replay. The layout assertion waits for the transient hint to settle. The separate default phone route dispatches actual Chromium contacts, including a two-pointer cancel.

### Live second-strike geometry

Retain a finite 123 ms world-space sample history. Differentiate the root and tip independently in simulation time. Limit each tangent by the adjacent chord speeds and stop it at reversal. Hermite interpolation creates three or five subintervals without waiting for the next joint pose. Age is interpolated from the original timestamps; duplicate hitstop timestamps are not enqueued. The mirrored and main pass draw the same mesh. The art-directed attack crescent, ultimate strokes, timing, collision, color and post effects do not change. Tests sweep 30/60/120/144 Hz, bound vertex count and opacity, and check a frozen frame and a fixed-view curvature gate.

### Output targets and allocation census

The draw path reads CSS extent, device pixel ratio, actual render scale and quality every frame. It does not need an observer to force a replacement on first delivery. A different device always prepares a new complete target group even at the same resolution. Real WebGL loss and restoration can be exercised with CHECK_RESTORE=1 in browser verification.

The disposable budget tool counts the texture dimensions, layers, mip levels and buffer sizes requested through WebGL 2/WebGPU. It tracks API object releases and device retirement, not actual VRAM, driver padding, compositor allocations, CPU heaps or FPS. Removing the duplicate layout replacement drops seven redundant offscreen texture allocations at the first layout on the tested Wide route. A backend change still keeps old and new groups alive briefly to preserve rollback.

### Planar attachment transaction

Use one full-sized mirror color/depth pair when enabled or a 2×2 binding-compatible placeholder when disabled. Prepare a replacement outside the live target list. GL checks framebuffer completeness synchronously. WebGPU pops validation and allocation scopes before yielding, then waits for both results. Publish dimensions, preferences and new views together only if the latest request still owns the same device and target group. Release the old attachments and refresh bind groups after success; unwind partial or superseded allocations on failure. Retry once against a resized or replaced group, never attach the retired views.

CHECK_MIRROR=1 exercises simulated fault responses on real temporary WebGL 2 and WebGPU browser graphs. It never deliberately exhausts device memory. The same option checks real persistence through Settings in a separate ordinary-time profile. Full viewport changes and backend replacements continue to rebuild complete groups.

### Worn votive stone

One extra closed 32-point course, about six millimetres of varying camber, follows the existing chip field. Blend normals around the rubbed lip using adjacent profiles and retain flatter normals on fracture cheeks. Project UVs along the original flat face to avoid a mineral-grain axis switch. Water height and the silhouette of the base are unchanged. Keep the whole garden in one geometry batch; rerun tools/bake-skylight.cjs after occluder edits.

INTRO_ONLY=1 with CHECK_SURFACE=1 captures the first dolly at two positions, a reflection-off control, a normal-only control on supported tiers, the gate, valley and title. The clock is sampled at fixed times, not benchmarked during capture.

### Resolved HP presentation

A hit event retains the nominal amount and also carries the actual decrease in HP after clamping. In battle only, the optional layer groups consecutive enemy hits within 360 ms per receiver (maximum window 1.48 s). Pool three DOM slots and retire a label 620 ms after its last confirmed hit. Drop it when a projected gaze, windup, blade, forearm, control or another label blocks the outboard position. Reduced motion holds the anchor and prevents the rise. Do not queue a new timer or trigger a sound, change combat or read DOM geometry per frame.

CHECK_DAMAGE=1 enables readout validation during gallery and ordinary playthrough runs. The former checks the earned combo and cinematic suppression; CHECK_OVERKILL=1 checks the capped total or CHECK_CLEAR=1 restarts at the same contact three times to test pause, camera and HUD clearing. The latter writes only an isolated temporary profile and verifies both saved states, reload, mute and reduced motion.

### Per-receiver impact classification

The initial visual profile covered confirmed, unguarded, non-heavy attack1, attack2 and air1 receivers. The W extension below handles one heavy skill separately. The 79 ms pulse curve and game events are unchanged. A 117 ms class lifetime lets the near-hand and outline light die away with the residual scene strike. Pack the class by current actor slot into the unused splash.w scene lane and reset it on every draw before blur reuses the lane. The material response uses edge facing and distance to the impact instead of uniformly whitening the receiver. This adds no draw or render target. Do not infer an actor's class from the last global hit when multiple actors share a tick.

CHECK_IMPACT=1 verifies ordinary, heavy, R and three naturally guarded contacts against the emitted hit events, including a two-receiver batch, on the full public-input gallery route. Pair with REDUCED=1 TOUCH_DUEL=1 PHONE_WIDTH=375 PHONE_HEIGHT=667 QUALITY=Balanced for a narrow control. The motion comparison is a fixed-step evidence run, independent of the ordinary RAF benchmark.

### Late opaque scenery

In the main color pass only, draw the original grove, ruins, grass and garden, then characters and their cloth, then the original court and finally the middle and far banks. Preserve near coplanar order, especially the paving and its trim; a floor-first trial produced an actual depth-tie defect. Keep the reflection, shadow, transparent, particle and post lists unchanged. The optimization uses the existing reversed depth test, not a painter's algorithm or distance-dependent asset removal.

A separate diagnostic build sampled asynchronous GPU elapsed queries on an Intel Vulkan-backed WebGL 2 device at 1280×720 Balanced (1152×648 main, 518×292 mirror), four before/after pairs in rotated order per lens. No dropped or disjoint query. Median opaque ms for lobby, battle and valley were 11.703→7.299, 12.069→7.458 and 7.889→7.367. Median submitted GL ms were 16.783→12.678, 17.045→12.785 and 11.777→11.232. The valley delta was not positive in every replicate. Never add timings measured on different frames, and never convert this probe to an FPS claim. The separate ordinary browser benchmark uses the actual offline artifact and no GPU query or readback. The last three reports also kept the slowest twelve frames after sampling.

### Keep the sight line through the fringe

Run tools/check-skin.cjs to replay the rig. It includes tools/check-fringe.cjs, which transforms the rigid J03 hair triangles into head space through their actual inverse bind, transforms the study camera back to the same space each frame, and tests the moving corneal pigment centre and four nearby points against those triangles. The check includes the blink, without treating the lid as a hair occluder. It is specific to this rig, camera rail and rigid-hair material, not a general screen-space visibility solver. Verification still needs the actual rendered eyes from both backends.

### Reproduce the short-screen checks

The normal HUD has no per-frame layout query. A DOM size observer measures the health group and action bar on a size change only, keeping the regular arrangement whenever it fits. It does not invalidate render targets. Insets remain CSS env values in production. A two-column pause menu on short screens follows the same DOM and Tab order. Its grid is centered inside the left and right safe edges, not around the center of the physical display.

Native browser touch and a long battle stress two different things. From the project root, after an offline build:

```sh
PHONE_WIDTH=568 PHONE_HEIGHT=320 ROOT_TEXT=150 SCREEN_DPR=1 SAFE_AREA=1 QUALITY=Balanced PHONE_ONLY=1 node tools/gallery.cjs
PHONE_WIDTH=568 PHONE_HEIGHT=320 ROOT_TEXT=150 SCREEN_DPR=1 SAFE_AREA=1 QUALITY=Balanced TOUCH_DUEL=1 CHECK_LAYOUT=1 node tools/gallery.cjs
```

The first sends real browser touch events through CDP and checks resize-safe targets and return focus. Use ROOT_TEXT=125 SCREEN_DPR=2 for the second size profile. The second command deliberately replays the ordinary keyboard Q/W/E/R and J sequence in a touch-layout viewport so we can repeat the same earned double-digit combo, guard window and victory. It is not a claim that a human won a battle on a phone. Both screenshot the actual DOM over the rendered stage. The automated guard test waits for the entrance animation, then checks all neighboring rectangles and the actor axis at three world heights. It retains the frame if the test fails. Root text percentage is a test-only CSS multiplier on the game’s computed base, not whole-page zoom.

### Split bedding and decoded occlusion checks

rainFolds now displaces 36 existing grid points, using two lateral tapers. The inner course is recessed and its paint darkened; both ends merge back into the old wall. No new index, triangle, surface type, random draw or texture layer. The gorge bake changed 363 direct and 177 overhead samples. The separate courtyard bake remained byte-identical.

When terrain or static occluders change, regenerate with `node tools/bake-gorge.cjs`. The verifier also executes `node tools/bake-gorge.cjs --check`: build again from authored geometry, compare decoded samples to the committed asset, write nothing and fail on stale content, independent of deflate encoding. The check first failed on the stale height map, then passed after regeneration.

### Two court lanterns: source occlusion on solid materials

The proximity term for the two court wicks used distance alone. At mesh construction, take the local direction from each top vertex to its own wick and fade the back-facing mask through the underside. For these static STONE and IRON vertices alone, negative tex.w reduces that proximity term; the darkest setting leaves 13% on slate and 10% on bronze for a warm return. Other lights, shadow maps, halos, the floor and the paper surface do not use this marker. This is a limited art-directed light proxy, not a dynamic visibility solution.

A pre/post construction comparison found 384 marked vertices (272 slate, 112 bronze), no moved points or changed indices, identical light records and equal dynamic geometry at 7.25 s. The new regression fails on the old asset and checks that any negative static STONE/IRON markers remain in the two roof bounds, both top materials block the source and both emitters remain open.

### Forelock visibility on 1001

Run `node tools/bake-brow.cjs` after editing the face or the Plume rig, then rebuild. Verification recomputes the table in memory. It uses the actual neutral head transform and 9,107 projected triangles from the rigid front hair, not the simulated tail. Three wide directional samples × 24 subrays each, with 0.6 mm self-contact bias, yield a sparse set of blocked-ray counts. Of 1,585 eligible receiving vertices, 936 on the head and 476 on the brow get nonzero transfer. The moving brow carries its resting weights: this is a local approximation, not dynamic ray tracing.

The mesh keeps the same stride. Three 5-bit counts occupy the spare visibility lane of selected opaque skin vertices, offset by one so normal untagged skin passes through. Unpack and interpolate by skull-local light direction before raster interpolation. No new texture, pass, pose slot, position or joint changes. Lids, eye shells, mouth and Scarlet do not take the data. The existing moving light chart still governs large-scale light/shadow separation.

### A stop panel is not a new world frame

Only the real-time WebGL 2 route may reuse the presented scene in pause, defeat and victory. Keep the normal audio/UI updates and clock but do not feed the adaptive resolution or FPS display with callbacks from still panels. The game scene’s time is frozen. The next frame must be fresh whenever mode, explicit preference, focus loss/visibility, page restoration, effective target dimensions, live attachment or device identity changes. The reflection target is always replaced with its graph, even when reflections are off. Nothing copies or saves a texture. Explicit captures and WebGPU continue to render.

Run `node tools/check-stop.cjs` for a fresh desktop browser’s actual hold, resize, repaint, EV and defeat/retry checks. For timing use `QUALITY=Balanced node tools/benchmark.cjs` separately, without image capture, tracing or contention. Its post-run `retryEdges` lists the ordinary sampled intervals just after the mode boundary, not click-to-presentation time.

### First encounters use the atlas worker's waiting time

On first contact each opponent kit would build a synchronous CPU mesh. Reuse the exact play key (kind, palette slot) by enumerating the authored waves. Three fiend slots plus Scarlet and the Oni total 11,227,464 bytes in sealed CPU vertex and index buffers. This payload is retained **earlier**, including for a player who only visits the lobby. The first actual draw still owns GPU uploads. The preflight cannot create actors or GPU resources, emit game events or advance simulation.

Only the 1024 atlas path does this. Smooth and compact Auto keep on-demand construction. Yield an event-loop task before each kit. A completed transfer or failure wins even if the browser suspends a tab's timers; never start another model after completion. A synchronous build already running cannot be interrupted. If the maps finish particularly early, the rest of the roster stays lazy.

The benchmark reads existing timestamps after the timed workload. The first stored positive-delta RAF timestamp is a startup proxy including navigation, not a physical paint time. Look at 0–1.2 s and 4.7–6.5 s of the first Battle, before the ordinary measured field, and 9.8–10.6 s from the measured J-held replay. These are approximate encounter windows, not direct event IDs. Keep the 12 s lobby and ≥30 s active rate, stop/retry boundary, target sizes and heap observations separate. Never pool a diagnostic trace build into these samples.

### Cold generation: reuse calculations, never authored pixels

The atlas is still generated inside the offline worker. One lattice row is interpolated horizontally once; vertical interpolation uses the unrounded binary64 results. The brocade reuses a quarter-side square, not a prefiltered image. Keep each yarn phase along the whole diagonal and retain the exact per-axis crossing function. Rounding to Float32 before the final channel write is not a supported shortcut.

Only four slices require a height field. Initialize the neutral XY normal on the atmospheric slice and leave its scalar channels untouched until the court bake writes into it. Stone bilinear samples reuse two eight-number arrays and the three one-byte masks use 256-entry tables. The paired packed mip reducer treats alternating bytes as independent 16-bit lanes with enough space for 4 × 255 + 2 before shifting. The views alias the whole worker-owned, tightly packed RGBA8 buffers; no extra mip storage is allocated.

Explicit work arrays for side N: remove 3 × N² × 4 height bytes; add 8 × (540N + N²/16 + 3N − 1 + 16 + 768) bytes for the lines, pattern, diagonal/axis phases, taps and masks. At 1024 this is −7,604,104 bytes (−7.25 MiB), at 512 −784,264 bytes (−0.75 MiB). This compares declared typed-array backing sizes only. It excludes VM allocations, residency, stage lifetimes and browser/driver overhead. It is not a measured decrease in peak JS heap or GPU memory.

**Reproduce the differential check.** Supply two local snapshots to `node tools/check-atlas.cjs before.html Legue-Of-Sm.html`. Both transactions must produce the same SHA-256 of every actual worker output view (size, kind, bytes, digest) on the same browser. Each level contains every one of the seven layers. Compare a regular worker and an explicitly restricted one without OffscreenCanvas and DecompressionStream, both at 1024 and 512. The script observes worker transfer; it is not used in the performance run.

### Cutout foliage in the sun pass

Both native backends alpha-test the actual dry and green albedo clusters at 0.38 in the depth pass. Derivatives are formed before the varying discard condition, with the same repeating trilinear sampler used by the main surface shader. Check the LEAF class before forwarding the array layer. Other vegetation, stone, textiles and skinned material channels retain opaque shadows. No additional draw, texture allocation, exposure or camera change.

Camera-target rounding to quarter metres changed the phase of the entire sun map as the lens drifted. Instead keep the reverse-Z light origin and depth plane fixed and translate the two projected axes in integer shadow texels independently. The central receiver stays within half a texel per axis. Static points preserve fractional light-space phase up to floating-point error. This is map stabilization, not temporal filtering.

Tests exercise 1,155 aims per distinct preset resolution with Float32 matrix uniforms, including the old −1.125 m boundary. They also inspect triangle-coherent layer assignment on the real grove, garden and ruins streams. Compare moving lobby and close gate shots with shafts enabled and disabled to distinguish direct sunlight from secondary beam brightness.

### Compact opponent staging and the offline reserve worker

The initial atlas choice, not later quality-menu changes, selects the preparation policy. At 1024 retain the existing CPU schedule. At 512, during the atlas wait, prepare only slot 1 of the first fiend (1,821,800 bytes of packed buffers) if the material promise has not already resolved. Materialize repeated fiends on first use by copying the vertex stream and rebasing the single rigid bone index by 32 slots per copy. Their immutable indices are shared; the two copies avoid 297,168 CPU bytes of duplicate index storage. If the authored fiend ever gains a secondary indexed influence, the exact direct-build tests must fail before shipping.

A first Battle on the compact path starts one local reserve worker. It creates the missing Ronin and Oni meshes (5,762,064 bytes total) and transfers ownership of their arrays. A late reply never replaces an already drawn mesh. Errors, malformed replies, timeout, success and non-persisted page hide retire the worker and revoke its URL. If unavailable, drawing still builds the same body synchronously. No new loading gate, GPU upload policy, input wait or combat clock. The packed geometry arrives earlier during live play and construction uses temporary memory. The build resolves the pinned Three.js source barrel in both bundles to omit its unused renderer. Total HTML shrank from 8,242,335 to 8,135,760 bytes.

**Differential proof.** Run `node tools/check-reserve.cjs before.html Legue-Of-Sm.html` against the immediately preceding package (29989ac). Use the same browser for both sides: a draft comparing Node geometry against Chromium yielded different floating-point vertex hashes, so that is not an accepted control. All 16 startup and ten first opponent buffer digests matched across the original, Smooth, compact Auto, 1024 Balanced and a controlled reserve-worker refusal. Each reached wave three and retried without spawning a second reserve job. This observer is separate from the plain timing harness.

### Load handoff on 1001's ordinary strike chain

Only the pose consumes this correction. For a grounded three-hit chain, split the nominal advancing drive from player steering. Hold a load-side contact in world space, roll from heel to toe at the boot's actual dimensions, then bring the other leg forward on a lofted path. Bound the swing against the last drawn ankle and project it back onto a reachable knee arc. Large turns may surrender the pin rather than extend the shin or teleport the ankle. Ease the release into an interrupt, dodge or the idle stance. The battle actor, timing, collision and hit system are not driven from the corrected pose.

**Reproducible guard.** `npm test` covers the old grounded slide, heel lift and a rapid diagonal turn. `node tools/check-skin.cjs` also runs the action witness against the embedded Travel mesh. For each positive-time advancing ordinary-attack sample (root travel >2 mm), require at least one corresponding outsole vertex to remain within 0.1 mm horizontally and within 5 mm of the deck across adjacent samples. The active vertex may move from heel to toe across a span; this is not one permanent pin. The straight, left-facing and full scripted duel routes at 60 Hz returned 29/29, 37/37 and 518/518 qualifying intervals. In the standard duel, all 63,005,520 inspected clothing-edge samples stayed inside the 0.5–1.5 rest-length band. Intentionally abrupt inputs are a separate stress suite: the two sampled rapid turn sequences retained a corresponding planted vertex in 112/131 and 241/292 advancing intervals. Do not extend the normal-route finding to every turn.

Pairing uses the same number of 1/60 s game steps, not display refresh. 492 recorded High samples across the three-hit chain, a second front-camera diagnostic, reverse drive, earned duel intervals and rapid turns preserved the non-pose history. The 25 zero-time holds preserved the blade and feet. 131 Ultra samples agreed on the actor and lens path. Actual held-J and touch tests also ran outside that motion fixture.

### One runoff path under the rain basin

The lip owns the release point. Sanctuary derives bead position and ring radius from absolute time, so pausing or returning to a view does not create a second impact. The bead falls under gravity with a small lateral drift; the landing ray finds the exposed gutter surface before the deck. A shallow film shares the stone channel geometry and uses the existing reflection pass only when enabled. The local mesh replaces fourteen triangles with 530, within the same static batch. Rain and rings reuse the atmospheric draw.

Rebuild the diffuse court field with `node tools/bake-skylight.cjs`. Verification now runs the read-only `--check` and fails a stale field. The controlled rebuild changed 111 of 98,304 bytes, at most nine codes; the format and allocation did not change.

### Anchored sedges and an unchanged wind pass

Within the existing static grass batch, 574 loose two-triangle shoots give way to 105 tapered leaves and eleven low beds following the joints. The whole batch changes from 18,576 to 16,684 vertices and 6,192 to 6,778 triangles. The old stream still consumes the same seeded samples. Each new leaf transports its cross section along its arc and stores negative stiffness in unused static LEAF UV.z; zero preserves the old movement on all other leaves. The same vertex function feeds beauty and shadow. The new test probes root cover and samples collar travel, edge normals and the play-area boundary over a full sway.

The court bake changes by more than two byte codes only behind the fight strip (z ≤ −2.94 m at texel centers, measured to two decimals). Other pixels can still change through actual shadows, reflection and staging. There is no new texture, material identifier or pass.

### A closed sleeve and a supported inner crest

The right gathered sleeve closes on its existing shoulder seam with a 28-triangle fan. Only the top closes; the wrist stays open. The turned tape and its two pressed edges use the same Blender point attribute. They begin on joint 28 and blend in up to 26.5% of joint 4. The inner facing stays with the crest. The tape and underside move together. Five new surfaces add 982 triangles; the original 98 Bracers primitives retain their geometry, UVs, skinning and bind transforms. Nearby ambient colors are rebaked. Across all four clothing sets there are now 67,213 vertices, 114,020 triangles and 23,957 weighted vertices. The format, shading, joints and draw count stay the same. The standalone build gains 76,244 bytes.

The regular skin check now probes the cap and follows five lines halfway between the front and underside of the folded band. Each must start inside the facing, enter the sleeve once, and avoid the second layer. A callback in the existing duel test samples the same legal inputs, including 97 W ticks (57 airborne) and 154 R ticks. With the original sleeve the cap check fails; with the rigid precursor it fails during W. A separate review used the captured WebGL palette and checked both outer paths as well as the center of each strip. The legal full and opposite-facing routes yielded 1,255 and 565 center paths, respectively, without one passing through the second layer. These sampled paths are not a claim that every triangle in every possible pose is disjoint.

### Lobby lighting without a second grade

The existing eight lanterns reuse three vertex lanes on their glowing paper: pane-local horizontal and vertical coordinates plus a transmission weight. Only stationary LIGHT with a positive paper weight uses it; the fourth lane stays free, and the earlier roof-backing mask on stone and bronze remains separate. The two nearest fixed warm pools and all eight lamp halos retain 32% intensity at full lobby weight. A radius around the near maple reduces direct warmth only on the autumn leaf layer. This falloff is in world space, including mirror rays. The shader uses the negative range of viewDir.w for this blend; the ordinary battle value remains nonnegative. The weight follows the existing camera transition and freezes with the photo, not a post-exposure adjustment. No new targets, textures, passes or geometry. +1,239 bytes in the offline build.

### Timing investigation on the preceding package

Two like-for-like Balanced runs on c1576d5f (1280×720 output, 1152×648 internal, native Intel WebGL 2) still showed lobby p95/p99 of 33.4/50 ms. Counting 49.8 ms and above to include timestamp rounding, 19 of 802 lobby intervals and 23 of 2,202 battle intervals were late. Separate instrumented runs found 38 of 41 late intervals followed a callback already starting over 10 ms after its animation timestamp. None immediately followed the regular GL error check or a layout read over 2 ms. A similar initial buffer group preceded both 33.4 and 50 ms intervals. AC power, package samples 47–52 °C, no increase in package throttle count; not GPU temperatures or physical-display measurements. This does not isolate one stage as the cause. No renderer shortcut or diagnostic removal followed from the correlation.

### W: put the shine at the point of contact (2026-12-16)

This is a material distinction, not a damage class. A real, unguarded **hit** from the heavy W launcher enables the existing focused return on armor and on 1001. An attempt, miss, guarded hit, or player hurt event cannot enable it. W still uses the same damage, hitstop, sound, tip, trail, camera and particle paths. The contact pulse retains its original 79 ms curve. A separate receiver flag lasts through the existing 117 ms point light envelope, so a fading white armor pulse cannot refill the entire receiving body with blue at the end of hitstop. The narrow edge glint and the small patch around the hit still catch that light. This is not a reduction in the point light supplied to the rest of the scene.

The low eight bits of `splash.w` represent focused contacts; the high eight select the W receivers, slot by slot. Keep the integer word exactly representable in the high-precision float uniform, validate slot IDs 0–7 and clear it with all frame fields. Reflection and beauty consume the same word. The post-process blur uses this field later for a different purpose. No target, draw or binding added. A full duel and a three-slot renderer fixture protect simultaneous slots, ordinary hits, guards and expiration.

When judging a short hold, observe the tick itself. Grab canvas PNG bytes in the same browser evaluation as the 1/60-second step, before any same-time redraw or settings change. Check the backend frame counter advances exactly once and the presentation clock advances by that interval, including ticks on which combat pauses. Use separate takes for mirror-off and other material toggles. Deterministic readback is for artwork and behavior, never a frame-rate measurement.

### West lantern — per-view aperture and spill

In scene uniforms, viewDir.w now distinguishes the moon-gate view (2), ordinary battle weight [0,1] and lobby blend [−1,0). Rebuild this lane on every draw, including mirrored views. Only stationary emissive paper in the existing west-lamp chart uses the gate cue. Its existing centered wick and darker returns continue through a graded top edge under the overhang. The two west glow quads lose upward spill with the elevation of the eye relative to the wick; keep their radii, pulse, position and color. This is a local art-directed approximation, not a second bounce pass. No new geometry, sample atlas, branch in combat rules, extra render submission or switch in the rail. Recheck the chart bounds and GLOW ownership tests if the lamp moves.

### Live combo backing

The existing flex row remains the only layout box. An isolated negative-z, pointer-transparent pseudo-element carries a feathered wash under the text. Show it above 366 CSS px on square or tall screens or from 540 px wide; exclude the tight HUD. The old combo visibility still owns presentation. To check a future change, compare the number and caption with the background captured at the same position, time, exposure and scale. Test the guard hint with a two-digit count, plus a short landscape where no backing should render.

### Compact landscape combat flow

Let the vitals and combo occupy two rows of the battle grid only in the short-landscape interval. The first row keeps the 82 px minimum in the sampled short view; enlarged vitals grow it. Allocate leftover header width to the noninteractive mark. Anchor the temporary hint to the measured four-target toolbar width and leave the actual controls absolute under the same scene root. Move the independently enabled frame meter to the joystick column. Match real touch and the settled Settings animation before judging bounds; an in-flight translation does not define a settled hit zone.

### Opt-in geometry witness

The separate browser utility reads exact index and vertex uploads, native palette and uniform data from the shipped WebGL2 path. It compares uploaded EBOs by kind and stable pose slot, as slot IDs may be reused on the next wave. The original surface vertex shader feeds transform feedback in a diagnostic context; no call edits the game pose. A same-evaluation direct image grab uses the live drawing buffer. These are not production render passes. Blender in a fresh background process handles direct GLB import and works with exported posed fields; new output directories are required. See the asset checklist for scope and intentional seams.

### Offhand pattern rest positions

When the two original authored offhand surfaces are placed in Blender, keep their previous points for calculating bind influence. Shape only the central sleeve field and its carried stitch; the existing shoulder and hem do not move. This preserves exported skin slots, weights and indices without counter-deforming combat, and lets the source AO bake follow nearby cloth faces. The opt-in native witness and pure W/R windows remain the gate; no pipeline or shader changes.

### Outer court comparison

Run `node tools/court-read.cjs evidence/local/court/stock` with a copy of the standalone package named `Legue-Of-Sm.html` in that directory. Repeat with a second folder and compare `scene.json` and the actual PNGs. This harness dispatches ordinary keyboard and pointer input to the shipped game. The output includes a 1280 × 720 High pass and a 375 × 667 Balanced touch layout with keyboard input. Only selected ticks draw to the framebuffer. The other ticks still advance the game but suppress WebGL draw, clear and blit calls. Compare the camera, state digest, hero, wave and actual fight outcome. Inspect the scenery at 348, 765, 774, 993 and 1225. Frame numbers count from entry into combat and start at zero.

`FILM=1` records two video ranges at one frame per two simulation steps. The game clock advances at 60 Hz. Keep timing results from the separate, unmodified RAF benchmark. The still and video modes do not measure display FPS.
