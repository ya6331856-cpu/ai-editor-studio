import os
import time
import traceback
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env", override=False)

from app.storage import claim_next_render_job, record_render_failed, update_render_job
from worker.shorts_renderer import render_shorts_job


def run_forever() -> None:
    poll_seconds = max(1, int(os.getenv("RENDER_WORKER_POLL_SECONDS", "3")))
    print("Personal Creator Studio render worker started. Waiting for local render jobs.")
    while True:
        job = None
        try:
            job = claim_next_render_job()
            if job is None:
                time.sleep(poll_seconds)
                continue
            print(f"Starting render job #{job['id']} for project #{job['project_id']}")
            render_shorts_job(job)
            print(f"Render job #{job['id']} completed.")
        except KeyboardInterrupt:
            print("Render worker stopped.")
            return
        except Exception as exc:
            traceback.print_exc()
            if job:
                update_render_job(
                    int(job["id"]),
                    status="failed",
                    current_step="Render failed",
                    error_message=str(exc)[:1800],
                )
                record_render_failed(
                    int(job["id"]),
                    int(job["project_id"]),
                    str(job["project"]["title"]),
                    str(exc),
                )
            time.sleep(poll_seconds)


if __name__ == "__main__":
    run_forever()
