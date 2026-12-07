create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.ai_request_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now()
);

create index ai_request_events_user_time_idx
  on public.ai_request_events(user_id, requested_at desc);

alter table public.ai_request_events enable row level security;
revoke all on public.ai_request_events from public, anon, authenticated;
grant insert on public.ai_request_events to authenticated;

create policy "Members can record their own AI request"
  on public.ai_request_events
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create or replace function private.enforce_ai_request_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := (select auth.uid());
  recent_count bigint;
begin
  if caller_id is null or new.user_id <> caller_id then
    raise exception using
      errcode = '42501',
      message = 'AI request must belong to the signed-in user';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext(caller_id::text),
    160726
  );

  delete from public.ai_request_events
  where user_id = caller_id
    and requested_at < pg_catalog.now() - interval '1 day';

  select count(*)
    into recent_count
    from public.ai_request_events
   where user_id = caller_id
     and requested_at >= pg_catalog.now() - interval '1 minute';

  if recent_count >= 8 then
    raise exception using
      errcode = 'P0001',
      message = 'AI_RATE_LIMIT_EXCEEDED';
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_ai_request_limit() from public, anon, authenticated;

drop trigger if exists enforce_ai_request_limit_before_insert on public.ai_request_events;
create trigger enforce_ai_request_limit_before_insert
before insert on public.ai_request_events
for each row
execute function private.enforce_ai_request_limit();
