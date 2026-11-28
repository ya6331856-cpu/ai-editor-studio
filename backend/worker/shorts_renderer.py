import os
import random
import shlex
import shutil
import subprocess
import textwrap
import time
import uuid
from pathlib import Path
from typing import Any

import httpx

from app.storage import record_render_completed, render_directory, update_render_job


def _required_file(name: str) -> Path:
    value = os.getenv(name, "").strip()
    if not value:
        raise RuntimeError(f"{name} is required for local video rendering.")
    path = Path(value).expanduser().resolve()
    if not path.is_file():
        raise RuntimeError(f"{name} does not point to an existing file.")
    return path


def _tool_command(env_name: str, default_name: str) -> list[str]:
    configured = os.getenv(env_name, default_name).strip()
    command = shlex.split(configured)
    if not command:
        raise RuntimeError(f"{env_name} is empty.")
    executable = command[0]
    if not Path(executable).is_file() and shutil.which(executable) is None:
        raise RuntimeError(f"Could not find {executable}. Install it or set {env_name}.")
    return command


def _run(command: list[str], *, input_text: str | None = None, timeout: int = 600) -> subprocess.CompletedProcess:
    try:
        result = subprocess.run(
            command,
            input=input_text,
            text=True if input_text is not None else False,
            capture_output=True,
            timeout=timeout,
            check=False,
        )
    except subprocess.TimeoutExpired as exc:
        raise RuntimeError(f"Local media command timed out: {command[0]}") from exc
    if result.returncode != 0:
        raw = result.stderr or result.stdout or b""
        detail = raw.decode("utf-8", errors="replace") if isinstance(raw, bytes) else str(raw)
        raise RuntimeError(f"Local media command failed ({command[0]}): {detail[-1800:]}")
    return result


def _generate_comfy_image(
    client: httpx.Client,
    base_url: str,
    checkpoint: str,
    prompt: str,
    destination: Path,
    scene_number: int,
    timeout_seconds: int,
) -> None:
    seed = random.SystemRandom().randrange(1, 2**31 - 1)
    workflow = {
        "4": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": checkpoint}},
        "5": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt[:3000], "clip": ["4", 1]}},
        "6": {"class_type": "CLIPTextEncode", "inputs": {"text": "blurry, low quality, deformed anatomy, extra fingers, extra limbs, duplicate people, watermark, text, logo, cropped face", "clip": ["4", 1]}},
        "7": {"class_type": "EmptyLatentImage", "inputs": {"width": 576, "height": 1024, "batch_size": 1}},
        "3": {
            "class_type": "KSampler",
            "inputs": {
                "seed": seed,
                "steps": int(os.getenv("COMFYUI_STEPS", "20")),
                "cfg": float(os.getenv("COMFYUI_CFG", "7")),
                "sampler_name": os.getenv("COMFYUI_SAMPLER", "euler"),
                "scheduler": os.getenv("COMFYUI_SCHEDULER", "normal"),
                "denoise": 1.0,
                "model": ["4", 0],
                "positive": ["5", 0],
                "negative": ["6", 0],
                "latent_image": ["7", 0],
            },
        },
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["3", 0], "vae": ["4", 2]}},
        "9": {"class_type": "SaveImage", "inputs": {"filename_prefix": f"creator_studio/scene_{scene_number:03d}", "images": ["8", 0]}},
    }
    response = client.post(
        f"{base_url}/prompt",
        json={"prompt": workflow, "client_id": str(uuid.uuid4())},
        timeout=30,
    )
    if response.is_error:
        raise RuntimeError(f"ComfyUI rejected scene {scene_number}: {response.text[:1200]}")
    payload = response.json()
    prompt_id = payload.get("prompt_id")
    if not prompt_id:
        raise RuntimeError(f"ComfyUI did not return a prompt ID for scene {scene_number}: {payload}")

    deadline = time.monotonic() + timeout_seconds
    image_info = None
    while time.monotonic() < deadline:
        history_response = client.get(f"{base_url}/history/{prompt_id}", timeout=30)
        history_response.raise_for_status()
        history = history_response.json().get(prompt_id, {})
        status = history.get("status", {})
        if status.get("status_str") == "error":
            raise RuntimeError(f"ComfyUI failed while generating scene {scene_number}.")
        if status.get("completed"):
            for output in history.get("outputs", {}).values():
                images = output.get("images", [])
                if images:
                    image_info = images[0]
                    break
            break
        time.sleep(2)

    if not image_info:
        raise RuntimeError(f"ComfyUI did not finish scene {scene_number} before timeout.")
    image_response = client.get(
        f"{base_url}/view",
        params={
            "filename": image_info["filename"],
            "subfolder": image_info.get("subfolder", ""),
            "type": image_info.get("type", "output"),
        },
        timeout=60,
    )
    image_response.raise_for_status()
    destination.write_bytes(image_response.content)
    if destination.stat().st_size < 1024:
        raise RuntimeError(f"ComfyUI returned an empty or invalid image for scene {scene_number}.")


