import asyncio

from fastapi.testclient import TestClient

from app.main import app, create_plan, projects, activity, ScriptPlanRequest


client = TestClient(app)


def test_create_plan_saves_creator_project_and_activity(monkeypatch, tmp_path):
    monkeypatch.setenv("STUDIO_DB_PATH", str(tmp_path / "studio.sqlite3"))
    result = asyncio.run(create_plan(
        ScriptPlanRequest(
            title="My first Short",
            script="A king had everything, but he wanted more. One day, he lost the only person who cared.",
        )
    ))

    assert result["project_id"] > 0
    saved = projects()
    assert saved["count"] == 1
    assert saved["projects"][0]["title"] == "My first Short"

    history = activity()
    assert history["events"][0]["event_type"] == "storyboard_created"
    assert history["events"][0]["reference_id"] == str(result["project_id"])


def test_youtube_status_is_explicit_when_oauth_is_not_configured(monkeypatch, tmp_path):
    for key in ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REDIRECT_URI", "YOUTUBE_TOKEN_ENCRYPTION_KEY"]:
        monkeypatch.delenv(key, raising=False)
    monkeypatch.setenv("YOUTUBE_TOKEN_FILE", str(tmp_path / "youtube-token.enc"))

    response = client.get("/api/youtube/status")

    assert response.status_code == 200
    assert response.json()["configured"] is False
    assert response.json()["connected"] is False


def test_studio_capabilities_never_enable_paid_ai_by_default(monkeypatch):
    monkeypatch.delenv("OLLAMA_MODEL", raising=False)
    monkeypatch.delenv("COMFYUI_BASE_URL", raising=False)

    response = client.get("/api/studio/capabilities")

    assert response.status_code == 200
    assert response.json()["paid_ai_services_enabled"] is False


def test_owner_password_gate_and_login_cookie(monkeypatch):
    monkeypatch.setenv("STUDIO_ACCESS_PASSWORD", "correct-horse-battery-staple")
    monkeypatch.setenv("STUDIO_SESSION_SECRET", "a-long-random-test-session-secret-123456")
    monkeypatch.setenv("STUDIO_COOKIE_SECURE", "false")
    monkeypatch.setenv("WEB_APP_URL", "http://localhost:3000")

    blocked = client.get("/api/projects")
    assert blocked.status_code == 401

    login_response = client.post(
        "/api/auth/login",
        json={"password": "correct-horse-battery-staple"},
    )
    assert login_response.status_code == 200
    assert "studio_session" in login_response.cookies

    authorized = client.get("/api/projects", cookies=login_response.cookies)
    assert authorized.status_code == 200


def test_production_mode_fails_closed_without_owner_password(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.delenv("STUDIO_ACCESS_PASSWORD", raising=False)
    monkeypatch.delenv("STUDIO_SESSION_SECRET", raising=False)

    status = client.get("/api/auth/status")
    assert status.json()["password_required"] is True

    protected = client.get("/api/projects")
    assert protected.status_code == 401

    login = client.post("/api/auth/login", json={"password": "anything-at-all"})
    assert login.status_code == 503
