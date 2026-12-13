# Verdant Pass 0.6 — uploaded-model playtest

Existing web branch: `afterzone-web`. Existing Railway service: `afterzone-web` in AFTERZONE. Unreal sources and `main` remain separate.

A 90 × 90 m single-player jungle extraction raid uses all ten supplied GLBs. Choose Frontier Operative or Rugged Vanguard and Iron Viper Carbine or 9mm Sidearm on the deploy screen. Their selection and the existing shelter balance persist in browser storage. The giant Ancient Jungle Sentinel tree, Jungle Stone Arch, Muddy Jungle Trail and Research Facility are placed as landmarks. Six Ironclad Arachnid / Iron Wasp Gunship enemies patrol the jungle.

Colours: slate-blue and charcoal Frontier clothing; olive and tan Vanguard clothing; moss-green foliage, brown bark and mud, grey stone and concrete; gunmetal and olive machinery with copper accents. The pistol uses its original textures. Meshy files were untextured static meshes; character motions use a small procedural skeleton, and robot bodies use movement/bob rather than authored animation clips.

Controls: WASD, mouse look, click/Space fire, E loot/extract, R reload, H heal, Shift sprint, right mouse aim, C crouch. Touch: left joystick, drag right to look, action buttons. Loot one or more crates and call extraction inside the north green beacon. Stay there five seconds to bank salvage. Raids last six minutes.

All files are committed and hosted by the game. The model download total is below 10 MB, compared with approximately 105 MB of supplied files. Geometry was decimated with baked colours, then compressed with Meshopt; pistol textures are capped at 1024 pixels. At most two assets decode concurrently. Ground is flat; the uploaded trail is sunk into the base terrain. Landmark collision is derived from horizontal mesh slices and shared by movement, shooting and radar. This is a compact prototype map.

Validation: `npm test` checks ten self-contained/material-bearing GLBs, compressed character decoding and finite motion bounds, all loot/enemy/extraction route reachability at a 0.35 m player radius, and weapon selection, shooting, reload, loot, extraction and shelter persistence. JS syntax and `git diff --check` also pass. Coloured assets and character poses were inspected with Blender CPU renders. Interactive GPU testing was blocked because the preview browser could not create a WebGL context; phone performance and the final GPU-rendered gameplay still require device playtesting.

Preparation tools in `Tools/Web/`: `prepare_meshy.py` runs in Blender with the original upload directory; `place_meshy.py` runs before compression; `compress_meshy.mjs` requires development tools `@gltf-transform/core`, `@gltf-transform/extensions`, `@gltf-transform/functions`, `meshoptimizer`; `prepare_pistol.mjs` additionally requires `sharp` and accepts the original pistol path. These tools are offline preparation tools; runtime depends only on Three.js.
