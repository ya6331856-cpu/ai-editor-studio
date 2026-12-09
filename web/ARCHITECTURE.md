# BizBridge application architecture

This document defines the target structure for the BizBridge web application. All BizBridge implementation changes must stay inside `web/`; the root Flutter AI Editor Studio app is out of scope.

## Product surfaces

1. **Customer discovery** — public, guest-first directory. Visitors can browse categories, published businesses, public services and public business details without signing in.
2. **Business workspace** — authenticated business owners and authorized team members manage their own listings, services, locations and enquiries.
3. **Admin workspace** — authorized platform staff review listings, manage categories, handle reports and moderate the platform. Admin authorization must be checked server-side; never trust client-side role flags.

## Route map

| Route | Surface | Access |
| --- | --- | --- |
| `/` | Home and discovery | Public |
| `/search` | Search results and filters | Public |
| `/categories/[slug]` | Category and service discovery | Public |
| `/business/[slug]` | Public business profile | Public |
| `/auth` | Email OTP sign-in | Public |
| `/account` | Customer account and privacy controls | Signed-in customer |
| `/account/favourites` | Saved businesses | Signed-in customer |
| `/account/requests` | Customer enquiries and bookings | Signed-in customer; own records only |
| `/owner` | Business workspace overview | Authorized business member |
| `/owner/businesses/[id]` | Manage one business | Authorized member of that business |
| `/owner/businesses/[id]/services` | Manage business services | Authorized member of that business |
| `/owner/businesses/[id]/locations` | Manage business locations | Authorized member of that business |
| `/owner/businesses/[id]/enquiries` | Business enquiries | Authorized owner/manager as policy permits |
| `/admin` | Platform operations | Server-verified admin only |
| `/admin/businesses` | Listing review and moderation | Server-verified admin only |
| `/admin/categories` | Category management | Server-verified admin only |
| `/admin/reports` | Abuse and complaint handling | Server-verified admin only |

Routes are the planned product map. A route must not be presented as working until its page, authorization and data flow are implemented and tested.

## Recommended source layout

```text
web/src/
  app/
    (public)/
      page.tsx
      search/page.tsx
      categories/[slug]/page.tsx
      business/[slug]/page.tsx
    (auth)/
      auth/page.tsx
    (customer)/
      account/page.tsx
      account/favourites/page.tsx
      account/requests/page.tsx
    (owner)/
      owner/page.tsx
      owner/businesses/[id]/...
    (admin)/
      admin/page.tsx
      admin/businesses/page.tsx
      admin/categories/page.tsx
      admin/reports/page.tsx
    layout.tsx
    globals.css
  components/
    ui/
    layout/
    directory/
    business/
    auth/
    forms/
  features/
    directory/
    business-profile/
    enquiries/
    favourites/
    owner/
    admin/
  lib/
    supabase.ts
    auth/
    permissions/
    data/
    validation/
    privacy/
    utils/
  types/
    database.ts
    domain.ts
```

Next.js route groups in parentheses organize code without adding URL segments. The layout above is a target structure; do not create empty placeholder pages just to make every route appear complete.

## Data and authorization boundaries

- Public/anonymous reads are limited to active categories, active services, and published active business data.
- Private business contacts remain separate from public listing data and are not queried by discovery pages.
- Customer contact details are not sold or exposed to businesses for marketing. A customer initiates a specific enquiry and explicitly consents before any approved enquiry content is shared.
- Customer records and requests are visible only to their owner and appropriately authorized business members, enforced by Supabase RLS.
- Business workspaces must verify membership for the requested business on every data operation.
- Admin access must use trusted server-side authorization and database policies. Never allow users to grant themselves owner, manager or admin roles.
- Browser code uses only the Supabase publishable key. Service-role keys and SMTP secrets must never be shipped to the client.

## Shared UX and engineering rules

- Keep the BizBridge brand green `#314C3B`, support light and dark themes, and use responsive accessible components.
- Prefer reusable UI primitives and feature-level components over growing one large page component.
- Keep loading, empty, error and success states explicit.
- Mark demo/sample content clearly. Never invent ratings, reviews, verification, distance, opening hours or live map accuracy.
- Respect reduced-motion preferences.
- Validate user input on the server as well as the client.
- Do not change the root Flutter application or unrelated Supabase projects.

## Delivery sequence

1. Stabilize the public directory and data-loading boundary.
2. Modularize the current discovery page into reusable layout, search, filters, listing cards and profile components.
3. Implement public business profile and category/search routes.
4. Connect enquiry creation with explicit consent and verify RLS behavior.
5. Build customer account and request history.
6. Build business onboarding and owner workspace with server-verified membership.
7. Build admin moderation tools with server-verified roles.
8. Add real maps, messaging, booking and notifications only after their privacy, cost and operational requirements are defined.

## Current implementation status

This is an architecture plan, not a claim that every route or feature is already implemented. The current preview still contains sample directory content; real enquiry submission, business onboarding, owner operations, admin operations and live maps must be delivered and verified separately.
