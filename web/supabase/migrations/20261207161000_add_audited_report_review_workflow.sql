-- Add an auditable, server-only moderation review workflow.
alter table public.user_reports
  add column if not exists status text not null default 'open'
    check (status in ('open','reviewed','dismissed')),
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists resolution_note text not null default ''
    check (char_length(resolution_note) <= 2000);

create index if not exists user_reports_status_created_idx
  on public.user_reports(status, created_at desc);

create table if not exists public.user_report_audit_log (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.user_reports(id) on delete restrict,
  admin_id uuid not null references auth.users(id) on delete restrict,
  action text not null check (action in ('reviewed','dismissed')),
  note text not null default '' check (char_length(note) <= 2000),
  created_at timestamptz not null default now()
);

alter table public.user_report_audit_log enable row level security;
revoke all on public.user_report_audit_log from public, anon, authenticated;
grant select, insert on public.user_report_audit_log to service_role;

create or replace function public.admin_review_user_report(
  p_report_id uuid,
  p_admin_id uuid,
  p_action text,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_report_id is null or p_admin_id is null then
    raise exception 'Report and admin are required.' using errcode = '22023';
  end if;

  if p_action not in ('reviewed','dismissed') then
    raise exception 'Unsupported moderation action.' using errcode = '22023';
  end if;

  if p_note is null or char_length(p_note) > 2000 then
    raise exception 'Note must be 2000 characters or fewer.' using errcode = '22023';
  end if;

  perform 1
  from public.user_reports
  where id = p_report_id
  for update;

  if not found then
    raise exception 'Report not found.' using errcode = 'P0002';
  end if;

  update public.user_reports
  set status = p_action,
      reviewed_by = p_admin_id,
      reviewed_at = pg_catalog.now(),
      resolution_note = p_note
  where id = p_report_id;

  insert into public.user_report_audit_log(report_id, admin_id, action, note)
  values (p_report_id, p_admin_id, p_action, p_note);
end;
$$;

revoke all on function public.admin_review_user_report(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.admin_review_user_report(uuid,uuid,text,text) to service_role;
