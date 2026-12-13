# Verdant Pass 0.9 — character detail and recorded weapon sound

The two selectable characters are the supplied Frontier Operative and Rugged Vanguard Meshy exports. Both source meshes have backpacks. Their source filenames and SHA-256 hashes remain in `web/assets/meshy/manifest.json`; no substitute character was introduced.

## Character quality

The previous conversion reduced approximately 149k / 159k source triangles to 24k each. Both characters now retain 60k triangles and use smooth normals. Welding shared vertices reduces GPU vertices from 71,996 each to 29,958 / 29,942, and compressed download sizes fall from 579,600 / 592,112 to 288,484 / 293,012 bytes. Backpack colours distinguish the bags from the jackets. This is a geometry and file-size improvement, not a measured phone FPS result.

The nine supplied Meshy exports contain no texture maps, materials, skeletons or animation clips. Their colours remain prototype vertex colours; a textured export is required to reproduce a textured source preview. The supplied 9mm is textured. Character animation remains procedural.

The deployment screen shows actual rendered front and backpack views of each current character, with female/male labels and a view switch. `Tools/Web/character_previews.py` renders these previews from prepared geometry before compression.

## Weapon sound

Six hosted MP3s provide two pistol reports, two rifle reports and distinct mechanical reload effects. Sources are CC0 firearm recordings and handling Foley; provenance, source commits and processing are in `web/assets/audio/CREDITS.md`. These are representative recorded effects, not recordings of the fictional Iron Viper weapon. Total MP3 payload is 69,852 bytes.

`web/weapon-audio.js` preloads recordings, unlocks Web Audio on Deploy or Test Gunshot, decodes once and overlaps capped independent voices. A compressor manages peaks. Reload sound follows the 1.35-second reload and stops at raid end. Sound mute is persistent. Test Gunshot uses the selected weapon. MP3 and WebP MIME types are served explicitly.

## Validation

- 16 Node tests: hosted GLBs, decoding and character bounds, enemy behaviour, camera collision, gameplay/save retention, new audio routes, decoded samples/variants/reload/mute/voice cap, and four character previews.
- Browser: both character choices, front/back switching, previews loading at 480 px wide, both weapon selections and recorded audio loading to Audio ready.
- Browser 3D rendering could not be verified because this cloud browser cannot create a WebGL context. No phone GPU or FPS claim is made.
