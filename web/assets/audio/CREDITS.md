# AFTERZONE weapon sound sources

Runtime clips are edited **CC0 1.0** recordings and foley, not the previous oscillator gun tone. They are gameplay effects rather than claims of exact firearm/model authenticity.

## Pistol shots

- Original recordists: Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney, The Free Firearm Sound Library.
- Recorded source: Walther PPQ 9 mm near microphone plus a quiet mid-distance tail.
- Prepared excerpts: `p226-report-0.wav`, `p226-report-1.wav`, `p226-tail-0.mp3` in [hard-lines audio](https://github.com/yegors/hard-lines/blob/main/public/audio/README.md).
- Original collection/license: https://opengameart.org/content/the-free-firearm-sound-library
- Changes for AFTERZONE: combine a quiet natural tail, trim, peak-master, fade, encode mono MP3 at 44.1 kHz / 96 kbps. Runtime files: `pistol-shot-1.mp3`, `pistol-shot-2.mp3`.

## Rifle shots

- Original recordists: the same Free Firearm Sound Library team; collection CC0 1.0.
- Source edits: `Sounds/Weapons/Rifle/Fire1.opus` and `Fire2.opus` in [OpenSpades Free Assets](https://github.com/DeathByDenim/openspades-free-pak/blob/1e6b28721a2e5e51f84a572d101079bf186c66d5/License/Credits-pak001-Free.md).
- Changes: trim, peak-master, fade and encode mono MP3. Runtime files: `rifle-shot-1.mp3`, `rifle-shot-2.mp3`.

## Reloads

- SpringySpringo: [Gun reload sounds](https://opengameart.org/content/gun-reload-sounds), recorded airsoft mechanisms, CC0. Mirror source `Sounds/Weapons/Rifle/RaiseLocal.opus`.
- zer0_sol: [Handgun reload sound effect](https://opengameart.org/content/handgun-reload-sound-effect), CC0. Mirror source `Sounds/Weapons/Rifle/ReloadLocal.opus`.
- Mirror credits/commit: the OpenSpades source linked above.
- Changes: fit magazine/slide handling to the existing 1.35 s reload; layer the rifle mechanism into the rifle sequence; master and encode mono MP3. Runtime files: `pistol-reload.mp3`, `rifle-reload.mp3`.

License reference: https://creativecommons.org/publicdomain/zero/1.0/

The six mastered clips total about 70 KB. `manifest.json` records their output hashes and durations. `Tools/Web/prepare_weapon_audio.py` records mastering operations.
