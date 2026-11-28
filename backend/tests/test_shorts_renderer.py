from worker.shorts_renderer import _format_srt_time, _write_srt


def test_srt_time_formatting_uses_milliseconds():
    assert _format_srt_time(61.234) == "00:01:01,234"


def test_caption_file_contains_scene_timings_and_text(tmp_path):
    target = tmp_path / "captions.srt"
    scenes = [
        {"caption_text": "This is the opening scene"},
        {"caption_text": "And this is the next scene"},
    ]

    _write_srt(scenes, [4.5, 3.0], target)

    value = target.read_text(encoding="utf-8")
    assert "00:00:00,000 --> 00:00:04,500" in value
    assert "00:00:04,500 --> 00:00:07,500" in value
    assert "This is the opening scene" in value
    assert "And this is the next scene" in value
