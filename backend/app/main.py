import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="AI Video Studio API", version="0.1.0")

allowed_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ScriptPlanRequest(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    script: str = Field(min_length=20, max_length=200000)
    style: str = "documentary"
    aspect_ratio: str = Field(default="16:9", pattern=r"^(16:9|9:16|1:1)$")


@app.get("/health")
def health():
    return {"status": "ok", "service": "ai-video-studio-api", "version": "0.1.0"}


@app.post("/api/projects/plan")
def create_plan(request: ScriptPlanRequest):
    # Safe MVP placeholder: real AI provider integration is intentionally not enabled yet.
    paragraphs = [part.strip() for part in request.script.split("\n\n") if part.strip()]
    scenes = [
        {
            "scene_number": index + 1,
            "source_text": part,
            "status": "awaiting_ai_director",
        }
        for index, part in enumerate(paragraphs)
    ]
    return {
        "project_title": request.title,
        "style": request.style,
        "aspect_ratio": request.aspect_ratio,
        "word_count": len(request.script.split()),
        "scenes": scenes,
        "status": "draft",
        "message": (
            "Draft scene segmentation created. Connect an approved AI provider "
            "to generate production-ready shot plans."
        ),
    }
