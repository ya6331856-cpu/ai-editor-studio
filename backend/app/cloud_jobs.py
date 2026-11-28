"""Provider-neutral cloud render contract and fail-closed cost policy.

This module does not provision infrastructure or start paid jobs. It gives API
and worker adapters one validated payload and a deterministic budget gate.
All monetary values are INR paise to avoid floating-point accounting errors.
"""
from __future__ import annotations

import hashlib
import json
import os
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class CloudRenderJob(BaseModel):
    """Portable job message; contains data, never local filesystem paths."""

    model_config = ConfigDict(extra="forbid")

    schema_version: Literal["1"] = "1"
    job_id: str = Field(min_length=1, max_length=128)
    idempotency_key: str = Field(min_length=16, max_length=128)
    project_id: str = Field(min_length=1, max_length=128)
    title: str = Field(min_length=1, max_length=180)
    script: str = Field(min_length=20, max_length=200000)
    aspect_ratio: Literal["9:16", "16:9", "1:1"] = "9:16"
    storyboard: dict[str, Any]
    output_object_key: str = Field(min_length=1, max_length=512)
    max_runtime_seconds: int = Field(default=900, ge=60, le=3600)
    requested_gpu: str = Field(default="unspecified", min_length=1, max_length=80)

    @field_validator("output_object_key")
    @classmethod
    def safe_object_key(cls, value: str) -> str:
        if value.startswith("/") or ".." in value.split("/") or "\\" in value:
            raise ValueError("output_object_key must be a relative object-storage key")
        return value


class CloudCostEstimate(BaseModel):
    gpu_seconds: int = Field(ge=0)
    gpu_rate_paise_per_hour: int = Field(ge=0)
    storage_egress_paise: int = Field(default=0, ge=0)
    retry_reserve_paise: int = Field(default=0, ge=0)
    total_paise: int = Field(ge=0)


class CloudCostDecision(BaseModel):
    allowed: bool
    reason: str
    estimate_paise: int
    monthly_cap_paise: int
    month_to_date_paise: int
    paid_jobs_enabled: bool


def estimate_cloud_cost(
    *,
    gpu_seconds: int,
    gpu_rate_paise_per_hour: int,
    storage_egress_paise: int = 0,
    retry_reserve_paise: int = 0,
) -> CloudCostEstimate:
    if min(gpu_seconds, gpu_rate_paise_per_hour, storage_egress_paise, retry_reserve_paise) < 0:
        raise ValueError("Cost inputs cannot be negative")
    # Round up to the next paise so estimates never understate GPU cost.
    gpu_cost = (gpu_seconds * gpu_rate_paise_per_hour + 3599) // 3600
    total = gpu_cost + storage_egress_paise + retry_reserve_paise
    return CloudCostEstimate(
        gpu_seconds=gpu_seconds,
        gpu_rate_paise_per_hour=gpu_rate_paise_per_hour,
        storage_egress_paise=storage_egress_paise,
        retry_reserve_paise=retry_reserve_paise,
        total_paise=total,
    )


def evaluate_cloud_cost(
    estimate: CloudCostEstimate,
    *,
    month_to_date_paise: int = 0,
    monthly_cap_paise: int | None = None,
    paid_jobs_enabled: bool | None = None,
    job_approved: bool = False,
) -> CloudCostDecision:
    """Fail closed: no paid work without enablement AND explicit per-job approval."""
    if month_to_date_paise < 0:
        raise ValueError("month_to_date_paise cannot be negative")
    cap = monthly_cap_paise
    if cap is None:
        # ₹5,000 default planning cap. This is a limit, not spending permission.
        cap = int(os.getenv("CLOUD_MONTHLY_CAP_PAISE", "500000"))
    enabled = (
        os.getenv("CLOUD_PAID_JOBS_ENABLED", "false").strip().lower() == "true"
        if paid_jobs_enabled is None else paid_jobs_enabled
    )
    reason = "Paid cloud jobs are disabled by default."
    allowed = False
    if cap <= 0:
        reason = "Monthly cloud budget cap is zero or invalid."
    elif month_to_date_paise + estimate.total_paise > cap:
        reason = "This job would exceed the monthly cloud budget cap."
    elif not enabled:
        reason = "Paid cloud jobs are disabled by default."
    elif not job_approved:
        reason = "This job needs explicit owner approval before any paid GPU is started."
    else:
        allowed = True
        reason = "Within budget and explicitly approved."
    return CloudCostDecision(
        allowed=allowed,
        reason=reason,
        estimate_paise=estimate.total_paise,
        monthly_cap_paise=cap,
        month_to_date_paise=month_to_date_paise,
        paid_jobs_enabled=enabled,
    )


def make_idempotency_key(project_id: str, storyboard: dict[str, Any]) -> str:
    """Stable key prevents duplicate provider submissions after network retries."""
    canonical = json.dumps(storyboard, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    digest = hashlib.sha256(f"{project_id}:{canonical}".encode("utf-8")).hexdigest()
    return f"shorts-{digest}"
