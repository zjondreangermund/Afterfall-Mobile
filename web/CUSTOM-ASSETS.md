# v0.4 custom character integration
Place the two optimized GLB files at web/assets/cyberpunk-raider.glb and web/assets/pistol-9mm.glb. Both are required; the existing v0.3 raider stays playable until both are present. The source Cyberpunk model contains a skeleton and A-pose only, so the new locomotion, two-arm reach, aim, recoil and reload are procedural. The normalized gun is anchored at its grip; the source display plane and detached display magazine were removed. The mobile HUD now has Aim, Run and Crouch buttons; keyboard uses WASD, shift, right mouse, C. Visual tuning of hand contact and gait remains required. User-provided assets: licensing not independently verified. No paid generation or external asset upload service.
Expected optimized GLB Git blob SHAs:
- cyberpunk-raider.glb: 24f488967e58c5c44c5c86d0289d439c4642abbc
- pistol-9mm.glb: 6ce6124866b2bd37c5b115c6ed0a8448be7e8f5e
