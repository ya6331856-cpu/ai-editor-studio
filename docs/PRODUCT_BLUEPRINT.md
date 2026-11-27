# Product Blueprint

## Definition

A mobile photo and video editor. Users import their own media and edit it in a professional workspace. AI is an assistant inside the editor, not a text-to-video generator.

Example requests: change only the background; replace only a jacket; remove the selected object. The editor must distinguish the target from protected regions and provide preview and mask refinement.

## Product rules

1. Preserve the imported original.
2. Keep AI changes separate/editable where technically possible.
3. Provide preview, apply/cancel, undo, redo and version history.
4. Manual editing and exporting cost zero AI credits.
5. AI processing happens only after the user explicitly requests it.
6. Show cost before processing; reserve credits first; capture only on success; refund failures.
7. Never embed provider API keys in the mobile app.
8. No paid APIs, hosting or upgrades without owner approval.
9. Obtain user consent and protect personal media.

## Current implementation

### Working in the first photo editor milestone
- Pick one photo from the Android gallery or take a photo with the camera intent.
- Preview the selected photo in the editor.
- Rotate left/right and flip horizontally.
- Apply a center crop using Original, 1:1, 4:5 or 16:9 presets.
- Adjust brightness, contrast and saturation.
- Undo the most recent discrete or slider edit and reset settings.
- Export a new copy to the device gallery.
- Run image decoding and processing away from the UI isolate.

The original picked asset is not overwritten. Editing is local and these manual operations do not use AI credits. JPG, PNG and WebP are the intended initial formats; other formats are not guaranteed to decode.

### Not implemented yet
- Freeform drag crop, text/stickers, filters, brush/masks or project persistence.
- Video import, timeline editing, audio and video export.
- Selective AI background replacement, object removal or outfit changes.
- Login, cloud sync, AI jobs, credit ledger or purchases.

## Milestones

1. Flutter Android shell and navigation.
2. Local photo import, crop/rotate/basic adjustments and gallery export. Current milestone.
3. More complete photo editor: freeform crop, tools, layers, project save/restore and export controls.
4. Video import, project/timeline model, trim/split/reorder/audio and export.
5. Selective photo AI: background replacement, object removal, outfit replacement.
6. Secure backend, AI job queue and append-only credit ledger.
7. Video segmentation/tracking and selective video AI.
8. Real-device testing, privacy, licensing and Play Store readiness.

## Architecture direction

- Flutter for UI, navigation and project orchestration.
- image_picker for system gallery/camera selection.
- image for local pixel processing, running in a background isolate.
- gal for saving the edited copy to the device gallery.
- Evaluate Android Media3 and maintained FFmpeg integrations for video processing; decide after checking licensing, device support, codecs and export performance.
- Store source files and project metadata locally by default.
- Introduce a separate backend only when authentication, cloud jobs or credit accounting are required.
- Route AI provider calls through a server-side adapter.

## Credit lifecycle

User requests AI action -> show cost -> user confirms -> reserve credits -> run job -> capture on success or refund on failure. Manual refinement of an existing AI result is not a new AI operation. Undoing a successful AI operation does not automatically refund it.

## Out of scope for MVP

Text-to-video generation, claims of full CapCut feature parity, automatic credit purchases, and cloud upload without clear disclosure and consent.

## Quality gates

Test on real Android devices; verify original media integrity, no double-charging after interrupted jobs, export dimensions, audio sync, privacy disclosures, permissions, licensing and Play Store policy.
