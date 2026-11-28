import json
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.youtube import _validate_vertical_short_video


def test_upload_validation_accepts_vertical_video_under_60_seconds(monkeypatch):
    monkeypatch.setattr("app.youtube.shutil.which", lambda _: "/usr/bin/ffprobe")
    monkeypatch.setattr(
        "app.youtube.subprocess.run",
        lambda *args, **kwargs: SimpleNamespace(
            returncode=0,
            stdout=json.dumps({
                "streams": [{"codec_type": "video", "width": 1080, "height": 1920}],
                "format": {"duration": "42.5"},
            }),
            stderr="",
        ),
    )

    result = _validate_vertical_short_video(b"fake-video-bytes", "my-short.mp4")

    assert result == {"width": 1080, "height": 1920, "duration_seconds": 42.5}


@pytest.mark.parametrize(
    "video_stream,duration,expected",
    [
        ({"codec_type": "video", "width": 1920, "height": 1080}, "30", "portrait"),
        ({"codec_type": "video", "width": 1080, "height": 1920}, "181.2", "up to 180 seconds"),
    ],
)
def test_upload_validation_rejects_landscape_or_long_video(monkeypatch, video_stream, duration, expected):
    monkeypatch.setattr("app.youtube.shutil.which", lambda _: "/usr/bin/ffprobe")
    monkeypatch.setattr(
        "app.youtube.subprocess.run",
        lambda *args, **kwargs: SimpleNamespace(
            returncode=0,
            stdout=json.dumps({"streams": [video_stream], "format": {"duration": duration}}),
            stderr="",
        ),
    )

    with pytest.raises(HTTPException) as error:
        _validate_vertical_short_video(b"fake-video-bytes", "my-short.mp4")

    assert error.value.status_code == 422
    assert expected in error.value.detail


def test_upload_validation_requires_ffprobe(monkeypatch):
    monkeypatch.setattr("app.youtube.shutil.which", lambda _: None)

    with pytest.raises(HTTPException) as error:
        _validate_vertical_short_video(b"fake-video-bytes", "my-short.mp4")

    assert error.value.status_code == 503
