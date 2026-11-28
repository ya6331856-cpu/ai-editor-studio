# Personal YouTube Shorts Studio

A private, personal-use script-to-Shorts production studio. The goal is to turn one script into a vertical 9:16 YouTube Short with as much automation as practical.

## Repository layout
- `web/` — private-use Next.js studio dashboard.
- `backend/` — FastAPI storyboard and production-planning API.
- `docs/VIDEO_AUTOMATION_ARCHITECTURE.md` — personal Shorts pipeline, safety controls, and milestones.
- Existing Flutter starter files are retained temporarily on this migration branch until the web MVP is validated. They are not part of the web deployment.

## Current status
The dashboard is configured for YouTube Shorts (9:16). The API creates a deterministic Shorts storyboard, splits scripts into short scene beats, prepares voice-over/caption text, and flags storyboards estimated above 60 seconds. Character descriptions are repeated in scene prompts as text-level consistency locks.

This is still a planning prototype. Actual AI image/video generation, text-to-speech, FFmpeg MP4 rendering, private project persistence, and YouTube OAuth/upload are not connected yet. Do not mistake a storyboard preview for a rendered video.

## Run the web dashboard
```bash
cd web
npm install
npm run dev
```
Open http://localhost:3000.

## Run the backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Open http://localhost:8000/docs.

## Personal-use and budget rules
- This is a personal creator tool, not a public SaaS or subscription product.
- No paid AI API, hosting upgrade, or external subscription is enabled.
- Prefer local/free tools where practical.
- Never put provider secrets in the browser.
- Before any paid generation, show an estimate and require the owner's approval.
- YouTube upload requires the channel owner's OAuth authorization.
- Keep publishing behind an explicit confirmation until the owner deliberately changes that setting.

See `docs/VIDEO_AUTOMATION_ARCHITECTURE.md` for the phased implementation plan.
