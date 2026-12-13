# Verdant Pass 0.10 — reduce mobile drawing work

The supplied phone screenshot reports 10 FPS. This update addresses unnecessary rendering work while retaining the current character and environment geometry, colours, materials, textures, lighting and audio.

## Cause and change

In 0.9, each detailed tree occupied an instance in both near and far batches. The inactive level used a zero-scale matrix, but the GPU still submitted its vertices. Both batches disabled frustum culling. Decorative foliage and rocks were also submitted as world-sized batches.

The forest now stores immutable source transforms and compacts visible instances into each existing batch, setting its actual `count`. Only one level is selected per tree; a 21–24 m hysteresis band prevents flicker near the old 22 m boundary. Camera rotation, translation and FOV changes refresh visibility. Padded bounding spheres preserve objects crossing the edge of the view. Instance colours are copied with matrices and restored correctly when turning back. The same approach is used in the owner's CRANK scenery renderer.

Static shadows bake from the full near tree population before visibility compaction, once. The normal frame then uses the compacted scene. This preserves shadows from trees outside the current view. Enemy meshes and procedural poses outside the padded view are skipped; enemy AI, visibility checks, damage and leap attacks continue normally.

## Measured submission reduction

A CPU scene check uses the actual compressed tree assets, production layout and a portrait camera near spawn, looking north. These are submitted geometry counts, not a phone benchmark:

| Work | 0.9 | 0.10 |
| --- | ---: | ---: |
| Tree triangles | 907,996 | 122,250 |
| Scenery instances | 2,725 | 1,014 |

The scene contains 53 detailed trees. The sampled view selects 3 near and 24 far instances. Character meshes remain at 60,000 triangles; no asset GLB or texture is changed.

## Graphics choices

The deployment panel offers Auto, Quality and Performance. The choice persists under a new preference key without changing existing saves. These modes change raster resolution only. On mobile Auto starts at a pixel ratio capped at 1.25, lowers toward 1 after sustained slow frames and recovers after sustained headroom. Quality retains the previous 1.5 cap; Performance uses 0.85. Desktop ratios remain bounded. Long pauses and hidden tabs are ignored by the controller. Shadows, model detail and texture assets remain the same in every mode.

## Validation

19 automated checks pass, including the previous gameplay, character pose, audio, save, camera and enemy tests. New checks cover instance counts and colour restoration after turns, empty-batch recovery, bounded resolution adaptation and the production forest submission budget. JavaScript syntax and whitespace checks pass.

The local Chromium wrapper has no installed browser binary. The previously used cloud browser lacked WebGL. No phone FPS improvement or final GPU appearance is claimed from these CPU checks. Deployment and live served runtime files are checked after publication.
