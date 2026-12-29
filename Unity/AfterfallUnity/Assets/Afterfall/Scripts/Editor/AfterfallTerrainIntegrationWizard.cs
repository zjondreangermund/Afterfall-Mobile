#if UNITY_EDITOR
using System;
using System.Linq;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace Afterfall.Editor
{
    public sealed class AfterfallTerrainIntegrationWizard : EditorWindow
    {
        private const string OutputFolder = "Assets/Afterfall/Scenes/TerrainIntegration";
        private string[] scenePaths = Array.Empty<string>();
        private int selectedScene;

        [MenuItem("Afterfall/World/Integrate URP Terrain Sample")]
        private static void Open()
        {
            GetWindow<AfterfallTerrainIntegrationWizard>("Afterfall Terrain");
        }

        private void OnEnable()
        {
            RefreshScenes();
        }

        private void OnGUI()
        {
            EditorGUILayout.LabelField("Afterfall — Terrain Sample Integration", EditorStyles.boldLabel);
            EditorGUILayout.HelpBox(
                "This tool stages a copy of a sample scene inside the Afterfall project. " +
                "It does not overwrite your existing scenes or modify the Asset Store package.",
                MessageType.Info);

            if (GUILayout.Button("Refresh imported sample scenes"))
                RefreshScenes();

            if (scenePaths.Length == 0)
            {
                EditorGUILayout.HelpBox(
                    "No candidate scenes found. In Package Manager > My Assets, select " +
                    "'Unity URP Terrain | Terrain Sample Project' and click Import. " +
                    "Wait for Unity to finish importing, then refresh this window.",
                    MessageType.Warning);
                return;
            }

            string[] labels = scenePaths.Select(p => p.Replace("Assets/", "")).ToArray();
            selectedScene = Mathf.Clamp(selectedScene, 0, labels.Length - 1);
            selectedScene = EditorGUILayout.Popup("Source sample scene", selectedScene, labels);

            EditorGUILayout.Space();
            if (GUILayout.Button("Create safe Afterfall scene copy"))
                CreateSceneCopy(scenePaths[selectedScene]);
        }

        private void RefreshScenes()
        {
            scenePaths = AssetDatabase.FindAssets("t:Scene")
                .Select(AssetDatabase.GUIDToAssetPath)
                .Where(p => p.EndsWith(".unity", StringComparison.OrdinalIgnoreCase))
                .Where(p => p.IndexOf("terrain", StringComparison.OrdinalIgnoreCase) >= 0 ||
                            p.IndexOf("sample", StringComparison.OrdinalIgnoreCase) >= 0 ||
                            p.IndexOf("demo", StringComparison.OrdinalIgnoreCase) >= 0)
                .OrderBy(p => p, StringComparer.OrdinalIgnoreCase)
                .ToArray();
            selectedScene = 0;
            Repaint();
        }

        private static void CreateSceneCopy(string sourcePath)
        {
            if (string.IsNullOrEmpty(sourcePath) || AssetDatabase.LoadAssetAtPath<SceneAsset>(sourcePath) == null)
            {
                EditorUtility.DisplayDialog("Afterfall Terrain", "The selected source scene could not be found.", "OK");
                return;
            }

            EnsureFolder("Assets/Afterfall");
            EnsureFolder("Assets/Afterfall/Scenes");
            EnsureFolder(OutputFolder);

            string fileName = Path.GetFileNameWithoutExtension(sourcePath);
            string destination = AssetDatabase.GenerateUniqueAssetPath(
                $"{OutputFolder}/AF_{fileName}_Integration.unity");

            if (!AssetDatabase.CopyAsset(sourcePath, destination))
            {
                EditorUtility.DisplayDialog("Afterfall Terrain", "Unity could not copy the sample scene.", "OK");
                return;
            }

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            EditorSceneManager.OpenScene(destination, OpenSceneMode.Single);

            Debug.Log($"AFTERFALL: Created non-destructive terrain integration scene at {destination}. " +
                      $"Source remains at {sourcePath}. Review lighting, terrain scale, render pipeline and colliders before adoption.");
            EditorUtility.DisplayDialog(
                "Afterfall Terrain",
                "A separate integration scene has been created and opened. Your original scenes and the Asset Store sample remain untouched.",
                "Great");
        }

        private static void EnsureFolder(string path)
        {
            if (AssetDatabase.IsValidFolder(path))
                return;

            string parent = Path.GetDirectoryName(path)?.Replace("\\", "/");
            string folder = Path.GetFileName(path);
            if (!string.IsNullOrEmpty(parent) && !AssetDatabase.IsValidFolder(parent))
                EnsureFolder(parent);
            if (!string.IsNullOrEmpty(parent))
                AssetDatabase.CreateFolder(parent, folder);
        }
    }
}
#endif
