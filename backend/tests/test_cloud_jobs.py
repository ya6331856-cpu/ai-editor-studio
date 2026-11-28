import pytest
from pydantic import ValidationError

from app.cloud_jobs import (
    CloudRenderJob,
    estimate_cloud_cost,
    evaluate_cloud_cost,
    make_idempotency_key,
)


def test_job_contract_rejects_local_paths_and_traversal():
    with pytest.raises(ValidationError):
        CloudRenderJob(
            job_id="job-1", idempotency_key="a" * 16, project_id="p1",
            title="Test", script="This is a sufficiently long script for a test.",
            storyboard={"scenes": []}, output_object_key="../private/video.mp4",
        )


def test_job_contract_accepts_portable_storage_key():
    job = CloudRenderJob(
        job_id="job-1", idempotency_key="a" * 16, project_id="p1",
        title="Test", script="This is a sufficiently long script for a test.",
        storyboard={"scenes": []}, output_object_key="renders/p1/job-1/final.mp4",
    )
    assert job.schema_version == "1"
    assert job.output_object_key.startswith("renders/")


def test_estimate_rounds_gpu_cost_up_to_paise():
    estimate = estimate_cloud_cost(gpu_seconds=1, gpu_rate_paise_per_hour=10000)
    assert estimate.total_paise == 3


def test_paid_jobs_are_blocked_by_default(monkeypatch):
    monkeypatch.setenv("CLOUD_PAID_JOBS_ENABLED", "false")
    estimate = estimate_cloud_cost(gpu_seconds=600, gpu_rate_paise_per_hour=10000)
    decision = evaluate_cloud_cost(estimate, job_approved=True)
    assert decision.allowed is False
    assert "disabled" in decision.reason.lower()


def test_paid_job_requires_explicit_approval_even_when_enabled(monkeypatch):
    monkeypatch.setenv("CLOUD_PAID_JOBS_ENABLED", "true")
    estimate = estimate_cloud_cost(gpu_seconds=600, gpu_rate_paise_per_hour=10000)
    decision = evaluate_cloud_cost(estimate, paid_jobs_enabled=True, job_approved=False)
    assert decision.allowed is False
    assert "approval" in decision.reason.lower()


def test_job_cannot_exceed_monthly_cap(monkeypatch):
    monkeypatch.setenv("CLOUD_PAID_JOBS_ENABLED", "true")
    estimate = estimate_cloud_cost(gpu_seconds=3600, gpu_rate_paise_per_hour=100000)
    decision = evaluate_cloud_cost(
        estimate, month_to_date_paise=450000, monthly_cap_paise=500000,
        paid_jobs_enabled=True, job_approved=True,
    )
    assert decision.allowed is False
    assert "exceed" in decision.reason.lower()


def test_idempotency_key_is_stable_and_content_sensitive():
    first = make_idempotency_key("project-1", {"scenes": [{"text": "hello"}]})
    second = make_idempotency_key("project-1", {"scenes": [{"text": "hello"}]})
    changed = make_idempotency_key("project-1", {"scenes": [{"text": "changed"}]})
    assert first == second
    assert first != changed
