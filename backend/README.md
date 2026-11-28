# Personal Creator Studio Backend

FastAPI backend and local render worker for the personal YouTube Creator Studio.

## Run the API
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Run the render worker
In a second terminal, from the same `backend/` folder and virtual environment:
```bash
python -m worker.run
```
The worker checks the SQLite queue every few seconds and renders jobs locally. It must remain running until jobs finish.

## Configure local media tools
Copy `.env.example` to `.env` in the `backend/` folder. FastAPI and the render worker automatically load this file through python-dotenv:
- `COMFYUI_BASE_URL`, `COMFYUI_CHECKPOINT`: local ComfyUI API and exact checkpoint filename.
- `PIPER_COMMAND`, `PIPER_MODEL_PATH`: Piper executable and ONNX voice model.
- `FFMPEG_COMMAND`, `FFPROBE_COMMAND`: installed media binaries.
- `OLLAMA_MODEL`, `OLLAMA_BASE_URL`: optional local AI director.
- `STUDIO_RENDER_DIR`: optional absolute private output folder.

ComfyUI should be running with an image checkpoint loaded/available. Piper needs a compatible local voice model. FFmpeg must support libx264, AAC and the subtitles/libass filter.

## YouTube integration
Set Google OAuth client ID, secret, exact callback URL, Fernet key and `WEB_APP_URL`. Enable YouTube Data API v3 and YouTube Analytics API in the Google Cloud project. Then connect the channel through the dashboard.

## Private deployment
Set `APP_ENV=production`, `STUDIO_ACCESS_PASSWORD`, `STUDIO_SESSION_SECRET` (32+ random characters), exact `CORS_ORIGINS`, and secure cookies for HTTPS. Never expose the API without owner authentication. Keep `backend/data/` and all secrets private.

## Limitations
The renderer currently creates an MP4 from AI-generated still images, Piper narration, captions and cuts. It is not a text-to-video generative model. Character identity is not locked with a reference image; background music, SFX and full-motion video generation remain future work. No paid AI provider is enabled.
