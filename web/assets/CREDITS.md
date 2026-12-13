# AFTERZONE asset provenance
All six committed GLBs are CC0 by Quaternius. Models sourced via https://github.com/danvanderboom/Aetherium/blob/main/samples/unity/Aphelion/ATTRIBUTIONS.md and https://github.com/Touhid-HZ/shooter-asset-library (rifle from 50 low-poly guns). Original names: Astronaut, Animated Robot, Robot Enemy Flying, Mech, AssaultRifle2-1, Scifi Crate. These are stylistic interim assets, not original photorealistic designs. Optional detailed rigged Space Marine by Grab3D, CC0 https://grab3d.com/models/characters/space-marine/ — fetched at build time, served locally if successful. No paid generation used. Three.js is MIT. Models are not guaranteed to have all required animation clips; weapon placement and animation retargeting require visual QA.

## Verdant Pass v0.6

The ten models under `meshy/` were supplied by the project owner in this chat. Nine Meshy exports contained geometry without materials, textures, skinning or animation. Their vertex colours were baked for this playtest; the characters use a procedural skeleton and IK. These are prototype materials and procedural poses. The 9mm retains its supplied textures; the presentation plane was removed and emissive brightness was corrected. Source names and SHA-256 hashes are recorded in `meshy/manifest.json`. No third-party licensing claim is made for user-supplied files.

These files are served directly by the game. Startup no longer fetches a character from another website. The earlier six Quaternius assets remain in the repository; the crate is still used for loot.

## Verdant Pass v0.9

Character front/back previews are rendered from the owner's supplied meshes. The character geometry retains 60,000 triangles each with smooth normals; colours remain prototype vertex colours because no texture maps were supplied. Recorded weapon effects and CC0 source credits are documented in [audio/CREDITS.md](audio/CREDITS.md).
