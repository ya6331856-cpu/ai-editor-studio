create or replace function private.enforce_direct_participant_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare participant_count integer;
begin
  perform 1 from public.conversations c where c.id = new.conversation_id for update;
  select count(*) into participant_count
  from public.conversation_participants cp
  where cp.conversation_id = new.conversation_id;
  if participant_count >= 2 then
    raise exception 'Direct conversations can have only two participants';
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_direct_participant_limit() from public, anon, authenticated;
create trigger enforce_direct_participant_limit
before insert on public.conversation_participants
for each row execute function private.enforce_direct_participant_limit();