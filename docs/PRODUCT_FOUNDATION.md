# AI Editor Studio — Product Foundation

## Product definition

An Android-first photo and video editor for user-owned media. It is an editor with optional AI assistance, not a text-to-video generator.

Users import media, edit it manually, and optionally ask AI to make a specific change while protecting everything they did not ask to change.

## Non-negotiable product principles

1. Preserve the original source media.
2. Prefer non-destructive edits represented as layers, masks, parameters, and project state.
3. Keep ordinary editing available without AI credits.
4. Invoke paid/remote AI processing only after the user requests it and sees the credit cost.
5. Deduct credits only after a successful AI job; refund failed jobs.
6. Make AI output reviewable, adjustable, undoable, and versioned.
7. Do not put provider API keys in the Android application.
8. Do not add paid services or upgrades without explicit owner approval.

## Planned editing capabilities

### Manual editor foundation
- Import photo and video from device storage
- Project save/restore
- Preview canvas
- Timeline and tracks
- Trim, split, merge, crop, rotate, text, audio, filters
- Undo/redo and export

### Selective AI editing — phased
1. Photo background replacement/removal
2. Object removal
3. Outfit replacement
4. Video background editing and subject tracking
5. Natural-language command interpretation and AI Director assistance

AI must identify the requested target and protected regions. The app must show a preview before applying the result.

## Credit policy

- Manual editing, manual adjustments, undo, and re-previewing completed output do not consume AI credits.
- AI processing consumes credits only when a new remote AI job is run.
- Show the credit cost before starting.
- Reserve credits before processing, deduct on success, and release/refund on failure.
- Undoing a successful AI result does not automatically refund its processing cost.
- Credit purchases and paid AI provider integration are out of scope until separately approved.

## Initial technical direction

- Flutter: app shell, navigation, project UI, controls, and editor interface.
- Android native media layer: evaluate Media3 and FFmpeg-based components for playback, timeline operations, and export.
- Local project model: source asset references plus a non-destructive edit decision/state document.
- Backend: defer until authentication, cloud sync, AI job orchestration, and credit ledger are required.
- AI provider calls: backend proxy only; never embed provider secrets in the app.

## Current milestone

The first milestone is a buildable Android app shell and cloud APK workflow. Media import, playback, editing engine, backend, and AI features are not implemented yet. They must be added in tested phases rather than represented as working controls prematurely.
