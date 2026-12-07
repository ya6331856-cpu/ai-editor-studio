-- Reject null moderation actions at the database boundary as well.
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

  if p_action is null or p_action not in ('reviewed','dismissed') then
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
