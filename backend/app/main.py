import os
import re

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="AI Video Studio API", version="0.2.0")
allowed_origins = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",") if origin.strip()]
app.add_middleware(CORSMiddleware, allow_origins=allowed_origins, allow_credentials=True, allow_methods=["GET", "POST", "OPTIONS"], allow_headers=["Content-Type", "Authorization"])


class ScriptPlanRequest(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    script: str = Field(min_length=20, max_length=200000)
    style: str = Field(default="documentary", max_length=40)
    aspect_ratio: str = Field(default="16:9", pattern=r"^(16:9|9:16|1:1)$")


def choose_camera_direction(text: str) -> str:
    lower = text.lower()
    if any(word in lower for word in ["battle", "fight", "chase", "run", "explosion"]):
        return "Dynamic tracking shot with controlled handheld energy"
    if any(word in lower for word in ["sad", "cry", "fear", "lonely", "regret"]):
        return "Slow cinematic close-up with a gentle push-in"
    if any(word in lower for word in ["city", "world", "kingdom", "country", "mountain", "ocean"]):
        return "Wide establishing shot, then a slow cinematic push-in"
    if any(word in lower for word in ["said", "asked", "replied", "whispered", "shouted"]):
        return "Medium dialogue shot, then reaction close-up"
    return "Medium-wide cinematic shot with a slow, steady camera move"


def build_scene(index: int, paragraph: str, style: str, aspect_ratio: str) -> dict:
    words = paragraph.split()
    duration = max(5, min(25, round(len(words) / 2.4)))
    clean = re.sub(r"\\s+", " ", paragraph).strip()
    return {
        "scene_number": index,
        "source_text": paragraph,
        "scene_summary": clean[:180] + ("…" if len(clean) > 180 else ""),
        "visual_prompt": (
            f"{style} visual, cinematic composition: illustrate this story moment faithfully: "
            f"{clean[:700]}. Keep the frame coherent, detailed, and suitable for {aspect_ratio}."
        ),
        "camera_direction": choose_camera_direction(paragraph),
        "estimated_duration_seconds": duration,
        "voiceover_text": paragraph,
        "sound_design": "Use subtle ambient sound under narration; accent important story beats with restrained effects.",
        "transition": "Cinematic dissolve",
        "status": "draft_rule_based",
    }


@app.get("/health")
def health():
    return {"status": "ok", "service": "ai-video-studio-api", "version": "0.2.0"}


@app.post("/api/projects/plan")
def create_plan(request: ScriptPlanRequest):
    paragraphs = [part.strip() for part in re.split(r"\\n\\s*\\n+", request.script) if part.strip()]
    if not paragraphs:
        paragraphs = [request.script.strip()]
    scenes = [build_scene(index + 1, part, request.style, request.aspect_ratio) for index, part in enumerate(paragraphs)]
    return {
        "project_title": request.title,
        "style": request.style,
        "aspect_ratio": request.aspect_ratio,
        "word_count": len(request.script.split()),
        "total_estimated_duration_seconds": sum(scene["estimated_duration_seconds"] for scene in scenes),
        "scenes": scenes,
        "status": "draft",
        "director_mode": "rule_based_preview",
        "message": "A structured rule-based shot-plan preview was created. Connect an approved AI provider to generate context-aware production plans.",
    }
