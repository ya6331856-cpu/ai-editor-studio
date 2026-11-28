from app.youtube import _parse_youtube_duration, _video_is_standard_short


def test_parse_youtube_iso_duration():
    assert _parse_youtube_duration("PT1M15S") == 75
    assert _parse_youtube_duration("PT2H3M4S") == 7384
    assert _parse_youtube_duration("PT0.5S") == 0.5
    assert _parse_youtube_duration("not-a-duration") is None


def test_standard_shorts_classification_uses_date_duration_and_orientation():
    older_short = {
        "snippet": {"publishedAt": "2023-05-14T08:00:00Z"},
        "contentDetails": {"duration": "PT58S"},
        "fileDetails": {
            "durationMs": "58000",
            "videoStreams": [{"widthPixels": 720, "heightPixels": 1280, "rotation": "none"}],
        },
    }
    newer_three_minute_short = {
        "snippet": {"publishedAt": "2025-01-14T08:00:00Z"},
        "contentDetails": {"duration": "PT2M45S"},
        "fileDetails": {
            "durationMs": "165000",
            "videoStreams": [{"widthPixels": 1080, "heightPixels": 1920, "rotation": "none"}],
        },
    }
    landscape = {
        "snippet": {"publishedAt": "2025-01-14T08:00:00Z"},
        "contentDetails": {"duration": "PT30S"},
        "fileDetails": {
            "durationMs": "30000",
            "videoStreams": [{"widthPixels": 1920, "heightPixels": 1080, "rotation": "none"}],
        },
    }
    too_long_older = {
        "snippet": {"publishedAt": "2023-05-14T08:00:00Z"},
        "contentDetails": {"duration": "PT90S"},
        "fileDetails": {
            "durationMs": "90000",
            "videoStreams": [{"widthPixels": 720, "heightPixels": 1280, "rotation": "none"}],
        },
    }

    assert _video_is_standard_short(older_short)[0] is True
    assert _video_is_standard_short(newer_three_minute_short)[0] is True
    assert _video_is_standard_short(landscape)[0] is False
    assert _video_is_standard_short(too_long_older)[0] is False


def test_standard_shorts_classification_marks_missing_file_metadata_unknown():
    video = {
        "snippet": {"publishedAt": "2025-02-01T08:00:00Z"},
        "contentDetails": {"duration": "PT15S"},
    }

    classification, reason = _video_is_standard_short(video)

    assert classification is None
    assert reason == "file_dimensions_unavailable"
