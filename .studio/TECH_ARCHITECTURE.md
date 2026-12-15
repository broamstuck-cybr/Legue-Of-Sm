# Legue Of Sm — Architecture and migration gates

Baseline code ad74b51 (README and RAF tools), visuals 068b990. Preserve modular, buildable offline pipeline: native GLSL/WGSL, Three.js math, JS/ESM + esbuild, not TSL, Vite, TypeScript or a full ECS. A TSL prototype may proceed in scratch only after generated shader parity, performance, tested local-file delivery and fallback are proven.

| Component | Actual boundary |
|---|---|
| Startup and preferences | src/main.js orchestration; controls.js, ui.js, ui.css, page.html; tools/build.cjs emits self-contained HTML including Worker, fonts and local assets. tools/browser.cjs/README reproduce the offline package and browsers. No runtime network or service required. |
| Simulation | combat.js fixed 120 Hz DOM-free simulation with effects, camera and audio as consumers. camera.js/director.js own presentation time and separate default world vs actor rails. Diagnostic capture step is deterministic, normal browser RAF different. |
| Rendering | render.js controls layouts, target lifetimes, adaptive scale and backend. gl.js native WebGL 2, gpu.js native WebGPU, paired shaders.js, math.js reversed projection. GL RGBA16F where supported else RGBA8; WebGPU native Ultra with capability gate; reversed near/larger and clear 0. Output is ACES-style fitted curve then SDR transfer, not display HDR. |
| Pass order | Sun shadow → wet planar mirror incl. linked FX → beauty and depth → scatter/bloom → tone/present. Sole/contact terms, fog and directional baked data; no general ray-traced GI, SSR, dynamic HDR display or fully dynamic time-of-day claim. |
| Procedural world | materials.worker.js produces packed maps and mip payload off-thread; stonepack.cjs, bake-skylight.cjs, bake-gorge.cjs and assets/light store authored static light/height. world, gorge, valley, garden, moongate, stone are separate composition/mesh responsibilities. Current worker 512/1024 presets; larger sizes only evaluation. |
| Character | character, atelier, face, wardrobe, pose, mesh plus original model asset and art/README. Weighted parts, hand-authored proportions, directional hair sheen and procedural secondary motion. Do not claim all requested spring collisions, SDF and outlines already shipped. |
| Audio | audio.js synthesizes weather/score/combat; lazy unlock by browser gesture, volume settings, film-only tail isolation verified in scratch/browser. Check merged source before claiming exact distributed capture checksum. |
| Evidence | tests/, tools/check-shaders.cjs, render-smoke.cjs, playthrough.cjs, check-motion.cjs, benchmark.cjs. Record before/after on pinned package SHA; evidence/local excluded from Git. One code owner, integrator only writes package and named private checkpoints. |

## Extension contracts

1. Material ABI: version proposal separately from existing shader channels. Original face SDF separate from albedo and world atlas; keep color sRGB and control data linear. Proposed R=AO, G=shade/crease threshold, B=metal/specular response, A=ramp choice, plus explicit roughness and height fields. Deterministic seed/dimensions/mips, bounded allocation, validation, typed-array transfers and cancellation. World atlas must never be silently repacked based on this proposal.
2. Shader & terrain: validate GLSL/WGSL with same angle/exposure/toggles, actual offscreen >1.0 samples, next to native presentation check; stress failing GPU upgrade to preserve previous state. Check signed normals, world and as-tested depth semantics, and memory/performance from each candidate. Safe POM only on selected interior surfaces (not edges), with finite step count, grazing guard, and near/far LOD.
3. Performance: isolate shadow, mirror, beauty and post; test culling, smaller reflection updates or tighter caster bounds first. Preserve feet/weapon reflections and visible cloth detail. Measure 1280×720 normal RAF with >=12 s stable lobby and >=30 s battle plus warmup, repeat same machine/workload/quality; record median/p95/p99, >=50 ms hitches, attainable resolution, adapter/driver/browser, memory and per-pass GPU timings only where actually measured. Benchmark Auto and Balanced separately. Fixed capture/render-still timing never validates FPS.
4. Verification: npm test, npm run verify -- --cpu, then dedicated native PROOFS=1 REQUIRE_HDR=1 REQUIRE_WEBGPU=1 npm run verify; use tools/benchmark.cjs separately without other GPU jobs. Six-angle HUD-on/off proof, stress actions and explicit failures recorded before commit. Never merge ripped art, unknown-license code or compiled donor packaging. Private user repo and prior games stay untouched by experiments.

### CowlBrush stream / 1001

Packed glTF 2.0 POSITION and NORMAL sparse morphs deform the folded scarf and rolled lip before skinning. The two panels are spine-only. Their unused secondary influence fields store X delta plus one and Y delta; integer tint lanes encode normal XYZ and Z delta. Fractional values retain actual dye and occlusion. The rendering paths use one existing uniform component for the brush curve. This changes no texture units or draw submissions. `check-skin.cjs` includes 216 shoulder clearance rays and a refitted tree over actual dyed cloth triangles to check the matching finger skin across the gesture.

### Distal shells and one inlay

The shoulder mask uses only material `lamella` on the upper rigid plate. UV.z, a free slot only on that single-bound panel, stores a signed orientation converted to [0,1]. A separate material branch carves two tapered UV lines using distance, derivative-aware thickness, a normal offset and a roughness change on the exterior. The fade does not affect the metal silhouette. The paired signatures are new original artwork, not a copied emblem.
