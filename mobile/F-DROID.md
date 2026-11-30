# F-Droid release preparation

The Android application ID is `io.github.phcavalcante.phcradio`. The repository license is MIT (`../LICENSE`); the bundled Lobster font is separately licensed under SIL OFL 1.1, with its notice copied into the generated Android assets by the config plugin. Store metadata is under `fastlane/metadata/android/`; the F-Droid recipe draft is under `fdroiddata/metadata/`. Review all bundled assets and npm/Gradle dependencies again before submitting a release.

## Build path

- Keep `android/`, `package-lock.json`, Expo configuration, and config plugins in source control.
- F-Droid builds must use the repository source and local Gradle wrapper. EAS profiles are only for developer testing and are not part of the release path.
- `withFdroidUnsignedRelease` removes the template debug signing from release builds. EAS injects credentials for developer APKs; F-Droid provides its own signing.
- A tracked native project alone does not prove that F-Droid can reproduce the build. Validate `fdroid build` with the pinned Node, npm, JDK, Android SDK, Gradle, and offline dependency sources before requesting inclusion.

## Review items before submission

- Publish a tagged source revision. The recipe draft points at the current public commit; configure the release tag and keep the version name/code in Expo config, Gradle and metadata aligned. Increase the code for every update.
- Move `fdroiddata/metadata/io.github.phcavalcante.phcradio.yml` into the separate `fdroiddata` repository and update it based on `fdroidserver` checks. The recipe is only a draft until it builds there.
- The app's core playback depends on hosted Zeno stream and metadata endpoints. The draft declares `NonFreeNet` for that dependency and `NonFreeAdd` for optional Spotify search links. Review these declarations with F-Droid maintainers. Artwork is optionally fetched from Apple's iTunes Search API.
- Capture screenshots on a device or emulator and place them in `fastlane/metadata/android/<locale>/images/phoneScreenshots/`. Store title, descriptions, icon and initial changelog are prepared under `fastlane/metadata/android/`; verify all copy before submission. Add a public support contact if available.
- Test lock-screen playback and supported Android languages on a device. `fdroid lint` passes for the draft recipe; a full F-Droid source build and device validation remain pending. The `fdroid` launcher needs `PATH=/usr/bin` in this environment because it is installed for a different Python interpreter than the shell's default. APK generation is being handled separately.
- F-Droid's current inclusion policy asks for at least three months of active development, unless the project can show existing users, prior F-Droid maintenance, or an event-related exception. The first public mobile commit is dated 2026-11-21, so document an applicable exception or wait until the project meets this criterion before applying.

## Permissions

The generated manifest currently needs internet access, audio settings access, and Android foreground-service permissions for media playback. Avoid adding permissions that are not required by a user-visible feature.
