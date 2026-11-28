import json
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Any


def database_path() -> Path:
    configured = os.getenv("STUDIO_DB_PATH")
    path = Path(configured) if configured else Path(__file__).resolve().parent.parent / "data" / "studio.sqlite3"
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    try:
        path.parent.chmod(0o700)
    except OSError:
        pass
    return path


def render_directory() -> Path:
    configured = os.getenv("STUDIO_RENDER_DIR")
    path = Path(configured).expanduser() if configured else Path(__file__).resolve().parent.parent / "data" / "renders"
    path.mkdir(parents=True, exist_ok=True, mode=0o700)
    try:
        path.chmod(0o700)
    except OSError:
        pass
    return path.resolve()


def connect() -> sqlite3.Connection:
    connection = sqlite3.connect(database_path(), timeout=30)
    connection.row_factory = sqlite3.Row
    connection.execute(
        """CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            script TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'storyboard',
            word_count INTEGER NOT NULL DEFAULT 0,
            estimated_seconds INTEGER NOT NULL DEFAULT 0,
            storyboard_json TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )"""
    )
    connection.execute(
        """CREATE TABLE IF NOT EXISTS activity_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_type TEXT NOT NULL,
            title TEXT NOT NULL,
            reference_id TEXT,
            details_json TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )"""
    )
    connection.execute(
        """CREATE TABLE IF NOT EXISTS render_jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL,
            status TEXT NOT NULL DEFAULT 'queued',
            progress INTEGER NOT NULL DEFAULT 0,
            current_step TEXT NOT NULL DEFAULT 'Queued',
            output_path TEXT,
            error_message TEXT,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )"""
    )
    connection.commit()
    try:
        database_path().chmod(0o600)
    except OSError:
        pass
    return connection


