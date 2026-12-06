# FutureNet Social — Web foundation

This folder contains the first web-first FutureNet Social interface. The existing Flutter AI Editor Studio remains untouched at the repository root.

## Run locally

```bash
cd web
npm install
npm run dev
```

Open http://localhost:3000.

## Verification

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Current scope

- Responsive social feed shell and mobile navigation
- Local-only post composer and appreciation toggle
- Preview discovery topics and creator/AI entry points
- No real authentication, database, media upload, messaging, AI execution, or payments yet

All visible sample posts are demo data. Do not treat local preview interactions as persisted or published content.
