# Personal YouTube Creator Studio — Architecture

## Product goal
A private production workspace for one creator. It combines a personal YouTube channel dashboard with a local AI-assisted Shorts production pipeline. It is not a public SaaS product.

## Dashboard modules
- **Overview:** linked channel metrics, metadata-based channel Shorts count, Shorts uploaded through this Studio, total channel views, subscribers and recent uploads.
- **My Shorts:** Analytics top-Shorts report, latest channel videos and a manual upload control for finished videos.
- **Analytics:** Shorts views, engaged views, likes, comments, shares, watch time and daily trends.
- **AI Video Studio:** script, recurring character description, storyboard, local render queue and MP4 download.
- **Activity History:** saved scripts/storyboards, render jobs and uploads made through this Studio.
- **Settings:** OAuth status, password/session privacy and detected local generation tools.

## Architecture
- `web/`: Next.js creator dashboard.
- `backend/`: FastAPI API, OAuth integrations, encrypted token storage, owner-password gate and local SQLite project/job database.
- `backend/app/storage.py`: private projects, activity history, and render job queue.
- `backend/app/youtube.py`: Google OAuth, channel data, Shorts Analytics and upload.
- `backend/app/auth.py`: optional owner password and signed HttpOnly session cookie; production fails closed if password is missing.
- `backend/worker/`: local ComfyUI + Piper + FFmpeg worker.

## Local AI production flow
1. Owner submits a script and optional recurring-character description.
2. The storyboard is planned by local Ollama when explicitly enabled and configured; otherwise a basic deterministic storyboard preview is created.
3. The project and storyboard are saved into the private local SQLite database.
4. Owner queues a render. A separate worker claims the job from the SQLite queue.
5. ComfyUI receives one scene prompt at a time and produces vertical scene stills.
6. Piper synthesizes each scene's narration to WAV using the configured local voice.
7. FFmpeg turns each image/audio pair into a 1080×1920 MP4 scene, joins clips, and burns captions into the final MP4.
8. The dashboard tracks progress and offers the MP4 for download.
9. Owner may upload a finished MP4 to YouTube using OAuth, either from a local file or directly from a completed render job; audience declaration is explicit, default privacy is Private, and Public publishing requires confirmation.

## Honest current renderer scope
The first working renderer is an **AI-image-based** Shorts creator, not a generative-video model. It does not yet create full motion video clips, reference-image identity locking, music beds, sound effects, or custom transitions. Character consistency is textual prompt guidance only. These are later enhancements.

## Local infrastructure
The worker must run on the same machine/server that can access:
- ComfyUI API (default `http://127.0.0.1:8188`), a compatible checkpoint model and enough disk/GPU resources.
- Piper TTS executable and selected ONNX voice file.
- FFmpeg and FFprobe with H.264/AAC support and the subtitles/libass filter.
- Optional Ollama server/model for semantic script direction.

Vercel serverless functions are not used for long-running image generation/rendering. The dashboard can be hosted separately, but the browser must reach a protected API and the local worker must stay online. Local generation from an Android browser alone is not assumed to be supported.

## YouTube data limitations
The dashboard distinguishes total channel uploads from Shorts uploaded through this Studio. The YouTube Analytics top-video report is requested with a maximum of 200 rows; it may not cover every historical Short on a very large channel. Do not claim the top-200 report is an exact count of every historical Short. Pre-OAuth analytics display as unavailable, not synthetic values. Shorts views and engaged views are different metrics.

## Security
- Set `STUDIO_ACCESS_PASSWORD` and `STUDIO_SESSION_SECRET` before public hosting. In production set `APP_ENV=production`, which blocks protected APIs if the owner password is not configured.
- Keep `CORS_ORIGINS` restricted to exact frontend origins and use HTTPS with secure cookies for cross-site production deployments.
- Keep Google client secrets, encryption keys, studio password, session secret, local SQLite database, and encrypted token files off Git.
- OAuth grants YouTube read, Analytics read and upload scopes. The owner can disconnect the local token.
- Public publishing asks for confirmation. No automatic public upload is enabled.
- No paid AI provider is enabled; the media generation pipeline uses local tools and requires no paid AI API.
- The local database is owner-private but currently uses a single local SQLite file, not an encrypted hosted database. Keep its storage disk private and backed up.

## Current milestones
- Creator dashboard, personal project/activity history and OAuth/Analytics/upload foundation: implemented; needs environment setup and live account verification.
- Local Ollama script director: implemented; requires installed Ollama model.
- Local ComfyUI image + Piper voice + FFmpeg MP4 worker: implemented in code; requires local tools/models and real-machine testing.
- Full-motion AI video, character reference image locking, music/SFX, editor timeline and unattended upload: not yet implemented.
