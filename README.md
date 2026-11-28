# Personal YouTube Creator Studio

A private, personal-use workspace to manage your YouTube channel and create vertical Shorts from your scripts.

## What is in this build
- **Creator dashboard UI:** Overview, AI Video Studio, My Shorts, Analytics, Activity History, and Settings.
- **Private project history:** scripts/storyboards are stored in a local SQLite database on the backend host.
- **YouTube connection foundation:** OAuth flow with channel-read, Analytics-read, and video-upload scopes.
- **Creator analytics API:** channel totals, subscriber count, Shorts lifetime/period metrics, daily Shorts data, top Shorts report, and latest uploads after OAuth connection.
- **Finished-video upload screen:** send an existing MP4/MOV/WebM to YouTube; default privacy is Private and Public upload requires a confirmation.
- **Shorts storyboard:** script splitting, vertical 9:16 prompts, caption/voiceover text, character text-lock, and a 60-second estimate warning.

## Important: what is not yet automated
The current script workflow creates and saves a **rule-based storyboard**, not a finished video. It does not yet generate images/video clips, synthesize narration, create music, or render an MP4. The upload screen accepts an already-rendered video file. Local FFmpeg, Ollama, and ComfyUI are only detected as capabilities at this stage; they are not yet wired into the creation pipeline.

The YouTube analytics and upload routes are implemented but require the owner's Google OAuth setup and successful API authorization before real channel data can load. No fake channel metrics are displayed.

## Private-use security setup

Before exposing the backend to the internet, set all of these in the backend environment:
- `STUDIO_ACCESS_PASSWORD`: strong, unique password for this studio.
- `STUDIO_SESSION_SECRET`: random secret with at least 32 characters.
- `STUDIO_COOKIE_SECURE=true` when using HTTPS and cross-site frontend/backend domains.
- `CORS_ORIGINS`: exact trusted frontend origin(s), never `*` when credentials are enabled.

Copy `backend/.env.example` to `backend/.env`. Keep it private. Generate a Fernet key for `YOUTUBE_TOKEN_ENCRYPTION_KEY` using:
```bash
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

In Google Cloud Console, create an OAuth 2.0 Web application client. Add the exact backend callback URL to its Authorized redirect URIs:
`http://localhost:8000/api/youtube/oauth/callback` for local development, or the actual HTTPS API callback when hosted. Enable YouTube Data API v3 and YouTube Analytics API in that Google Cloud project. Add the client ID, secret, and redirect URI to the backend environment. The owner then chooses **Connect YouTube** and grants access.

YouTube data scopes requested: read channel/video data, read YouTube Analytics, and upload videos. Uploads from the screen default to **Private**. No unattended public publishing is enabled.

## Run locally

Backend:
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Frontend:
```bash
cd web
npm install
npm run dev
```

Open `http://localhost:3000`. Set `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000` in `web/.env.local` if needed.

## Cost policy
This is not a public SaaS. No paid AI service, subscription, or hosting upgrade is enabled. Prefer local/free tools. Any future paid generation adapter must remain disabled until the owner explicitly approves its provider and spending limit.

## Branch safety
Development is on `video-automation-rebuild`. The existing Flutter starter is retained until the web creator workflow is validated. No merge to `main` or deployment is implied by these changes.
