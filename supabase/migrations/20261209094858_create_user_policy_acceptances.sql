-- Applied to the BizBridge Supabase project as migration create_user_policy_acceptances.
-- The filename version matches the remote migration history entry 20261209094858.
-- The table is intentionally not exposed to anon/authenticated clients; only the
-- authenticated server-side Edge Function uses the service_role to write records.

create table public.user_policy_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  terms_version text not null check (char_length(terms_version) between 1 and 80),
  privacy_version text not null check (char_length(privacy_version) between 1 and 80),
  terms_accepted_at timestamptz not null default now(),
  privacy_acknowledged_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint user_policy_acceptances_user_versions_key
    unique (user_id, terms_version, privacy_version)
);

alter table public.user_policy_acceptances enable row level security;

revoke all on table public.user_policy_acceptances from public, anon, authenticated;
grant all on table public.user_policy_acceptances to service_role;

comment on table public.user_policy_acceptances is
  'Append-only server-recorded acceptance of versioned BizBridge Terms and Privacy Policy. Writes are performed only by the authenticated server-side Edge Function.';
