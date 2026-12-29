# Afterfall Unity 6 migration workspace

The Unity project lives in `AfterfallUnity/`. It is kept beside, not in place of, the original Unreal project at the repository root.

## Open the project

1. Install Unity **6.3 LTS (6000.3.x)** with Windows Build Support (IL2CPP), Android Build Support, Android SDK & NDK Tools, and OpenJDK.
2. In Unity Hub, choose **Add > Add project from disk** and select `Unity/AfterfallUnity`.
3. Let Package Manager resolve URP, Input System, Cinemachine and AI Navigation.

## Import the purchased terrain sample

The Asset Store package is account-owned and is not committed to Git. In the opened Unity project:

1. Open **Window > Package Management > Package Manager** (or Window > Package Manager).
2. Select **My Assets**, choose **Unity URP Terrain | Terrain Sample Project**, and click **Download** if needed, then **Import**.
3. Import its content into the project. Do not overwrite existing project settings when Unity prompts unless the prompt is specifically for required URP package dependencies.
4. Wait for all shaders and assets to finish importing.
5. Run **Afterfall > World > Integrate URP Terrain Sample**.
6. Select the terrain sample's demo scene and create a separate Afterfall copy.

The wizard never overwrites the sample or an existing Afterfall scene. The copied scene may still reference package assets; keep the Asset Store package installed.

## Platform baseline

Add `AfterfallPlatformBootstrap` to the persistent bootstrap object in the Afterfall entry scene. It applies a conservative 30 FPS mobile baseline and a scalable PC baseline. These are starting caps, not a performance certification. Profile the representative combat scene on the Galaxy A15 before changing mobile defaults.

## Migration safety

- The Unreal project and its content remain intact at the repository root.
- This Unity workspace is a new parallel implementation, not a conversion of Unreal assets or code.
- Reuse original meshes, textures, animation exports and audio where their source files are available and licensing permits.
- Rebuild gameplay code in C#; Unreal C++ and Blueprint logic cannot be imported as Unity gameplay code.
- Do not commit the 2.83 GB Asset Store sample package or Unity Library/Temp/Obj build caches.
