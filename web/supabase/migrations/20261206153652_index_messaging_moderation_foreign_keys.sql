create index if not exists notifications_actor_id_idx on public.notifications(actor_id);
create index if not exists user_blocks_blocked_id_idx on public.user_blocks(blocked_id);
create index if not exists user_reports_reporter_created_idx on public.user_reports(reporter_id, created_at desc);
create index if not exists user_reports_target_user_idx on public.user_reports(target_user_id);
create index if not exists user_reports_conversation_idx on public.user_reports(conversation_id);
create index if not exists user_reports_message_idx on public.user_reports(message_id);