@contextmanager
def db_session():
    connection = connect()
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def save_project(title: str, script: str, plan: dict[str, Any]) -> int:
    with db_session() as connection:
        cursor = connection.execute(
            """INSERT INTO projects (title, script, status, word_count, estimated_seconds, storyboard_json)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                title,
                script,
                "storyboard",
                int(plan.get("word_count", 0)),
                int(plan.get("total_estimated_duration_seconds", 0)),
                json.dumps(plan, ensure_ascii=False),
            ),
        )
        project_id = int(cursor.lastrowid)
        connection.execute(
            "INSERT INTO activity_events (event_type, title, reference_id, details_json) VALUES (?, ?, ?, ?)",
            ("storyboard_created", title, str(project_id), json.dumps({"scenes": len(plan.get("scenes", []))})),
        )
        return project_id


def get_project(project_id: int) -> dict[str, Any] | None:
    with db_session() as connection:
        row = connection.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not row:
            return None
        result = dict(row)
        result["storyboard"] = json.loads(result.pop("storyboard_json") or "{}")
        return result


def list_projects(limit: int = 50) -> list[dict[str, Any]]:
    with db_session() as connection:
        rows = connection.execute(
            """SELECT id, title, status, word_count, estimated_seconds, created_at
               FROM projects ORDER BY id DESC LIMIT ?""",
            (max(1, min(limit, 100)),),
        ).fetchall()
        return [dict(row) for row in rows]


def project_counts() -> dict[str, int]:
    with db_session() as connection:
        project_count = connection.execute("SELECT COUNT(*) FROM projects").fetchone()[0]
        uploaded_count = connection.execute(
            "SELECT COUNT(*) FROM activity_events WHERE event_type = 'youtube_short_uploaded'"
        ).fetchone()[0]
        return {"projects_created": int(project_count), "shorts_uploaded_via_studio": int(uploaded_count)}


def record_youtube_upload(video_id: str, title: str, privacy_status: str) -> None:
    with db_session() as connection:
        connection.execute(
            """INSERT INTO activity_events (event_type, title, reference_id, details_json)
               VALUES (?, ?, ?, ?)""",
            ("youtube_short_uploaded", title, video_id, json.dumps({"privacy_status": privacy_status})),
        )


def list_activity(limit: int = 30) -> list[dict[str, Any]]:
    with db_session() as connection:
        rows = connection.execute(
            """SELECT id, event_type, title, reference_id, details_json, created_at
               FROM activity_events ORDER BY id DESC LIMIT ?""",
            (max(1, min(limit, 100)),),
        ).fetchall()
        results = []
        for row in rows:
            item = dict(row)
            item["details"] = json.loads(item.pop("details_json") or "{}")
            results.append(item)
        return results


def enqueue_render_job(project_id: int) -> int:
    with db_session() as connection:
        project = connection.execute("SELECT title FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not project:
            raise ValueError("Project not found.")
        active = connection.execute(
            "SELECT id FROM render_jobs WHERE project_id = ? AND status IN ('queued', 'running') ORDER BY id DESC LIMIT 1",
            (project_id,),
        ).fetchone()
        if active:
            return int(active["id"])
        cursor = connection.execute(
            "INSERT INTO render_jobs (project_id, status, progress, current_step) VALUES (?, 'queued', 0, 'Waiting for the local render worker')",
            (project_id,),
        )
        job_id = int(cursor.lastrowid)
        connection.execute("UPDATE projects SET status = 'render_queued', updated_at = CURRENT_TIMESTAMP WHERE id = ?", (project_id,))
        connection.execute(
            "INSERT INTO activity_events (event_type, title, reference_id, details_json) VALUES (?, ?, ?, ?)",
            ("render_queued", project["title"], str(job_id), json.dumps({"project_id": project_id})),
        )
        return job_id


def claim_next_render_job() -> dict[str, Any] | None:
    connection = connect()
    try:
        connection.execute("BEGIN IMMEDIATE")
        row = connection.execute(
            "SELECT id, project_id FROM render_jobs WHERE status = 'queued' ORDER BY id ASC LIMIT 1"
        ).fetchone()
        if not row:
            connection.commit()
            return None
        job_id = int(row["id"])
        connection.execute(
            """UPDATE render_jobs SET status = 'running', progress = 1,
               current_step = 'Preparing local production tools', updated_at = CURRENT_TIMESTAMP
               WHERE id = ? AND status = 'queued'""",
            (job_id,),
        )
        connection.execute("UPDATE projects SET status = 'rendering', updated_at = CURRENT_TIMESTAMP WHERE id = ?", (int(row["project_id"]),))
        project = connection.execute("SELECT * FROM projects WHERE id = ?", (int(row["project_id"]),)).fetchone()
        job = connection.execute("SELECT * FROM render_jobs WHERE id = ?", (job_id,)).fetchone()
        connection.commit()
        if not project or not job:
            return None
        result = dict(job)
        project_data = dict(project)
        project_data["storyboard"] = json.loads(project_data.pop("storyboard_json") or "{}")
        result["project"] = project_data
        return result
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def update_render_job(
    job_id: int,
    *,
    status: str | None = None,
    progress: int | None = None,
    current_step: str | None = None,
    output_path: str | None = None,
    error_message: str | None = None,
) -> None:
    assignments = ["updated_at = CURRENT_TIMESTAMP"]
    values: list[Any] = []
    for key, value in [
        ("status", status),
        ("progress", progress),
        ("current_step", current_step),
        ("output_path", output_path),
        ("error_message", error_message),
    ]:
        if value is not None:
            assignments.append(f"{key} = ?")
            values.append(value)
    values.append(job_id)
    with db_session() as connection:
        connection.execute(f"UPDATE render_jobs SET {', '.join(assignments)} WHERE id = ?", values)


def get_render_job(job_id: int) -> dict[str, Any] | None:
    with db_session() as connection:
        row = connection.execute(
            """SELECT r.*, p.title AS project_title
               FROM render_jobs r JOIN projects p ON p.id = r.project_id
               WHERE r.id = ?""",
            (job_id,),
        ).fetchone()
        return dict(row) if row else None


def record_render_completed(job_id: int, project_id: int, title: str, output_path: str) -> None:
    with db_session() as connection:
        connection.execute(
            "UPDATE projects SET status = 'rendered', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (project_id,),
        )
        connection.execute(
            "INSERT INTO activity_events (event_type, title, reference_id, details_json) VALUES (?, ?, ?, ?)",
            ("render_completed", title, str(job_id), json.dumps({"project_id": project_id, "output_path": output_path})),
        )


def record_render_failed(job_id: int, project_id: int, title: str, error: str) -> None:
    with db_session() as connection:
        connection.execute(
            "UPDATE projects SET status = 'render_failed', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (project_id,),
        )
        connection.execute(
            "INSERT INTO activity_events (event_type, title, reference_id, details_json) VALUES (?, ?, ?, ?)",
            ("render_failed", title, str(job_id), json.dumps({"project_id": project_id, "error": error[:1200]})),
        )
