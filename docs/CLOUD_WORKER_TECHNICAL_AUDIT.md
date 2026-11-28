# Cloud Worker Technical Audit — Phase 1

Date: 2026-11-28
Branch: video-automation-rebuild

## Audit result: cloud execution is not ready yet

The existing code is a useful local prototype, but it must not be pointed at an ephemeral GPU worker as-is.

### Verified from source
- `backend/worker/run.py` continuously polls the local SQLite queue.
- `backend/app/storage.py` stores projects, render jobs, and activity in a local SQLite file and stores render output on a local filesystem path.
- `backend/worker/shorts_renderer.py` expects local FFmpeg/FFprobe, a local Piper executable and ONNX model, and a reachable ComfyUI endpoint with a named checkpoint.
- `backend/app/main.py` currently checks local executable/model paths in its capabilities endpoint and refuses to queue a render unless those local capabilities are ready.
- The renderer creates image-based scenes with narration/captions and edits them into MP4; it is not currently a full-motion text-to-video pipeline.
- Existing Google OAuth/upload foundations need live owner-account verification before being considered production-ready.

### Blocking gaps before a cloud GPU test
1. **Queue/database:** SQLite on one host is not a safe shared queue for a separately scaled API and ephemeral workers. Move job claiming and state transitions to managed PostgreSQL with atomic claims/leases.
2. **Project payload:** worker must fetch a job's project/storyboard from the shared database, not rely on a local SQLite database.
3. **Media persistence:** worker output currently lands on local disk. Upload inputs/outputs to private object storage; use expiring signed URLs.
4. **Worker lifecycle:** add job lease/heartbeat, maximum runtime, graceful shutdown, retry policy, idempotency, and stale-job recovery.
5. **Cost guard:** paid GPU jobs must be blocked by default until a cost estimate is approved, monthly spend cap is configured, and a global pause switch is available.
6. **Secret handling:** worker needs narrowly scoped server-side credentials; never put provider keys, Google OAuth secrets, or database credentials in browser code or Git.
7. **Network security:** ComfyUI must not be exposed publicly without authentication/network isolation. Worker-to-ComfyUI traffic should remain private inside the worker environment.
8. **Observability:** persist per-step progress, provider instance ID, start/end timestamps, GPU seconds, estimated/actual cost, and sanitized error details.

## Safe implementation sequence
- Keep the current local worker working while adding a provider-neutral job contract.
- Add managed PostgreSQL and object storage adapters behind interfaces.
- Add worker container build and health checks only after persistence is shared.
- Add provider adapter for on-demand GPU provisioning with automatic termination.
- Add cost estimation and approval gate before any provider create/start call.
- Run tests with mocked provider APIs first; no real GPU instance should be created during code validation.
- Only after owner approval: create provider account/credits, configure secrets, and run one short private test render.

## Budget guardrails
- Initial planned cap: INR 5,000/month, not a payment authorization.
- INR 10,000/month is not authorized without a separate explicit decision.
- Include GPU runtime, idle time, storage, network egress, model downloads, retries, and any API charges in estimates.
- Default to no paid jobs. Require per-job approval if a provider charge is expected.
- Stop dispatching paid jobs when the app-level cap is reached; also configure provider-side spending controls when available.

## Manual owner tasks (only when requested)
- Authorize a GPU provider account/payment method directly in its official dashboard.
- Configure Google OAuth and enable YouTube Data API v3 + YouTube Analytics API.
- Connect the channel in the private Studio and approve requested permissions.
- Review sample output and explicitly approve any Public YouTube upload.

Never request passwords, API keys, OAuth secrets, payment card data, or recovery codes in chat.
