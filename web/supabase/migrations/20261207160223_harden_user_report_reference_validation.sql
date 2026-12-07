-- Validate that a report references a conversation the reporter belongs to
-- and, when applicable, a message/target that belongs to that conversation.

drop policy if exists "users create reports" on public.user_reports;

create policy "users create reports"
on public.user_reports
for insert
to authenticated
with check (
  reporter_id = (select auth.uid())
  and conversation_id is not null
  and private.is_conversation_member(conversation_id)
  and exists (
    select 1
    from public.conversations c
    where c.id = user_reports.conversation_id
      and (
        (
          user_reports.message_id is not null
          and exists (
            select 1
            from public.messages m
            where m.id = user_reports.message_id
              and m.conversation_id = c.id
              and m.sender_id = user_reports.target_user_id
              and m.sender_id <> (select auth.uid())
          )
        )
        or
        (
          user_reports.message_id is null
          and user_reports.target_user_id is not null
          and user_reports.target_user_id <> (select auth.uid())
          and exists (
            select 1
            from public.conversation_participants cp
            where cp.conversation_id = c.id
              and cp.user_id = user_reports.target_user_id
          )
        )
        or
        (
          user_reports.message_id is null
          and user_reports.target_user_id is null
          and c.kind = 'group'
        )
      )
  )
);
