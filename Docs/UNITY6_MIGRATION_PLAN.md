# Afterfall — Unity 6 PC + Mobile Migration

## Decision

Afterfall will be rebuilt in Unity 6.3 LTS for PC and Android from the outset. The Unreal Engine 5.8.3 project remains preserved as the source archive and reference implementation.

## Current repository reality

The repository's root project is still Unreal Engine 5.8.3 (`AfterfallMobile.uproject`, `Source/`, `Content/`). This branch introduces a parallel Unity project at `Unity/AfterfallUnity/`; it does not claim that Unreal gameplay or assets have already been converted.

## Terrain asset integration

The account-owned **Unity URP Terrain | Terrain Sample Project 1.0.3** is a separate Asset Store package (approximately 2.83 GB in the Package Manager screenshot). It is not included in Git. Import it into the Unity project through Package Manager > My Assets, then use **Afterfall > World > Integrate URP Terrain Sample** to create a non-destructive copy of a candidate demo scene under `Assets/Afterfall/Scenes/TerrainIntegration/`.

The copied scene is a staging scene, not yet the final Deadwater Basin map. Inspect:
- terrain dimensions and height scale;
- terrain layers, grass/detail prototypes and tree prototypes;
- URP renderer and volume dependencies;
- lighting, reflection probes and post-processing;
- collision and navigation suitability;
- memory, draw calls, shader variants and GPU instancing on target devices.

Do not replace the final gameplay scene until those checks pass.

## Platform targets

### Android baseline
- First device: Samsung Galaxy A15.
- Initial target: stable 30 FPS; 33.3 ms frame budget.
- URP; no Lumen/Nanite equivalents or expensive full-screen effects.
- Mobile material variants, compressed textures, LODs, occlusion and distance-tier AI.
- Keep dynamic shadow casters, transparent particles and real-time lights limited.
- Profile a representative encounter, not an empty terrain.

### PC
- Scalable 60 FPS baseline with higher frame-rate options on capable hardware.
- Higher shadow distance, LOD bias, texture quality and effects through quality tiers.
- Keyboard/mouse and gamepad input.

### Shared design
One gameplay codebase and one content pipeline, with platform-specific quality tiers and input schemes. Avoid separate PC/mobile game logic unless a platform capability requires it.

## Milestones

1. **Unity foundation (this branch):** Unity 6.3 project shell, URP/Input System/Cinemachine/AI Navigation dependencies, safe terrain-scene staging wizard, platform bootstrap.
2. **Terrain validation:** import the purchased sample, stage a copy, inspect scale/materials/lighting/collision, then create the first Afterfall test map.
3. **Player migration:** bring across the existing player mesh, rig, animation clips and audio; rebuild movement, camera and interaction in C#.
4. **Combat slice:** weapons, health/damage, loot, extraction and one enemy encounter.
5. **Leaper migration:** reuse compatible Blender exports and animation assets; rebuild AI/state logic in Unity.
6. **Performance and controls:** touch UI, PC keyboard/mouse/gamepad, Galaxy A15 profiling, PC quality tiers.
7. **Content expansion:** Scout, Tracker, Bastion, POIs, extraction variants and multiplayer after the single-player combat loop is stable.

## Acceptance gates

- Unity project opens and resolves packages without compile errors.
- Terrain sample scene can be copied without modifying the source package or original Unreal project.
- Player stands on terrain with correct scale, collision and animation.
- Android build runs on Galaxy A15 at a stable 30 FPS in the representative combat scene.
- PC and mobile use the same gameplay rules with appropriate controls and scalable graphics.

## Known limitations

The GitHub branch cannot import the private Asset Store package into the user's Unity project. The user must import it through their Unity account. No Unity editor compilation, scene rendering, Android build or device profiling has been performed by this repository change.
