const {
  withAndroidManifest,
  withProjectBuildGradle,
} = require("expo/config-plugins");

function withNotifeeForegroundService(config) {
  config = withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    manifest.$["xmlns:tools"] = "http://schemas.android.com/tools";

    const app = manifest.application?.[0];
    if (app) {
      app.service = app.service || [];
      const existing = app.service.find(
        (s) => s.$?.["android:name"] === "app.notifee.core.ForegroundService",
      );

      if (existing) {
        existing.$["android:foregroundServiceType"] = "microphone";
        existing.$["tools:replace"] = "android:foregroundServiceType";
      } else {
        app.service.push({
          $: {
            "android:name": "app.notifee.core.ForegroundService",
            "android:foregroundServiceType": "microphone",
            "tools:replace": "android:foregroundServiceType",
          },
        });
      }
    }
    return mod;
  });

  config = withProjectBuildGradle(config, (mod) => {
    const notifeeMaven =
      'maven { url "$rootDir/../node_modules/@notifee/react-native/android/libs" }';

    if (
      !mod.modResults.contents.includes("@notifee/react-native/android/libs")
    ) {
      mod.modResults.contents = mod.modResults.contents.replace(
        /allprojects\s*\{\s*repositories\s*\{/,
        `allprojects {\n    repositories {\n        ${notifeeMaven}`,
      );
    }
    return mod;
  });

  return config;
}

module.exports = withNotifeeForegroundService;
