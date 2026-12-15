# The travelling coat — 1001

This is original, metre-scale costume geometry, not a skin or pose taken from a game.
The approved drawing stays outside the repository. The package contains the editable quad
surface generator and the portable GLB. A clean clone only needs the GLB to play.

## Repeat the export

In a fresh Blender process (tested with 5.3):

```sh
blender -b --factory-startup -Y --offline-mode --python-exit-code 2 \
  --python "$PWD/art/atelier.py" -- --bake
node tools/check-skin.cjs
npm run build
```

The script clears its scene. Do not run it from a Blender session with unsaved work. Its
12-direction BVH pass bakes nearby textile occlusion into vertex colour, not global light.
Materials remain in linear light; their fabric, leather and lacquer responses are evaluated
in the browser. The exported mesh has indexed surfaces, UVs, smoothed normals, joint
indices, normalized weights, one armature and the corresponding inverse bind matrices.

## Deformation contract

- A positive Y metre is up and positive Z is front. All files share that bind pose;
  the loader rejects inconsistent joint origins. The export uses at most two influences
  per vertex. The GPU blends the corresponding two position and normal transforms in
  the same stage for the main image, reflection and shadow.
- The full neutral armature is a shared layout, **not** an active-joint count. The check
  reports precisely which transforms the current GLBs actually consume. Head features,
  rigid ornaments, simulated trailing fabric and the combat state machine are independent.
- The CPU strain gate checks exported edges longer than 2 mm across the entrance and
  sampled combat phases using the actual runtime pose. It measures change in length, not
  self-intersection or visual quality. Inspect the shoulder at the launcher apex, the left
  sleeve during the scarf adjustment, and both feet at contact in real renders as well.
