create or replace function public.transfer_group_admin(
  p_conversation_id uuid,
  p_new_admin_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  actor_id uuid := auth.uid();
  group_kind text;
begin
  if actor_id is null then
    raise exception 'Authentication required.' using errcode = '28000';
  end if;

  if p_new_admin_id is null or p_new_admin_id = actor_id then
    raise exception 'Choose another group member.' using errcode = '22023';
  end if;

  select c.kind
    into group_kind
    from public.conversations c
   where c.id = p_conversation_id
   for update;

  if group_kind is distinct from 'group' then
    raise exception 'Group not found.' using errcode = '22023';
  end if;

  if not exists (
    select 1
      from public.conversation_participants cp
     where cp.conversation_id = p_conversation_id
       and cp.user_id = actor_id
       and cp.role = 'admin'
  ) then
    raise exception 'Only a current group admin can transfer admin rights.' using errcode = '42501';
  end if;

  if not exists (
    select 1
      from public.conversation_participants cp
     where cp.conversation_id = p_conversation_id
       and cp.user_id = p_new_admin_id
  ) then
    raise exception 'The selected user is not a group member.' using errcode = '22023';
  end if;

  update public.conversation_participants
     set role = 'admin'
   where conversation_id = p_conversation_id
     and user_id = p_new_admin_id;

  update public.conversation_participants
     set role = 'member'
   where conversation_id = p_conversation_id
     and user_id = actor_id;
end;
$function$;

revoke all on function public.transfer_group_admin(uuid, uuid) from public;
revoke all on function public.transfer_group_admin(uuid, uuid) from anon;
grant execute on function public.transfer_group_admin(uuid, uuid) to authenticated;
