# Personal YouTube Creator Studio — Architecture

## Product goal
A private production workspace for one creator. It combines a personal YouTube channel dashboard with an AI-assisted Shorts production pipeline. It is not a SaaS for external users.

## Main modules
- **Creator overview:** linked channel summary, total channel views, subscribers, uploads, lifetime Shorts metrics, and recent activity.
- **My Shorts:** top Shorts returned by YouTube Analytics, latest channel uploads, and a manual finished-video upload form.
- **Analytics:** daily Shorts views, engaged views, likes, comments and shares for a selected reporting window.
- **AI Video Studio:** script input, recurring-character description, storyboard preview, and saved project history.
- **Activity History:** local record of saved storyboards and videos uploaded through this studio.
- **Settings:** Google connection status, local tool capability detection, and private-use notes.

## Architecture
- `web/`: Next.js private-use creator dashboard.
- `backend/`: FastAPI, YouTube API adapter, encrypted OAuth token store, owner password gate, and local SQLite project/activity database.
- `backend/app/storage.py`: private SQLite activity and project persistence.
- `backend/app/youtube.py`: Google OAuth, YouTube channel data, Shorts Analytics and upload endpoints.
- `backend/app/auth.py`: optional owner-only password login and signed HttpOnly session cookie.
- Future `worker/`: local/self-hosted worker for FFmpeg rendering and media generation.

## Current data pipeline
1. Owner enters a script; FastAPI creates a deterministic Shorts storyboard, estimates scene durations, and stores the project locally.
2. Project/activity APIs populate the personal dashboard.
3. Owner connects Google using OAuth. Tokens are encrypted with a Fernet key and stored on the backend host.
4. YouTube Data API reads channel totals and latest uploads. YouTube Analytics separates Shorts from other content and reports views, engaged views, likes, comments, shares and watch time.
5. Owner can upload a pre-rendered video file. Upload privacy defaults to Private; Public requires an explicit confirmation in the UI.

## Important implementation gap
This milestone does **not** generate actual visual assets or finished videos. The current storyboard is rule-based. FFmpeg, Ollama and ComfyUI are detected only; no calls to them are wired into the render or generation workflow yet. Character consistency is currently text-prompt consistency only, not image-level identity locking. The YouTube upload form uploads an existing MP4/MOV/WebM; it is not yet an automatic final render-and-publish pipeline.

## Security and privacy
- Set `STUDIO_ACCESS_PASSWORD` and `STUDIO_SESSION_SECRET` before exposing any backend to the internet.
- Keep `CORS_ORIGINS` restricted to exact trusted frontend origins; enable credentials only with explicit origins.
- Set `STUDIO_COOKIE_SECURE=true` when serving the frontend/backend across HTTPS origins.
- Keep Google client secrets, the Fernet encryption key, session secret, password, local DB and encrypted OAuth token off Git.
- OAuth callback and login/status endpoints are public by design; protected API routes require the signed owner session when the password gate is enabled.
- YouTube OAuth grants only channel read, Analytics read and upload permissions. The owner can disconnect the local token.
- Never show synthetic analytics; before OAuth, display “Not connected”.
- No paid AI provider is enabled. Local tooling is preferred.
- Any future paid service needs a clearly displayed estimate and explicit owner approval.
- Publishing defaults to Private, and the UI asks before a Public upload.

## Roadmap
1. Validate Creator Dashboard, OAuth/analytics and owner-only access in a private environment.
2. Build local background rendering with FFmpeg: assemble supplied stills/audio, subtitles and sound into a vertical MP4.
3. Connect local AI components (Ollama for script direction; ComfyUI or another user-installed local image workflow) behind testable provider adapters.
4. Add local TTS, sound/music selection, asset/reference-image management and scene retries.
5. Join the full local generation-to-render pipeline, run quality checks, and produce a reviewable finished MP4.
6. Connect rendered output to YouTube upload, keeping Private as the default and maintaining the final confirmation gate.

A fully automatic Shorts system needs the local worker and actual AI media providers; this branch is laying down the dashboard, data and integration foundations first.
