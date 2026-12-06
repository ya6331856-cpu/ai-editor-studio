revoke all privileges on table public.conversations from public, anon, authenticated;
revoke all privileges on table public.conversation_participants from public, anon, authenticated;
revoke all privileges on table public.messages from public, anon, authenticated;
grant select, insert on public.conversations to authenticated;
grant select, insert on public.conversation_participants to authenticated;
grant update (last_read_at) on public.conversation_participants to authenticated;
grant select, insert on public.messages to authenticated;
drop policy if exists "Senders can edit their own messages" on public.messages;