# Backend API

FastAPI service for project planning, AI orchestration, render jobs, and YouTube publishing.

## Run locally

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Health check: `GET /health`

The first endpoint provides deterministic draft scene segmentation only. AI providers, storage, queue workers, and YouTube OAuth are not connected until their credentials and cost limits are configured.
