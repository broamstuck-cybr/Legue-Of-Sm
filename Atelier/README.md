# Fitting studio

The review archive includes the fitted GLBs and the build inputs. Use Blender 4.3.2 with its bundled Python, a separate Python with NumPy, Pillow and SciPy, and ImageMagick convert. Run from the project root. The fitting scripts rebuild the character from a different CC0 beta VRoid source and the motion channels of a CC0 animation library. The game loads only the fitted assets.

```sh
mkdir -p Atelier/cache
blender -b --factory-startup --python-exit-code 1 -P Atelier/groom.py
python3 Atelier/fitting.py
python3 Atelier/stonework.py
cd Moonpass
npm run check
```

For a GitHub checkout alone, inputs are optional for a game rebuild. See Moonpass/Notices/Source.md for the source VRM and SHA-256. Place it in Atelier/Input/Source.vrm. Use Preproduction/Motion/Moonpass-M.glb as Motion.glb, the Poly Haven rock tile maps under their original names, and fabric_pattern_05_col_01_1k.jpg and fabric_pattern_05_nor_gl_1k.jpg as weave.jpg and weave-normal.jpg in that directory. Never import anything from _deprecated.
