# FutureNet Social — Web foundation

This folder contains the first web-first FutureNet Social application.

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

## Current stage: interactive UI preview

- Responsive desktop sidebar and mobile bottom navigation
- Five primary destinations: Home, Explore, Create, Messages, Profile
- Demo feed, local-only text composer, and appreciation toggle
- Preview search for sample discovery topics
- Entry points for the planned AI assistant and Creator Studio

## Not connected yet

Real user accounts, database persistence, photo/video uploads, private messaging, notifications, AI execution, creator earnings, and payments are not implemented yet. Sample content and interactions stay in the browser preview and do not publish to a real social network.

## Product and safety principles

- Keep the experience mobile-first and data-efficient.
- AI suggestions must be reviewable; public actions require user authorization.
- Never ask users to share passwords, OTPs, UPI PINs, or banking credentials with the assistant.
- Do not promise creator earnings.
- Do not add paid services without explicit approval.
