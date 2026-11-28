import os
import re
import shutil

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .auth import auth_enabled, is_authenticated, router as auth_router
from .storage import list_activity, list_projects, save_project
from .youtube import router as youtube_router

app = FastAPI(title="Personal YouTube Creator Studio API", version="0.5.0")
allowed_origins = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",") if origin.strip()]
app.add_middleware(CORSMiddleware, allow_origins=allowed_origins, allow_credentials=True, allow_methods=["GET", "POST", "OPTIONS"], allow_headers=["Content-Type", "Authorization"])
app.include_router(youtube_router)
app.include_router(auth_router)


@app.middleware("http")
async def owner_access_gate(request: Request, call_next):
    path = request.url.path
    public_paths = {
        "/health",
        "/api/auth/status",
        "/api/auth/login",
        "/api/auth/logout",
        "/api/youtube/oauth/callback",
    }
    if request.method == "OPTIONS" or not path.startswith("/api/") or path in public_paths or not auth_enabled():
        return await call_next(request)
    if not is_authenticated(request.cookies.get("studio_session")):
        return JSONResponse(status_code=401, content={"detail": "Enter your private Creator Studio password to continue."})
    return await call_next(request)


class CharacterProfile(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    appearance: str = Field(min_length=5, max_length=1200)
    clothing: str = Field(default="", max_length=600)
    identifiers: str = Field(default="", max_length=600)


class ScriptPlanRequest(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    script: str = Field(min_length=20, max_length=200000)
    style: str = Field(default="storytelling", max_length=40)
    aspect_ratio: str = Field(default="9:16", pattern=r"^(16:9|9:16|1:1)$")
    characters: list[CharacterProfile] = Field(default_factory=list, max_length=8)


def choose_camera_direction(text: str) -> str:
    lower = text.lower()
    if any(word in lower for word in ["battle", "fight", "chase", "run", "explosion"]):
        return "Dynamic vertical tracking shot; keep the main action inside the centre-safe area"
    if any(word in lower for word in ["sad", "cry", "fear", "lonely", "regret"]):
        return "Emotional vertical close-up with a gentle push-in"
    if any(word in lower for word in ["city", "world", "kingdom", "country", "mountain", "ocean"]):
        return "Vertical establishing shot with a slow cinematic push-in"
    if any(word in lower for word in ["said", "asked", "replied", "whispered", "shouted"]):
        return "Vertical medium dialogue shot, then a reaction close-up"
    return "Vertical medium close-up with a slow, steady camera move"


def character_lock(characters: list[CharacterProfile]) -> str:
    if not characters:
        return ""
    details = []
    for character in characters:
        parts = [f"{character.name}: {character.appearance}"]
        if character.clothing:
            parts.append(f"clothing: {character.clothing}")
        if character.identifiers:
            parts.append(f"distinctive identifiers: {character.identifiers}")
        details.append("; ".join(parts))
    return " CHARACTER CONSISTENCY LOCK — " + " | ".join(details) + ". Keep each named character's face, age, body proportions, hairstyle, clothing and identifiers identical in every scene; do not redesign or randomly change them."


def split_into_short_scenes(script: str, target_words: int = 24, max_words: int = 34) -> list[str]:
    """Group script sentences into short, readable vertical-video beats."""
    paragraphs = [part.strip() for part in re.split(r"\n\s*\n+", script) if part.strip()]
    source = paragraphs or [script.strip()]
    scenes: list[str] = []
    for paragraph in source:
        sentences = re.split(r"(?<=[.!?।])\s+", paragraph)
        current: list[str] = []
        count = 0
        for sentence in sentences:
            words = sentence.split()
            if not words:
                continue
            if current and count + len(words) > max_words:
                scenes.append(" ".join(current).strip())
                current, count = [], 0
            if len(words) > max_words:
                if current:
                    scenes.append(" ".join(current).strip())
                    current, count = [], 0
                for start in range(0, len(words), max_words):
                    scenes.append(" ".join(words[start:start + max_words]))
                continue
            current.append(sentence)
            count += len(words)
            if count >= target_words:
                scenes.append(" ".join(current).strip())
                current, count = [], 0
        if current:
            scenes.append(" ".join(current).strip())
    return scenes or [script.strip()]


def build_scene(index: int, paragraph: str, style: str, aspect_ratio: str, characters: list[CharacterProfile]) -> dict:
    words = paragraph.split()
    duration = max(3, min(8, round(len(words) / 2.5)))
    clean = re.sub(r"\s+", " ", paragraph).strip()
    lock = character_lock(characters)
    return {
        "scene_number": index,
        "source_text": paragraph,
        "scene_summary": clean[:180] + ("…" if len(clean) > 180 else ""),
        "visual_prompt": f"{style} visual, cinematic vertical composition: illustrate this story moment faithfully: {clean[:700]}. Compose for {aspect_ratio}; keep faces and important text away from platform UI overlays.{lock}",
        "character_reference": lock.strip(),
        "camera_direction": choose_camera_direction(paragraph),
        "estimated_duration_seconds": duration,
        "voiceover_text": paragraph,
        "caption_text": paragraph,
        "sound_design": "Use subtle ambient sound under narration; accent important story beats with restrained effects.",
        "transition": "Fast clean cut",
        "status": "draft_rule_based",
    }


@app.get("/health")
def health():
    return {"status": "ok", "service": "personal-youtube-creator-studio-api", "version": "0.5.0"}


@app.get("/api/studio/capabilities")
def studio_capabilities():
    ffmpeg_path = shutil.which("ffmpeg")
    ollama_model = os.getenv("OLLAMA_MODEL", "").strip()
    comfyui_url = os.getenv("COMFYUI_BASE_URL", "").strip()
    return {
        "ffmpeg": {"available": bool(ffmpeg_path), "path": ffmpeg_path, "purpose": "Local MP4 assembly and captions"},
        "local_language_model": {"configured": bool(ollama_model), "model": ollama_model or None, "purpose": "Script understanding and scene direction"},
        "image_workflow": {"configured": bool(comfyui_url), "endpoint_configured": bool(comfyui_url), "purpose": "Optional local image generation"},
        "paid_ai_services_enabled": False,
        "message": "Only locally configured tools are detected. No paid AI provider is enabled by this endpoint.",
    }


@app.get("/api/projects")
def projects():
    items = list_projects()
    return {"projects": items, "count": len(items)}


@app.get("/api/activity")
def activity():
    return {"events": list_activity()}


@app.post("/api/projects/plan")
def create_plan(request: ScriptPlanRequest):
    paragraphs = split_into_short_scenes(request.script)
    scenes = [build_scene(index + 1, part, request.style, request.aspect_ratio, request.characters) for index, part in enumerate(paragraphs)]
    duration = sum(scene["estimated_duration_seconds"] for scene in scenes)
    plan = {
        "project_title": request.title,
        "style": request.style,
        "aspect_ratio": request.aspect_ratio,
        "video_format": "youtube_shorts",
        "target_duration_seconds": 60,
        "word_count": len(request.script.split()),
        "characters": [character.model_dump() for character in request.characters],
        "character_consistency_enabled": bool(request.characters),
        "total_estimated_duration_seconds": duration,
        "shorts_duration_check": "within_60_seconds" if duration <= 60 else "over_60_seconds_review_script",
        "scenes": scenes,
        "status": "draft",
        "director_mode": "rule_based_preview",
        "message": "A Shorts-oriented rule-based storyboard preview was created and saved to this private studio database. No AI media has been generated yet.",
    }
    plan["project_id"] = save_project(request.title, request.script, plan)
    return plan
