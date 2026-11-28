# Personal YouTube Shorts Studio — Architecture

## Product goal
A private production workspace for one creator. Turn a script into a finished vertical 9:16 YouTube Short, with minimal manual editing. This is not a public SaaS product.

## Architecture
- `web/`: private-use Next.js dashboard and project controls.
- `backend/`: FastAPI API for script analysis, scene planning, and orchestration.
- `worker/` (next phase): local or self-hosted background worker for media preparation and FFmpeg rendering.
- Local project storage first where practical; optional private Supabase storage can be considered later.
- YouTube Data API (later): OAuth-based upload after the creator connects their channel.

## Shorts production pipeline
1. Script intake, validation, and target-duration check (initial target: up to 60 seconds).
2. Shorts director splits the script into short scene beats and prepares vertical shot prompts.
3. Character descriptions and recurring visual rules are attached to every scene.
4. Visual assets and voice tracks are created using selected providers or creator-supplied assets.
5. Render worker assembles scenes, captions, narration, music, and transitions into a 9:16 MP4 with FFmpeg.
6. Automated checks validate duration, resolution, audio peaks, missing assets, and black frames.
7. Generate a thumbnail, title, description, and tags; upload only after the owner authorizes YouTube OAuth and confirms publishing.

## Safety and cost controls
- Never put provider secrets in the browser or mobile app.
- No paid provider is enabled by default.
- Prefer local/free tools where quality is acceptable.
- Estimate and display generation cost before any paid job; require explicit owner approval.
- Enforce per-job and monthly spending limits if paid providers are ever enabled.
- Long renders run in a worker, not a serverless web request.
- YouTube uploads require the channel owner's OAuth grant; keep a final confirmation gate.
- Persist job state and retry recoverable failures without duplicating uploads.

## Current milestone
The dashboard is configured for vertical YouTube Shorts. FastAPI produces a rule-based Shorts storyboard with scene beats, caption/voice-over text, vertical prompts, character text locks, and a warning when estimated duration exceeds 60 seconds. No actual media generation, voice synthesis, FFmpeg rendering, persistent project storage, or YouTube publishing is connected yet.

## Next milestones
1. Complete and validate the script-to-storyboard workflow on real scripts.
2. Add private project history and local asset management.
3. Add a local FFmpeg render worker that can assemble supplied images/audio into a valid vertical MP4.
4. Add optional image and voice provider adapters only after choosing a safe free/paid approach.
5. Add video generation only if the quality/cost trade-off is acceptable.
6. Add YouTube OAuth, metadata preparation, and duplicate-safe upload with confirmation.
