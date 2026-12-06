-- Trigger functions are invoked by database triggers, not exposed as client RPCs.
revoke all on function public.create_follow_notification() from public, anon, authenticated;
revoke all on function public.create_message_notification() from public, anon, authenticated;
revoke all on function public.create_post_activity_notification() from public, anon, authenticated;
alter table public.conversations drop constraint if exists conversations_name_length_check;
alter table public.conversations add constraint conversations_name_length_check
 check (name is null or char_length(name) between 1 and 60);
