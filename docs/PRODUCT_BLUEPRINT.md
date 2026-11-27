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

## Milestones
1. Flutter Android shell and navigation.
2. Local photo import, crop/rotate/basic adjustments, masks/layers and export.
3. Video import, project/timeline model, trim/split/reorder/audio and export.
4. Selective photo AI: background replacement, object removal, outfit replacement.
5. Secure backend, AI job queue and append-only credit ledger.
6. Video segmentation/tracking and selective video AI.
7. Real-device testing, privacy, licensing and Play Store readiness.

## Architecture direction
- Flutter for UI, navigation and project orchestration.
- Evaluate Android Media3 and maintained FFmpeg integrations for media processing; decide after checking licensing, device support, codecs and export performance.
- Store source files and project metadata locally by default.
- Introduce a separate backend only when authentication, cloud jobs or credit accounting are required.
- Route AI provider calls through a server-side adapter.

## Credit lifecycle
User requests AI action -> show cost -> user confirms -> reserve credits -> run job -> capture on success or refund on failure. Manual refinement of an existing AI result is not a new AI operation. Undoing a successful AI operation does not automatically refund it.

## Out of scope for MVP
Text-to-video generation, claims of full CapCut parity, automatic credit purchases, and cloud upload without clear disclosure and consent.

## Quality gates
Test on real Android devices; verify original media integrity, no double-charging after interrupted jobs, export dimensions, audio sync, privacy disclosures, permissions, licensing and Play Store policy.
