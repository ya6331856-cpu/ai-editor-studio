-- Private Realtime channels for direct-message conversations.
-- A user can subscribe to dm:<conversation-uuid> only if they are a member.
create policy "conversation members can receive private realtime"
on realtime.messages
for select
to authenticated
using (
  extension in ('broadcast', 'presence')
  and case
    when (select realtime.topic()) ~ '^dm:[0-9a-fA-F-]{36}$'
    then private.is_conversation_member(substring((select realtime.topic()) from 4)::uuid)
    else false
  end
);

create policy "conversation members can send private realtime"
on realtime.messages
for insert
to authenticated
with check (
  extension in ('broadcast', 'presence')
  and case
    when (select realtime.topic()) ~ '^dm:[0-9a-fA-F-]{36}$'
    then private.is_conversation_member(substring((select realtime.topic()) from 4)::uuid)
    else false
  end
);
