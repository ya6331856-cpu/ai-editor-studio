# AI Editor Studio

An Android-first photo and video editor focused on precise, selective AI editing of media imported by the user.

## Current stage: local photo editor foundation

The app now includes:
- Device gallery image selection and camera capture entry point
- Local photo preview and editing workspace
- Rotate left/right, horizontal flip and center-crop presets (Original, 1:1, 4:5, 16:9)
- Brightness, contrast and saturation controls
- Undo for recent adjustment actions and reset
- Separate export to the device photo gallery
- Image processing in a background isolate
- Cloud-built arm64 Android debug APK published to a reusable GitHub Release

Supported image formats for editing are JPG, PNG and WebP. Other formats may display in the system picker but are not guaranteed to decode in the editor. Video editing, AI operations, accounts and credit purchases are not implemented yet.

## Product rules

- Preserve the original source media; export a separate copy.
- Manual editing and export use no AI credits.
- AI processing will only run when the user explicitly requests it and sees the cost.
- No paid service, API or upgrade without owner approval.
- Never ship provider API keys inside the Android application.

See docs/PRODUCT_BLUEPRINT.md for the full product direction.

## Cloud build

Open the repository's Actions tab to inspect a build. The latest testing APK is published at the android-debug-latest GitHub Release. This is a debug build, not a Play Store release.
