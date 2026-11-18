const fs = require("node:fs/promises");
const path = require("node:path");
const { withAppBuildGradle, withDangerousMod } = require("expo/config-plugins");

module.exports = function withFdroidUnsignedRelease(config) {
  config = withDangerousMod(config, ["android", async (modConfig) => {
    const assetsDirectory = path.join(modConfig.modRequest.platformProjectRoot, "app/src/main/assets");
    await fs.mkdir(assetsDirectory, { recursive: true });
    await fs.copyFile(
      path.join(modConfig.modRequest.projectRoot, "assets/OFL.txt"),
      path.join(assetsDirectory, "OFL.txt"),
    );
    return modConfig;
  }]);

  return withAppBuildGradle(config, (modConfig) => {
    const contents = modConfig.modResults.contents;
    const releaseBlock = contents.match(/release\s*\{[\s\S]*?\n\s*\}/);

    if (!releaseBlock) {
      throw new Error("Could not find the Android release build type in app/build.gradle");
    }

    if (!releaseBlock[0].includes("signingConfig signingConfigs.debug")) {
      return modConfig;
    }

    modConfig.modResults.contents = contents.replace(
      releaseBlock[0],
      releaseBlock[0].replace(/^\s*signingConfig signingConfigs\.debug\s*\n/m, "")
    );
    return modConfig;
  });
};
