# AI Video Automation Studio

A long-form, script-to-video production system with a Next.js dashboard and a FastAPI orchestration backend.

## Repository layout
- `web/` — web dashboard (Next.js).
- `backend/` — API service (FastAPI).
- `docs/VIDEO_AUTOMATION_ARCHITECTURE.md` — system design, production pipeline, cost controls, and milestones.
- Existing Flutter starter files are retained temporarily on this migration branch until the web MVP is validated. They are not part of the web deployment.

## Current status
The dashboard is an early UI prototype. The API provides a health endpoint and deterministic draft scene segmentation. External AI image/video generation, text-to-speech, FFmpeg render jobs, Supabase persistence, and YouTube OAuth/upload are not connected yet.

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

## Security and budget
No paid AI API, hosting upgrade, or external subscription is enabled. Provider credentials must be stored server-side only. Generation jobs will require cost estimates and configurable limits. YouTube uploads require the channel owner's OAuth authorization.

See `docs/VIDEO_AUTOMATION_ARCHITECTURE.md` for the phased implementation plan.
