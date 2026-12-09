# BizBridge — Business Discovery & Services Platform

This repository's `web/` application is the first privacy-first Business Discovery MVP.

## Product principles

- Free basic business listing for life.
- Businesses can create profiles for shops, companies, agencies and independent professionals.
- Customers can discover businesses through category, search and map-style views.
- Browsing or signing in never sends a customer's phone number to businesses.
- No selling customer data, no unsolicited calls and no bulk lead distribution.
- A customer's details are shared only for a specific request after explicit consent.
- Verification labels must describe exactly what was checked; no misleading "verified" claims.
- Sponsored placement must be clearly labelled and must not override trust signals.

## Web app

See [web/README.md](web/README.md) for setup and verification commands.

The current MVP is a front-end prototype with illustrative sample listings. It does not yet connect authentication, a database, live maps, document verification, chat, booking or payments. Form submissions stay in local UI state and are not sent to a server.

## Existing app files

Only the previous web prototype under `web/` has been replaced. The root Flutter app and other repository files are left untouched.
