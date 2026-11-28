# Creator Studio Backend

FastAPI backend for the personal YouTube Creator Studio.

## Run locally
```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Health: `GET /health`  
API docs: `http://localhost:8000/docs`

## Environment
Copy `.env.example` to `.env` and configure:
- `STUDIO_ACCESS_PASSWORD`: optional owner-only password gate. Set this before exposing the API publicly.
- `STUDIO_SESSION_SECRET`: random value at least 32 characters, required when password gate is set.
- `STUDIO_COOKIE_SECURE=true`: set with HTTPS frontend and backend origins.
- `CORS_ORIGINS`: exact frontend origin(s).
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`: OAuth client for a Google Cloud project with YouTube Data API v3 and YouTube Analytics API enabled.
- `YOUTUBE_TOKEN_ENCRYPTION_KEY`: Fernet key to encrypt the local Google refresh token.
- `WEB_APP_URL`: frontend URL to return to after OAuth.

Generate a token encryption key:
```bash
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Do not commit `.env`, database files, or encrypted credential files.

## Implemented routes
- `GET /api/auth/status`, `POST /api/auth/login`, `POST /api/auth/logout`
- `GET /api/youtube/status`, `GET /api/youtube/connect`, `GET /api/youtube/oauth/callback`, `POST /api/youtube/disconnect`
- `GET /api/youtube/dashboard?days=28`
- `POST /api/youtube/upload` — uploads an already rendered video; defaults to Private when selected in the UI.
- `GET /api/projects`, `GET /api/activity`, `GET /api/studio/capabilities`
- `POST /api/projects/plan` — create and save a rule-based Shorts storyboard.

## Status and limitations
The YouTube integration requires owner-managed Google OAuth setup before it can access real channel data. The current script planner saves storyboards only. Actual AI image/video generation, TTS, FFmpeg rendering and an automatic render-and-upload job are not connected yet. No paid AI provider is enabled.
