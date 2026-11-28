# Personal YouTube Creator Studio

A private, personal-use workspace to manage your YouTube channel and create vertical Shorts from your scripts.

## Dashboard features
- Overview, AI Video Studio, My Shorts, Analytics, Activity History, and Settings.
- Real channel metrics after Google OAuth: subscribers, total channel views, total channel uploads, a metadata-based total Shorts scan, lifetime Shorts metrics, recent Shorts performance, top Shorts report, and recent uploads.
- Local SQLite project and activity history.
- Owner-only password login for private deployments.
- YouTube upload for already-rendered videos and direct upload from completed render jobs. Select title, description, tags, audience declaration and privacy; Private is the default, and Public requires confirmation.

## Script-to-Short pipeline
- **Local AI director (optional):** Ollama reads your script and creates a structured scene plan. If not configured, the app clearly uses a basic rule-based storyboard.
- **Local AI images:** ComfyUI creates one vertical image for each scene using an installed checkpoint.
- **Local narration:** Piper converts each scene's voice-over text into WAV audio using your selected voice model.
- **Auto render:** FFmpeg assembles the vertical images and voice tracks into a 1080×1920 MP4 and burns captions into the video.
- **Render worker:** runs on your own computer/server and works through queued jobs. The dashboard tracks progress and provides an MP4 download when complete.

## What this renderer currently produces
The first local render path makes an **image-based animated-by-editing Short**: AI-generated scene stills, narration, burned captions and fast cuts in a vertical MP4. It does not yet generate fully animated AI video clips, reference-image identity locking, background music, or per-shot sound effects. Character consistency is currently prompt-based text guidance.

## Local rendering requirements
All media generation runs on the same computer/server as the local worker:
1. Install FFmpeg and FFprobe and ensure both commands are on PATH.
2. Install ComfyUI, run its local API server (default `http://127.0.0.1:8188`), and download a compatible checkpoint model. Set `COMFYUI_CHECKPOINT` to the exact installed model filename.
3. Install Piper TTS and download a compatible voice model. Set `PIPER_MODEL_PATH` to the ONNX voice file. Voice-model availability depends on the language you choose.
4. Optional: install Ollama, pull a local language model, and set `OLLAMA_MODEL` to its exact name.

The ComfyUI model can require substantial disk space and GPU memory. A low-powered computer may render slowly or fail; local generation is not guaranteed on a phone or on Vercel serverless hosting.

## Configure the backend
Copy `backend/.env.example` to `backend/.env`. Keep the file private. Set a strong `STUDIO_ACCESS_PASSWORD` and a random `STUDIO_SESSION_SECRET` (at least 32 characters) before exposing the backend to the internet. In production, set `APP_ENV=production`; the API then fails closed until owner-password protection is configured.

Generate an encryption key for the saved YouTube OAuth token:
```bash
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

For YouTube analytics/upload, create a Google OAuth 2.0 Web application client. Enable YouTube Data API v3 and YouTube Analytics API. Add the exact backend callback URL to Authorized redirect URIs:
`http://localhost:8000/api/youtube/oauth/callback` for local testing, or the deployed HTTPS callback. Set the Google client ID, secret, callback URL and encryption key in the backend environment. Then connect your channel from the dashboard and approve the requested Google access.

## Run locally

Backend API (terminal 1):
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Render worker (terminal 2, from the backend folder):
```bash
cd backend
source .venv/bin/activate
python -m worker.run
```

Dashboard (terminal 3):
```bash
cd web
npm install
npm run dev
```

Open `http://localhost:3000`. Set `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000` in `web/.env.local` if needed.

## API routes
- `GET /api/youtube/status`, `GET /api/youtube/connect`, `GET /api/youtube/oauth/callback`, `POST /api/youtube/disconnect`
- `GET /api/youtube/dashboard?days=28`
- `POST /api/youtube/upload` — upload an already rendered MP4/MOV/WebM.
- `POST /api/youtube/upload-render/{job_id}` — upload a completed local render directly to YouTube without downloading it first.
- `POST /api/projects/plan` — create and save a rule-based or local-Ollama storyboard.
- `POST /api/projects/{id}/render` — queue local ComfyUI + Piper + FFmpeg rendering.
- `GET /api/render-jobs/{id}` — progress/status.
- `GET /api/render-jobs/{id}/download` — final MP4.
- `GET /api/projects`, `GET /api/projects/{id}`, `GET /api/activity`, `GET /api/studio/capabilities`.

## Cost and safety
This is a personal creator tool, not a public SaaS. No paid AI provider, subscription, or hosting upgrade is enabled. The render pipeline uses local tools. YouTube OAuth is only for the connected channel; video uploads default to Private in the interface. Public upload requires confirmation.

## Branch safety
Development is on `video-automation-rebuild`. The Flutter starter remains until the web creator workflow is validated. These code changes do not imply a merge to `main` or deployment.
