using UnityEngine;

namespace Afterfall
{
    /// <summary>
    /// Applies conservative platform defaults. Attach to the bootstrap object in
    /// the Afterfall entry scene; gameplay and rendering assets remain scene-owned.
    /// </summary>
    [DefaultExecutionOrder(-1000)]
    public sealed class AfterfallPlatformBootstrap : MonoBehaviour
    {
        public enum PlatformOverride
        {
            Auto,
            PC,
            Mobile
        }

        [SerializeField] private PlatformOverride platformOverride = PlatformOverride.Auto;
        [SerializeField, Range(24, 60)] private int mobileFrameRate = 30;
        [SerializeField, Range(30, 240)] private int pcFrameRate = 120;
        [SerializeField, Range(10f, 150f)] private float mobileShadowDistance = 28f;
        [SerializeField, Range(20f, 300f)] private float pcShadowDistance = 100f;

        private void Awake()
        {
            Apply();
        }

        public void Apply()
        {
            bool mobile = platformOverride == PlatformOverride.Mobile ||
                          (platformOverride == PlatformOverride.Auto && Application.isMobilePlatform);

            QualitySettings.vSyncCount = mobile ? 0 : 1;
            Application.targetFrameRate = mobile ? mobileFrameRate : pcFrameRate;
            QualitySettings.shadowDistance = mobile ? mobileShadowDistance : pcShadowDistance;
            QualitySettings.lodBias = mobile ? 0.7f : 1.5f;
            QualitySettings.maximumLODLevel = mobile ? 1 : 0;
            QualitySettings.skinWeights = mobile ? SkinWeights.TwoBones : SkinWeights.FourBones;
            QualitySettings.antiAliasing = mobile ? 0 : 2;
            QualitySettings.streamingMipmapsActive = true;

            Debug.Log($"AFTERFALL: Applied {(mobile ? "Mobile" : "PC")} baseline " +
                      $"({Application.targetFrameRate} FPS cap, shadow distance {QualitySettings.shadowDistance:0}m).");
        }
    }
}
