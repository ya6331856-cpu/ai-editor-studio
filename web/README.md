# FutureNet Social — Web foundation

FutureNet Social is a mobile-first social platform foundation under FutureNet Labs. The current product is being built as a modular web app first, with Android-friendly layouts and a path to native capabilities later.

## Run locally

Requires Node.js 22 or later.

```bash
cd web
npm install
npm run dev
```

Open http://localhost:3000.

## Verification

Run these checks from this folder:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

GitHub Actions runs the same checks for pushes to the active development branch.

## Implemented

### Account and identity
- Supabase Auth foundation for email/password sign-up and sign-in, six-digit email OTP confirmation, password recovery, and session handling.
- Profile rows are created for new users.
- Public profile reads and owner-only profile updates are protected by Row Level Security (RLS).
- Profile setup supports display name, unique username, bio, website, and JPG/PNG/WebP avatar upload up to 2 MB.
- Avatar uploads and deletes are restricted to the authenticated user's own UUID folder.

### Social feed
- Public text and photo posts are stored in Supabase and shown newest-first.
- Photo posts accept one JPG, PNG, WebP, or GIF image up to 10 MB, with public read access and owner-folder upload/delete policies.
- Signed-in users can create posts, appreciate posts, comment, delete their own posts, and share public post links through the native share sheet or copy-link fallback.
- Following relationships are protected by RLS.
- The feed supports For You and Following views and refreshes from Supabase Realtime changes.
- Notifications are generated for follows, post appreciations, comments, and direct messages.

### Messages
- Direct and group conversations with text messages.
- Group admin controls: add/remove members, rename groups, transfer admin, and leave groups.
- Read receipts, typing indicators, and active status in the open conversation.
- Voice notes with upload limits and private Storage access.
- Private image/document attachments with signed URLs and membership checks.
- Blocking prevents direct contact across a blocked relationship.
- Users can submit reports about users, messages, and conversations.

### Notifications
- Follow, appreciation, comment, and direct-message activity.
- Read/unread status, mark-all-read, and private Realtime updates.
- In-app notifications only; mobile push notifications are not connected.

### Creator Studio
- Real counts for published posts, followers, following, appreciations, and comments.
- A 28-day follower-growth view and top posts among the latest 20 posts.
- Content calendar for planning posts and tracking planned/completed/cancelled ideas.
- Calendar entries are planning records only; they do not automatically schedule or publish posts.

### Mobile install and web security
- Web app manifest, FutureNet icon, and Apple touch icon for mobile home-screen installation.
- Security headers for MIME sniffing, framing, referrer leakage, HSTS, and same-origin camera/microphone permissions.
- Robots rules keep API and signed-in account routes out of search indexing while leaving public discovery/profile pages crawlable.

### Settings and AI entry point
- Account settings hub with signed-in account status, profile editing, privacy and terms links, and sign out.
- A dedicated AI Assistant page, app-wide shortcut, authenticated Gemini server route, and session-only chat UI.
- Gemini uses the server-only `GEMINI_API_KEY` secret; the default model is `gemini-3.5-flash-lite` and can be overridden with `GEMINI_MODEL`.
- Current Google pricing lists free input/output tokens for this model (subject to free-tier quotas); paid Standard rates are $0.30 per million input tokens and $2.50 per million output tokens. Google says free-tier content may be used to improve its products; paid-tier content is not.
- The member must explicitly consent before prompts are sent to Google. Chat history is not saved by FutureNet; only the most recent eight turns are sent per request.
- The API key is not configured in this repository or Vercel yet, so live AI chat remains disabled until the secret is added to the Preview environment. The assistant page links to Google's current pricing and shows the default model's Standard paid rate.

## Not implemented yet

- Video publishing in the main feed.
- Offline caching/service worker support; the current PWA work provides install metadata and icons, not offline mode.
- AI-generated content or AI-managed account workflows. The text-chat route is prepared but remains offline until the Gemini secret is configured.
- Push notifications.
- Voice/video calls and live streaming.
- Creator earnings, subscriptions, gifts, brand deals, and payouts.
- Admin moderation dashboard and report triage.
- End-to-end encryption for messages.
- Automated post scheduling and publishing.

Do not present these items as working features until their integrations and end-to-end tests are complete.

## Security and product principles

- Keep user data access protected by database RLS and Storage policies.
- Never expose Supabase service-role or secret keys in browser code or any `NEXT_PUBLIC_*` variable.
- Never ask users to share passwords, OTPs, UPI PINs, or banking credentials with the assistant.
- AI-generated suggestions must be reviewable. Publishing, sending, and financial actions require explicit user authorization.
- Private chat content must not be analysed by AI without permission.
- Reports can be submitted, but no staffed moderation workflow is claimed until an admin review system exists.
- Do not promise creator earnings or add paid third-party services without explicit approval.
- Keep uploads size-limited and validate MIME types; video delivery should use a dedicated streaming service only after its cost and security model are approved.
- Gemini API calls require signed-in users, explicit user consent, short chat context, bounded output tokens, and server-side secrets. A Supabase database trigger atomically limits each signed-in account to 8 AI requests per minute; request payloads are capped at 64 KB and chat messages are sequence-validated.

## Environment setup

Create `.env.local` inside `web/` using the variable names from `.env.example`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Only the Supabase publishable key belongs in a `NEXT_PUBLIC_` variable. Never put a service-role or secret API key in frontend code, GitHub, or chat.

In Supabase Auth URL Configuration, set the Site URL to the deployed web origin and add `<origin>/auth/callback` to the redirect allow list. Email OTP delivery depends on the project's email template/SMTP configuration and must be tested before inviting public users.

## Development and release status

- Active development branch: `futurenet/stage-1-web-foundation`.
- Changes on this branch have not been merged into `main`.
- A successful production deployment has not been completed.
- Batch changes and finish the milestone checks before attempting one Vercel preview deployment.
- Do not deploy to production or merge the branch without explicit approval.
