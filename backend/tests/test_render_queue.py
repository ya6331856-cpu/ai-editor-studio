from app.storage import (
    claim_next_render_job,
    enqueue_render_job,
    get_render_job,
    record_render_completed,
    save_project,
    update_render_job,
)


def test_render_job_queue_lifecycle(monkeypatch, tmp_path):
    monkeypatch.setenv("STUDIO_DB_PATH", str(tmp_path / "render-queue.sqlite3"))
    plan = {
        "word_count": 10,
        "total_estimated_duration_seconds": 15,
        "scenes": [{"scene_number": 1, "visual_prompt": "A vertical cinematic city"}],
    }
    project_id = save_project("Queue test", "A script long enough for the project record.", plan)

    job_id = enqueue_render_job(project_id)
    assert enqueue_render_job(project_id) == job_id

    queued = get_render_job(job_id)
    assert queued["status"] == "queued"
    assert queued["project_title"] == "Queue test"

    claimed = claim_next_render_job()
    assert claimed["id"] == job_id
    assert claimed["status"] == "running"
    assert claimed["project"]["storyboard"]["scenes"][0]["scene_number"] == 1

    update_render_job(job_id, progress=55, current_step="Rendering scene clips")
    running = get_render_job(job_id)
    assert running["progress"] == 55
    assert running["current_step"] == "Rendering scene clips"

    output_path = str(tmp_path / "final_shorts.mp4")
    update_render_job(
        job_id,
        status="completed",
        progress=100,
        current_step="Ready",
        output_path=output_path,
    )
    record_render_completed(job_id, project_id, "Queue test", output_path)

    done = get_render_job(job_id)
    assert done["status"] == "completed"
    assert done["output_path"] == output_path
