create or replace function private.is_conversation_creator(target_conversation uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
 select exists (
  select 1 from public.conversations c
  where c.id = target_conversation and c.created_by = (select auth.uid())
 );
$$;
revoke all on function private.is_conversation_creator(uuid) from public, anon;
grant execute on function private.is_conversation_creator(uuid) to authenticated;

drop policy if exists "Conversation admins can add participants" on public.conversation_participants;
create policy "Conversation admins can add participants" on public.conversation_participants
 for insert to authenticated with check (
  private.is_conversation_creator(conversation_id)
  or private.is_conversation_admin(conversation_id)
 );

drop policy if exists "conversation members can read voice notes" on storage.objects;
create policy "conversation members can read voice notes" on storage.objects
 for select to authenticated using (
  bucket_id = 'voice-notes'
  and case
   when (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
    and (storage.foldername(name))[2] ~* '^[0-9a-f-]{36}$'
   then private.is_conversation_member(((storage.foldername(name))[1])::uuid)
    and not private.is_blocked_between((select auth.uid()), ((storage.foldername(name))[2])::uuid)
   else false
  end
);
