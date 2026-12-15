# The travelling coat — 1001

This is original, metre-scale costume geometry, not a skin or pose taken from a game.
The approved drawing stays outside the repository. The package contains the editable quad
surface generator and the portable GLB. A clean clone only needs the GLB to play.

## Repeat the export

In a fresh Blender process (tested with 5.3):

```sh
blender -b --factory-startup -Y --offline-mode --python-exit-code 2 \
  --python "$PWD/art/atelier.py" -- --bake
blender -b --factory-startup -Y --offline-mode --python-exit-code 2 \
  --python "$PWD/art/travel.py" -- --bake
blender -b --factory-startup -Y --offline-mode --python-exit-code 2 \
  --python "$PWD/art/bracers.py" -- --bake
blender -b --factory-startup -Y --offline-mode --python-exit-code 2 \
  --python "$PWD/art/plume.py" -- --bake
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

### Cowl brush

The two woven pieces on the left shoulder have one original glTF shape key,
`CowlBrush`. Sparse position and normal deltas follow the same physical pull.
The rest of the garment and Scarlet Ronin are unaffected. At runtime the two
pieces have a single skin joint. Their unused second influence pair and the
integer part of the tint store the shape without adding another vertex buffer.
The same displacement participates in reflection, depth, shadow and beauty.

`node tools/check-skin.cjs` also runs a bounded hand-contact check. It measures
actual glove vertices against the live dyed folds and tests the bodice margin
with a grid through the shoulder. This is a clearance test, not a general cloth
collision solver. Recheck the 4.48–4.64 s turn in the independent 1001 study
whenever changing the upper coat, palm, individual fingertips or wrist.

### Glove tips and the upper shoulder plate

The four relaxed fingers turn independently away from the palm. Their pads,
creases and nail beds are a continuous surface. The cap at either end uses an
oriented triangle fan, including on the thumb. In the exported GLB the nail
material and UV seams split vertex indices; `tools/check-contact.cjs` welds
*exactly identical* rest-space coordinates, then checks edge use, winding and
Euler characteristic on all ten distal shells. It also rechecks the thumb brush
and clearance of the other pads. This says nothing about whole-body collisions.

Only the outer face of the `lamella` swatch on joint 28 gets the two hairline
inlays, a small echo of the two loose scarf ends. The importer computes outward
orientation in the joint bind frame. The shader resolves the grooves from panel
UV, varies the finish inside, and fades them as their projected width shrinks.
No extra mesh, texture, light or pass is needed for the inlay itself.

### Eye acting and portrait light

The silhouette of each eye is a skinned curved shell. Its two corner fans
meet the lids without degenerate quads. The iris lives in head coordinates in
millimetres, not on a second moving patch. A blink changes aperture without
squashing the pupil. The lash strip retains its physical thickness while
closing. Directional light controls a single specular point on each iris.
The iris looks away and back, before a separate lip and cheek lift. Aim and
expression channels only affect 1001; the scarlet character keeps her design.

The four columns of `src/face-field.js` are original contour abscissae in
millimetres, indexed by physical height. Edit them in nested light order.
The worker computes signed distances to the piecewise linear curves before
mip generation. In the shader the light rotates into the skull basis. Blend
distances, then threshold with a derivative-sized soft margin. The facial
plane remains blended with the modeled nose, cheekbones and mouth; using a
flat threshold over the whole face loses the nose in the fully lit view.

Keep the same lens in quarter, fill, shadow, low, profile and closed-eye
checks; the correct focal plane is the average of the two corneas measured
down the view axis, not a Euclidean ray to the head. The reduced-motion
override still disables depth-of-field blur. The public intro remains scenic.

### Hair and silk

The plume exports MikkTSpace tangents. The importer reconstructs the bitangent
of each combed lock from its tangent sign and normal, packs that direction beside
the low-range dye in the staging buffer, then skins it through the same two-joint
window as the position. Soft anisotropic bands follow the strands instead of
switching facets. Three spring-driven frames (17, 30 and 31) follow the skull.
The crown, temple ornaments and knot stay attached to the head. The two scarf
streamers instead solve 27 constrained spans each in world space, with a
twisting, rolled cross-section and separate frayed ends.

## Rain court

`node tools/bake-skylight.cjs` rebuilds the 256 × 96 linear ground receiver map from
the static sanctuary geometry. The bake samples 96 cosine-weighted upper-hemisphere
directions against projected triangle footprints and estimates one diffuse return
plus steady lantern spill. It is not a path-traced lighting solution; it does not
resolve moving characters or local reflections. The worker maps the result into
the unused normal/roughness data of the atmospheric layer. Shadows, sloped sunlight,
surface roughness, sky, depth-of-field and planar reflection remain live in both backends.

The distant cliff pass has a second receiver: `node tools/bake-gorge.cjs` projects
the shelf, tower, tree and bridge geometry twice, towards fixed sunlight and straight
up. The material worker unpacks these two height fields into a spare texture-array
layer; pixels compare them against world height for direct shade and skylight shelter.
Run both lighting bakes after moving any static mountain structures. They do not
replace hero/contact shadowing or reflection cameras.

The 128 × 128 mineral skin uses cropped interiors from the CC0 *Rock Tile Floor*
by Charlotte Baglioni at Poly Haven. Original and working-copy hashes, licence and
modifications are in `assets/textures/mineral-grain-128.credit.json`.
`node tools/stonepack.cjs <working-copy-directory>` reproduces the packed derivative
when those inputs and ImageMagick are available. A normal build only reads the packed file.
