# PHC Radio for Android

This Expo / React Native app is kept separate from the Vite web app in the repository root. It targets Android and uses Expo Audio's native media service for background playback and lock-screen controls. It also displays live track metadata, artwork and a 20-song history.

## Development

Install dependencies and start Metro:

```sh
npm install
npm run start
```

To install the native app on a connected device or emulator, run:

```sh
npm run android
```

Regenerate the Android project after changing Expo config plugins:

```sh
npm run prebuild:android
```

The generated `android/` directory is tracked so the native source is available for review and source-based builds. To create the unsigned release APK locally, use `cd android && ./gradlew assembleRelease` with a compatible Java runtime and Android SDK installed. Release APKs are left unsigned for downstream signing by F-Droid. The local debug variant remains signed with Android's development key.

## Stream Settings

The default stream and metadata endpoints match the web app. To override them locally, copy `.env.example` to `.env` and change `EXPO_PUBLIC_STREAM_URL` and/or `EXPO_PUBLIC_METADATA_URL`.

## Validation

```sh
npm run lint
npm run typecheck
```

Background audio and lock-screen controls require a custom Android build; Expo Go does not include this app's native foreground media service. Playback, notifications and lock-screen behavior still need validation on a physical Android device.

## Localization and F-Droid

The interface follows the device or per-app language setting for Portuguese and English; other languages currently fall back to English. Release preparation and outstanding F-Droid review items are tracked in [F-DROID.md](./F-DROID.md). The app is MIT-licensed; the bundled Lobster font retains its SIL OFL 1.1 notice in the source and Android assets.
