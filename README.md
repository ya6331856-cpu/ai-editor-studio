# AI Editor Studio

Android-first photo and video editor focused on precise, selective AI editing of media imported by the user.

## Current stage

Stage 0: product blueprint, lightweight Flutter app shell and free cloud debug-build workflow. This is not yet a functional media editor: import, timeline, export, AI processing, accounts and credits are not implemented.

## Principles
- Preserve the original media.
- Change only the user-selected target; protect all other regions.
- Keep AI edits non-destructive with preview, masks/layers, undo and versions.
- Manual editing and export cost zero AI credits.
- Run basic editing locally wherever practical.
- AI provider keys must never be shipped in the app.
- No paid service or upgrade without explicit approval.

See docs/PRODUCT_BLUEPRINT.md for scope and milestones.

## Cloud build
Open Actions, run Android debug APK, then download the APK artifact from the completed run.