from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_plan_splits_script_into_scenes():
    response = client.post(
        "/api/projects/plan",
        json={
            "title": "Test story",
            "script": "First scene text with enough words.\n\nSecond scene text with enough words.",
            "style": "storytelling",
            "aspect_ratio": "16:9",
        },
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "draft"
    assert len(payload["scenes"]) == 2
    assert payload["scenes"][0]["scene_number"] == 1


def test_plan_rejects_too_short_script():
    response = client.post(
        "/api/projects/plan",
        json={"title": "Test", "script": "Too short"},
    )
    assert response.status_code == 422

def test_plan_rejects_unsupported_aspect_ratio():
    response = client.post(
        "/api/projects/plan",
        json={
            "title": "Bad format",
            "script": "This script is long enough to pass validation.",
            "aspect_ratio": "4:3",
        },
    )
    assert response.status_code == 422
