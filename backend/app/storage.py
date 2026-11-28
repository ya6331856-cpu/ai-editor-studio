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


def connect() -> sqlite3.Connection:
    connection = sqlite3.connect(database_path())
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
