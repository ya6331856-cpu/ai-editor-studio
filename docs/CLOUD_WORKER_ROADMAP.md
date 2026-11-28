# Cloud Video Worker Roadmap

## Goal
Make the Personal YouTube Creator Studio controllable from an Android phone while all heavy rendering runs on an on-demand cloud GPU. This is a private, single-owner tool, not a public SaaS.

## Current state
The current branch has a Next.js dashboard, FastAPI backend, SQLite-backed project/render queue, YouTube OAuth/analytics/upload foundations, and a local ComfyUI + Piper + FFmpeg worker. The current worker is local-machine oriented. It has not yet been proven end-to-end on a cloud GPU.

## Target architecture
1. **Phone dashboard:** Next.js UI hosted separately; responsive layout and upload/approval controls.
2. **Private API:** FastAPI with owner authentication. Production must use HTTPS, strict CORS, secure cookies, and server-side secrets.
3. **Persistent job database:** Replace the single-host SQLite queue for cloud production with a managed PostgreSQL database. Do not use a developer's personal unrelated Supabase project.
4. **Private media storage:** Store source scripts, generated assets, and final MP4s in private object storage. Use short-lived signed URLs for worker access and dashboard downloads.
5. **GPU worker:** A containerized worker claims one job, downloads only its inputs, runs image/video generation + TTS + FFmpeg, uploads outputs, writes progress, and exits. Prefer scale-to-zero / on-demand billing.
6. **YouTube publishing:** Keep OAuth tokens encrypted server-side. Upload defaults to Private. Public publishing requires an explicit confirmation in the dashboard.

## Cost and safety policy
- Initial monthly target cap: INR 5,000. INR 10,000 is an absolute upper range only after a separate user decision; it is not permission to spend.
- No provider account creation, payment method entry, credit purchase, paid deployment, or subscription without explicit user approval.
- Implement an application-level monthly spend ledger and hard job limits before enabling paid GPU execution.
- Add maximum job duration, retry limit, per-job estimated cost, monthly budget threshold, and a kill switch.
- GPU must scale to zero after each job. Never leave a dedicated GPU running unattended.
- Show estimated cost and require confirmation before starting any job expected to incur paid GPU charges.
- Alert and block new paid jobs when the monthly cap is reached. Provider-side budget controls should also be configured where supported.
- Storage, egress, idle time, failed retries, model downloads, and API usage must be included in cost estimates.

## First implementation milestones
1. Audit and test the existing API, renderer, OAuth, upload validation, and dashboard.
2. Refactor the render worker behind a provider-neutral job interface; retain local worker compatibility.
3. Add PostgreSQL job persistence and private object-storage abstraction.
4. Build a container image and a cloud-worker entrypoint with strict timeouts and cleanup.
5. Add cost estimation, spend ledger, per-job approval, and global pause switch.
6. Deploy the dashboard/API only after secrets and owner authentication are configured.
7. Run a tiny private test job, inspect output, and measure real GPU time before any production volume.
8. Connect YouTube OAuth from the phone and test an upload as Private before considering public publishing.

## Important current limitations
- The current renderer creates scene images, narration, captions, and edited cuts; it is not yet a proven full-motion generative video pipeline.
- Character consistency is currently text-prompt guidance, not reference-image identity locking.
- Music/SFX and automatic public uploads are not enabled.
- The current SQLite database and local filesystem are not suitable as the only persistence layer for an ephemeral cloud worker.
- No cloud provider has been activated and no paid AI provider has been configured.

## Owner actions that will be requested later
- Sign in to the chosen GPU provider and approve any payment method/credit purchase personally.
- Create or authorize a Google OAuth web client and enable YouTube Data API v3 + YouTube Analytics API if not already configured.
- Complete Google consent/verification steps if Google requires them.
- Connect the YouTube channel from the private dashboard and approve the requested scopes.
- Review a sample Short before authorizing any Public upload.

Never ask the owner to send passwords, API secrets, OAuth client secrets, or recovery codes in chat. Use provider dashboards and secure environment-variable entry instead.
