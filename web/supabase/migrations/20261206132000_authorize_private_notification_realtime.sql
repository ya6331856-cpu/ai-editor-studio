-- Permit authenticated users to receive only their own private notification channel.
drop policy if exists "users receive own private notifications" on realtime.messages;
create policy "users receive own private notifications"
on realtime.messages for select to authenticated
using (realtime.topic() = 'notifications:' || (select auth.uid())::text);