def _synthesise_speech(
    piper_command: list[str],
    model_path: Path,
    text: str,
    destination: Path,
) -> None:
    args = piper_command + ["--model", str(model_path), "--output_file", str(destination)]
    if not text.strip():
        raise RuntimeError("A scene has no narration text for speech generation.")
    _run(args, input_text=text.strip(), timeout=240)
    if not destination.is_file() or destination.stat().st_size < 1024:
        raise RuntimeError("Piper did not create a usable narration WAV file.")


def _probe_duration(ffprobe: str, path: Path) -> float:
    result = _run(
        [
            ffprobe,
            "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        timeout=30,
    )
    raw = result.stdout.decode("utf-8", errors="replace").strip()
    try:
        return float(raw)
    except ValueError as exc:
        raise RuntimeError(f"Could not read audio duration for {path.name}.") from exc


def _format_srt_time(seconds: float) -> str:
    milliseconds = max(0, int(seconds * 1000))
    hours, remainder = divmod(milliseconds, 3_600_000)
    minutes, remainder = divmod(remainder, 60_000)
    whole_seconds, millis = divmod(remainder, 1000)
    return f"{hours:02d}:{minutes:02d}:{whole_seconds:02d},{millis:03d}"


def _write_srt(scenes: list[dict[str, Any]], durations: list[float], destination: Path) -> None:
    current = 0.0
    entries = []
    for index, (scene, duration) in enumerate(zip(scenes, durations), start=1):
        caption = str(scene.get("caption_text") or scene.get("voiceover_text") or scene.get("source_text") or "").strip()
        caption_lines = "\n".join(textwrap.wrap(caption, width=30, break_long_words=False, replace_whitespace=True))
        if caption_lines:
            entries.extend([
                str(index),
                f"{_format_srt_time(current)} --> {_format_srt_time(current + duration)}",
                caption_lines,
                "",
            ])
        current += duration
    destination.write_text("\n".join(entries), encoding="utf-8")


def _concat_file_escape(path: Path) -> str:
    return path.resolve().as_posix().replace("'", "'\\''")


def _render_scene(
    ffmpeg: str,
    image_path: Path,
    audio_path: Path,
    destination: Path,
    duration: float,
) -> None:
    _run(
        [
            ffmpeg, "-y",
            "-loop", "1", "-framerate", "25", "-i", str(image_path),
            "-i", str(audio_path),
            "-vf", "scale=1188:2112:force_original_aspect_ratio=increase,crop=1188:2112,zoompan=z='min(zoom+0.0005,1.08)':d=1:s=1080x1920:fps=25,format=yuv420p",
            "-af", "apad",
            "-map", "0:v:0", "-map", "1:a:0",
            "-r", "25", "-t", f"{duration:.3f}",
            "-c:v", "libx264", "-preset", os.getenv("FFMPEG_PRESET", "veryfast"), "-crf", "23",
            "-c:a", "aac", "-b:a", "160k", "-ar", "44100",
            "-movflags", "+faststart",
            str(destination),
        ],
        timeout=900,
    )


def render_shorts_job(job: dict[str, Any]) -> Path:
    job_id = int(job["id"])
    project = job["project"]
    project_id = int(project["id"])
    project_title = str(project["title"])
    storyboard = project.get("storyboard", {})
    scenes = storyboard.get("scenes", [])
    if not scenes:
        raise RuntimeError("This project has no saved scenes. Create its storyboard first.")

    total_estimated = int(storyboard.get("total_estimated_duration_seconds", 0))
    if total_estimated > 180:
        raise RuntimeError("This storyboard is estimated above 180 seconds. Shorten the script or split it into multiple Shorts before rendering.")

    ffmpeg_cmd = _tool_command("FFMPEG_COMMAND", "ffmpeg")
    ffprobe_cmd = _tool_command("FFPROBE_COMMAND", "ffprobe")
    piper_cmd = _tool_command("PIPER_COMMAND", "piper")
    ffmpeg, ffprobe = ffmpeg_cmd[0], ffprobe_cmd[0]
    piper_model = _required_file("PIPER_MODEL_PATH")
    base_url = os.getenv("COMFYUI_BASE_URL", "http://127.0.0.1:8188").rstrip("/")
    checkpoint = os.getenv("COMFYUI_CHECKPOINT", "").strip()
    if not checkpoint:
        raise RuntimeError("COMFYUI_CHECKPOINT is required. It must match a checkpoint installed in ComfyUI.")

    render_root = render_directory()
    job_dir = render_root / f"project_{project_id}" / f"job_{job_id}"
    job_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
    try:
        job_dir.chmod(0o700)
    except OSError:
        pass

    image_paths: list[Path] = []
    audio_paths: list[Path] = []
    scene_paths: list[Path] = []
    durations: list[float] = []
    max_comfy_wait = int(os.getenv("COMFYUI_TIMEOUT_SECONDS", "900"))

    update_render_job(job_id, progress=3, current_step="Generating vertical scene images with local ComfyUI")
    with httpx.Client(timeout=30) as client:
        for index, scene in enumerate(scenes, start=1):
            prompt = str(scene.get("visual_prompt") or scene.get("source_text") or "").strip()
            if not prompt:
                raise RuntimeError(f"Scene {index} does not have a visual prompt.")
            image_path = job_dir / f"scene_{index:03d}.png"
            _generate_comfy_image(client, base_url, checkpoint, prompt, image_path, index, max_comfy_wait)
            image_paths.append(image_path)
            percent = 5 + int((index / len(scenes)) * 38)
            update_render_job(job_id, progress=percent, current_step=f"Generated image {index} of {len(scenes)}")

    update_render_job(job_id, progress=45, current_step="Creating voice-over with local Piper TTS")
    for index, scene in enumerate(scenes, start=1):
        audio_path = job_dir / f"voice_{index:03d}.wav"
        speech = str(scene.get("voiceover_text") or scene.get("source_text") or "").strip()
        _synthesise_speech(piper_cmd, piper_model, speech, audio_path)
        audio_duration = _probe_duration(ffprobe, audio_path)
        scene_duration = max(audio_duration + 0.25, float(scene.get("estimated_duration_seconds", 4)))
        if scene_duration <= 0:
            raise RuntimeError(f"Scene {index} has an invalid audio duration.")
        audio_paths.append(audio_path)
        durations.append(scene_duration)
        update_render_job(
            job_id,
            progress=45 + int((index / len(scenes)) * 17),
            current_step=f"Created narration {index} of {len(scenes)}",
        )

    final_duration = sum(durations)
    if final_duration > 180:
        raise RuntimeError(f"The generated narration is about {final_duration:.1f} seconds, above the 180-second Shorts target. Shorten the script and render again.")

    update_render_job(job_id, progress=63, current_step="Rendering scene clips in vertical 1080×1920 format")
    for index, (image_path, audio_path, duration) in enumerate(zip(image_paths, audio_paths, durations), start=1):
        scene_path = job_dir / f"clip_{index:03d}.mp4"
        _render_scene(ffmpeg, image_path, audio_path, scene_path, duration)
        scene_paths.append(scene_path)
        update_render_job(
            job_id,
            progress=63 + int((index / len(scenes)) * 24),
            current_step=f"Rendered clip {index} of {len(scenes)}",
        )

    update_render_job(job_id, progress=88, current_step="Joining scenes and burning captions")
    concat_path = job_dir / "concat.txt"
    concat_path.write_text(
        "\n".join(f"file '{_concat_file_escape(path)}'" for path in scene_paths) + "\n",
        encoding="utf-8",
    )
    joined_path = job_dir / "joined_no_captions.mp4"
    _run(
        [
            ffmpeg, "-y",
            "-f", "concat", "-safe", "0", "-i", str(concat_path),
            "-c", "copy", "-movflags", "+faststart",
            str(joined_path),
        ],
        timeout=600,
    )
    subtitle_path = job_dir / "captions.srt"
    _write_srt(scenes, durations, subtitle_path)
    escaped_subtitle = subtitle_path.resolve().as_posix().replace(":", "\\:").replace("'", "\\'")
    subtitle_filter = (
        f"subtitles='{escaped_subtitle}':"
        "force_style='FontName=Arial,FontSize=19,PrimaryColour=&H00FFFFFF,"
        "OutlineColour=&H80000000,BorderStyle=3,Outline=1,Shadow=0,"
        "Alignment=2,MarginV=120'"
    )
    output_path = job_dir / "final_shorts.mp4"
    _run(
        [
            ffmpeg, "-y",
            "-i", str(joined_path),
            "-vf", subtitle_filter,
            "-c:v", "libx264", "-preset", os.getenv("FFMPEG_PRESET", "veryfast"), "-crf", "22",
            "-c:a", "copy", "-movflags", "+faststart",
            str(output_path),
        ],
        timeout=900,
    )
    if not output_path.is_file() or output_path.stat().st_size < 100_000:
        raise RuntimeError("FFmpeg did not create a valid final MP4.")
    thumbnail_path = job_dir / "thumbnail.jpg"
    _run(
        [ffmpeg, "-y", "-ss", "1", "-i", str(output_path), "-frames:v", "1", "-q:v", "2", str(thumbnail_path)],
        timeout=60,
    )

    output_path_text = str(output_path.resolve())
    update_render_job(
        job_id,
        status="completed",
        progress=100,
        current_step="Finished vertical MP4 ready for review",
        output_path=output_path_text,
    )
    record_render_completed(job_id, project_id, project_title, output_path_text)
    return output_path
