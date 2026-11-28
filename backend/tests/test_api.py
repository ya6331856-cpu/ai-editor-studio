from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_plan_builds_structured_scene_drafts():
    response = client.post(
        "/api/projects/plan",
        json={
            "title": "Test story",
            "script": "A city wakes up as the sun rises.\n\nA hero runs through the crowded streets.",
            "style": "storytelling",
            "aspect_ratio": "16:9",
        },
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "draft"
    assert payload["director_mode"] == "rule_based_preview"
    assert len(payload["scenes"]) == 2
    assert payload["scenes"][0]["scene_number"] == 1
    assert payload["scenes"][0]["visual_prompt"]
    assert payload["scenes"][0]["camera_direction"]
    assert payload["scenes"][1]["camera_direction"].startswith("Dynamic vertical tracking")


def test_character_consistency_lock_is_added_to_every_scene():
    response = client.post(
        "/api/projects/plan",
        json={
            "title": "Character test",
            "script": "The hero walks into a grand hall.\n\nThe hero turns toward the window.",
            "characters": [{
                "name": "KAAL",
                "appearance": "Tall young man with sharp features and long black hair",
                "clothing": "Black royal coat with gold trim",
                "identifiers": "Small scar over left eyebrow",
            }],
        },
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["character_consistency_enabled"] is True
    assert len(payload["scenes"]) == 2
    for scene in payload["scenes"]:
        assert "KAAL" in scene["visual_prompt"]
        assert "Black royal coat" in scene["character_reference"]
        assert "Small scar" in scene["visual_prompt"]


def test_character_profile_rejects_missing_appearance():
    response = client.post(
        "/api/projects/plan",
        json={
            "title": "Invalid character",
            "script": "A sufficiently long script for this request.",
            "characters": [{"name": "KAAL", "appearance": "bad"}],
        },
    )
    assert response.status_code == 422


def test_plan_rejects_too_short_script():
    response = client.post("/api/projects/plan", json={"title": "Test", "script": "Too short"})
    assert response.status_code == 422


def test_plan_rejects_unsupported_aspect_ratio():
    response = client.post(
        "/api/projects/plan",
        json={"title": "Bad format", "script": "This script is long enough to pass validation.", "aspect_ratio": "4:3"},
    )
    assert response.status_code == 422


def test_cloud_cost_preview_is_preview_only_and_paid_jobs_stay_disabled(monkeypatch):
    monkeypatch.setenv("CLOUD_PAID_JOBS_ENABLED", "false")
    response = client.post(
        "/api/cloud-render/cost-preview",
        json={"gpu_seconds": 600, "gpu_rate_paise_per_hour": 10000},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["currency"] == "INR"
    assert payload["estimate"]["total_paise"] == 1667
    assert payload["decision"]["allowed"] is False
    assert payload["decision"]["paid_jobs_enabled"] is False
    assert "never starts" in payload["note"] or "No provider" in payload["note"]


def test_cloud_cost_preview_rejects_negative_runtime():
    response = client.post(
        "/api/cloud-render/cost-preview",
        json={"gpu_seconds": -1, "gpu_rate_paise_per_hour": 10000},
    )
    assert response.status_code == 422
