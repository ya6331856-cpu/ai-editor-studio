alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (type in ('follow','message','like','comment'));
create or replace function public.create_post_activity_notification()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  target_post_id uuid;
  target_owner_id uuid;
  actor uuid;
  activity_type text;
begin
  target_post_id := new.post_id;
  actor := new.user_id;
  if tg_table_name = 'post_likes' then activity_type := 'like';
  else activity_type := 'comment';
  end if;
  select user_id into target_owner_id from public.posts where id = target_post_id;
  if target_owner_id is not null and target_owner_id <> actor then
    insert into public.notifications (recipient_id, actor_id, type, entity_id)
    values (target_owner_id, actor, activity_type, target_post_id);
  end if;
  return new;
end;
$$;
drop trigger if exists post_likes_create_notification on public.post_likes;
create trigger post_likes_create_notification after insert on public.post_likes
for each row execute function public.create_post_activity_notification();
drop trigger if exists post_comments_create_notification on public.post_comments;
create trigger post_comments_create_notification after insert on public.post_comments
for each row execute function public.create_post_activity_notification();
