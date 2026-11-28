import asyncio

from app.main import ScriptPlanRequest, create_plan, split_into_short_scenes


def test_short_scene_splitter_breaks_long_script_into_beats():
    script = " ".join([f"Sentence number {i} explains this story moment." for i in range(1, 13)])
    scenes = split_into_short_scenes(script)
    assert len(scenes) > 1
    assert all(len(scene.split()) <= 34 for scene in scenes)


def test_planner_defaults_to_vertical_shorts():
    request = ScriptPlanRequest(title="Test Short", script="This is a sufficiently long test script for a short video.")
    result = asyncio.run(create_plan(request))
    assert result["aspect_ratio"] == "9:16"
    assert result["video_format"] == "youtube_shorts"
    assert result["target_duration_seconds"] == 180


def test_scene_contains_caption_and_vertical_prompt():
    request = ScriptPlanRequest(title="Test Short", script="A hero walks into a dark city. He looks around carefully.")
    result = asyncio.run(create_plan(request))
    scene = result["scenes"][0]
    assert scene["caption_text"] == scene["voiceover_text"]
    assert "9:16" in scene["visual_prompt"]
    assert "vertical" in scene["camera_direction"].lower()
