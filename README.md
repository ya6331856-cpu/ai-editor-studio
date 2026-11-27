# AI Editor Studio

Android-first photo and video editor with selective, non-destructive AI editing.

## Current status

This repository currently contains the first Flutter app shell and a GitHub Actions workflow that generates Android platform files, analyzes the Dart code, runs the widget test, and builds a **debug APK** in the cloud.

The app is an early foundation only. Media import, timeline editing, playback/export, backend, credits, and AI processing are not implemented yet.

## Build without a computer

1. Open the **Actions** tab in this repository.
2. Select **Android APK**.
3. Tap **Run workflow** and choose the `main` branch.
4. Wait for the workflow to finish successfully.
5. Open the completed run and download the `ai-editor-studio-debug-apk` artifact.
6. Extract the ZIP on your Android phone and install the APK. Android may ask you to allow installation from that file app.

A push to `main` also starts the same workflow automatically.

## Local development

Requires Flutter stable and Java 17 for Android builds.

```bash
flutter pub get
flutter analyze
flutter test
flutter build apk --debug
```

## Product principles

- Original media is preserved.
- Editing should be non-destructive and reversible.
- Normal manual editing should not consume AI credits.
- AI processing happens only when the user requests it and confirms the displayed credit cost.
- Provider API keys must never be embedded in the mobile app.
- No paid API, subscription, or infrastructure is enabled without explicit approval.

See [Product Foundation](docs/PRODUCT_FOUNDATION.md) for the phased product and technical scope.
