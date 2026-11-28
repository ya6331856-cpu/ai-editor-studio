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
    assert payload["scenes"][1]["camera_direction"].startswith("Dynamic tracking")


def test_plan_rejects_too_short_script():
    response = client.post("/api/projects/plan", json={"title": "Test", "script": "Too short"})
    assert response.status_code == 422


def test_plan_rejects_unsupported_aspect_ratio():
    response = client.post(
        "/api/projects/plan",
        json={"title": "Bad format", "script": "This script is long enough to pass validation.", "aspect_ratio": "4:3"},
    )
    assert response.status_code == 422
