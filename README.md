# FutureNet Social

**FutureNet Labs** ka first flagship product: an AI-native social platform designed to make sharing, creating, messaging, and creator workflows simpler.

## Current stage

The mobile-first web foundation lives in [web/](web/). It currently provides an interactive UI preview with sample posts and local-only interactions.

The following are **not connected yet**: real accounts, database, persistent posts, media uploads, messaging, AI execution, notifications, monetization, and payments. Preview actions do not publish anything to a real social network.

## Run the web app

Requires Node.js 22 or later.

```bash
cd web
npm install
npm run dev
```

Open http://localhost:3000.

## Quality checks

Run from the `web/` directory:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Product principles

- Keep the experience mobile-first, clear, and easy to use.
- AI prepares work and previews it; public actions require appropriate user authorization.
- Never ask the AI to handle passwords, OTPs, UPI PINs, or banking credentials.
- Keep creator earnings and payout status transparent; never promise guaranteed income.
- Add paid services only after explicit approval.
- Build in small, tested stages before connecting real users or production services.


### Private voice notes
- Direct-message voice notes use the private `voice-notes` Storage bucket (10 MB max; WebM, MP4, OGG, MP3).
- Recordings are limited to 120 seconds in the web client, uploaded under `<conversation-id>/<sender-user-id>/<random-file>`, and played through short-lived signed URLs after membership authorization.
- `messages` stores a `voice` message type, storage path, MIME type, and duration; text messages retain their existing 1–4,000 character validation.
- Storage RLS restricts uploads to authenticated conversation members, reads to conversation members, and deletion to the uploading sender. No public audio URLs are used.
- Browser microphone permission and MediaRecorder support are required. Voice-note flow still needs an end-to-end test with two real accounts before launch.
