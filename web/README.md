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
- Supabase Auth foundation with email/password signup, six-digit OTP verification UI, sign-in, and password recovery
- Secure `profiles` table with auto-created profile rows, public profile reads, and owner-only updates protected by RLS
- New-user profile setup screen for display name, unique username, and short bio
- Demo feed, local-only text composer, and appreciation toggle
- Preview search for sample discovery topics
- Entry points for the planned AI assistant and Creator Studio

## Not connected yet

Real social posts and feed persistence, photo/video uploads, notifications, AI execution, creator earnings, and payments are not implemented yet. The profile schema is live in the FutureNet Supabase project; profile onboarding is implemented in this branch and still needs an end-to-end signup test. Sample content and interactions stay in the browser preview and do not publish to a real social network.

## Product and safety principles

- Keep the experience mobile-first and data-efficient.
- AI suggestions must be reviewable; public actions require user authorization.
- Never ask users to share passwords, OTPs, UPI PINs, or banking credentials with the assistant.
- Do not promise creator earnings.
- Do not add paid services without explicit approval.

## Account setup (requires a FutureNet Supabase project)

The email/password signup, six-digit OTP verification UI, sign-in, session refresh, and password recovery routes are prepared for the dedicated FutureNet Supabase project. OTP email delivery depends on the project email template/SMTP configuration and has not been end-to-end verified.

1. Create a Supabase project for FutureNet Social.
2. In the project settings, add the Project URL and Publishable key to `web/.env.local` using the names in `.env.example`.
3. In Supabase Auth URL Configuration, set the Site URL to your deployed web origin and add `<origin>/auth/callback` to the redirect allow list.
4. Keep email confirmation enabled. The current signup UI expects a six-digit signup OTP; configure and test the confirmation email delivery before inviting users. Never share passwords, OTPs, or secret keys in chat or source control.

Only the Supabase publishable key belongs in the `NEXT_PUBLIC_` variable. Never place a service-role or secret key in frontend code or a `NEXT_PUBLIC_` variable.

The public account launch should wait until FutureNet Terms and Privacy Policy are reviewed and published. The current login screen is a pre-launch setup screen.


## Live posts and feed foundation

- Public text posts are stored in Supabase `public.posts` and displayed newest-first.
- Authenticated users can create, update, and delete only their own posts (database RLS).
- Appreciations use a unique user/post pair, preventing duplicate likes.
- Comments are stored in `public.post_comments`; users can add and manage only their own comments.
- Public feed reads include profile names and aggregate like/comment counts.
- Photo/video uploads, post sharing, moderation tools, and realtime feed updates are not included in this stage.


## Public profiles and follow system

- Public profile pages use `/u/[username]`.
- A profile page displays the member's bio, public posts, follower count, and following count.
- Signed-in members can follow and unfollow other members; self-follow is blocked.
- Follow relationships are protected by Supabase Row Level Security.
- Profile editing remains available at `/profile/setup`.


## Profile photos and connection lists

- Members can update their display name, username, bio, website, and profile photo.
- Avatar images are limited to JPG, PNG, or WebP and 2 MB.
- Public avatar files are stored in the `avatars` bucket; uploads and deletes are restricted to the signed-in user's own UUID folder.
- Profile pages display clickable Followers and Following lists.
- The profile editor uploads a new photo before updating the profile and attempts to clean up the previous owned avatar.


## Private direct messaging foundation

- Authenticated members can start one-to-one text conversations by searching public member names or usernames.
- Conversation membership and message reads/sends are protected by Row Level Security; messages are visible only to conversation participants.
- New messages stream into the open conversation using Supabase Realtime Postgres Changes.
- The participant read timestamp is updated when a conversation is opened.
- Direct-message channels use private Supabase Realtime authorization; only conversation members can join the `dm:<conversation-id>` topic.
- Realtime Presence shows whether the other participant is currently active in the open chat; it is not a global online indicator.
- Realtime Broadcast sends a lightweight typing indicator. Typing state is not stored as a message or persisted in the database.
- Voice notes, attachments, calls, group chats, blocking/reporting, and end-to-end encryption are not implemented yet.
