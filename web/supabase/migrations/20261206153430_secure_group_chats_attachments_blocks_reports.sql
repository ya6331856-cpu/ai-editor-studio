-- Expand private messaging safely for group conversations, attachments, blocks and reports.
alter table public.conversations drop constraint if exists conversations_kind_check;
alter table public.conversations add constraint conversations_kind_check check (kind in ('direct','group'));
alter table public.conversations add column if not exists name text;
alter table public.conversations add column if not exists avatar_path text;
alter table public.conversation_participants add column if not exists role text not null default 'member';
alter table public.conversation_participants drop constraint if exists conversation_participants_role_check;
alter table public.conversation_participants add constraint conversation_participants_role_check check (role in ('admin','member'));
create index if not exists conversation_participants_user_idx on public.conversation_participants(user_id, conversation_id);
create index if not exists messages_conversation_created_idx on public.messages(conversation_id, created_at desc);

create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint user_blocks_no_self check (blocker_id <> blocked_id)
);
alter table public.user_blocks enable row level security;
revoke all on public.user_blocks from anon, authenticated;
grant select, insert, delete on public.user_blocks to authenticated;
drop policy if exists "users read their own blocks" on public.user_blocks;
create policy "users read their own blocks" on public.user_blocks
 for select to authenticated using (blocker_id = (select auth.uid()));
drop policy if exists "users create their own blocks" on public.user_blocks;
create policy "users create their own blocks" on public.user_blocks
 for insert to authenticated with check (blocker_id = (select auth.uid()));
drop policy if exists "users remove their own blocks" on public.user_blocks;
create policy "users remove their own blocks" on public.user_blocks
 for delete to authenticated using (blocker_id = (select auth.uid()));

create table if not exists public.user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_user_id uuid references auth.users(id) on delete set null,
  conversation_id uuid references public.conversations(id) on delete set null,
  message_id uuid references public.messages(id) on delete set null,
  reason text not null check (reason in ('spam','harassment','hate','violence','sexual_content','scam','impersonation','other')),
  details text not null default '' check (char_length(details) <= 2000),
  created_at timestamptz not null default now(),
  constraint user_reports_has_target check (target_user_id is not null or message_id is not null or conversation_id is not null)
);
alter table public.user_reports enable row level security;
revoke all on public.user_reports from anon, authenticated;
grant select, insert on public.user_reports to authenticated;
drop policy if exists "users create reports" on public.user_reports;
create policy "users create reports" on public.user_reports
 for insert to authenticated with check (
  reporter_id = (select auth.uid())
  and (target_user_id is null or target_user_id <> (select auth.uid()))
  and (conversation_id is null or private.is_conversation_member(conversation_id))
 );
drop policy if exists "users read their own reports" on public.user_reports;
create policy "users read their own reports" on public.user_reports
 for select to authenticated using (reporter_id = (select auth.uid()));

create or replace function private.is_blocked_between(user_a uuid, user_b uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
 select exists (
  select 1 from public.user_blocks b
  where (b.blocker_id = user_a and b.blocked_id = user_b)
     or (b.blocker_id = user_b and b.blocked_id = user_a)
 );
$$;
revoke all on function private.is_blocked_between(uuid,uuid) from public, anon;
grant execute on function private.is_blocked_between(uuid,uuid) to authenticated;

create or replace function private.is_conversation_admin(target_conversation uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
 select exists (
  select 1 from public.conversation_participants cp
  where cp.conversation_id = target_conversation
    and cp.user_id = (select auth.uid())
    and cp.role = 'admin'
 );
$$;
revoke all on function private.is_conversation_admin(uuid) from public, anon;
grant execute on function private.is_conversation_admin(uuid) to authenticated;

create or replace function private.can_send_message(target_conversation uuid, sender uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
 select sender = (select auth.uid())
 and exists (
  select 1 from public.conversation_participants cp
  where cp.conversation_id = target_conversation and cp.user_id = sender
 )
 and not exists (
  select 1
  from public.conversations c
  join public.conversation_participants cp on cp.conversation_id = c.id
  where c.id = target_conversation and c.kind = 'direct'
    and cp.user_id <> sender
    and private.is_blocked_between(sender, cp.user_id)
 );
$$;
revoke all on function private.can_send_message(uuid,uuid) from public, anon;
grant execute on function private.can_send_message(uuid,uuid) to authenticated;

create or replace function private.can_read_message(target_conversation uuid, sender uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
 select exists (
  select 1 from public.conversation_participants cp
  where cp.conversation_id = target_conversation and cp.user_id = (select auth.uid())
 )
 and not private.is_blocked_between((select auth.uid()), sender);
$$;
revoke all on function private.can_read_message(uuid,uuid) from public, anon;
grant execute on function private.can_read_message(uuid,uuid) to authenticated;

drop policy if exists "Members can read messages" on public.messages;
create policy "Members can read messages" on public.messages
 for select to authenticated using (private.can_read_message(conversation_id, sender_id));
drop policy if exists "Members can send messages as themselves" on public.messages;
create policy "Members can send messages as themselves" on public.messages
 for insert to authenticated with check (private.can_send_message(conversation_id, sender_id));

drop policy if exists "Conversation creator can add participants" on public.conversation_participants;
create policy "Conversation admins can add participants" on public.conversation_participants
 for insert to authenticated with check (
  exists (
   select 1 from public.conversations c
   where c.id = conversation_id and c.created_by = (select auth.uid())
  )
  or private.is_conversation_admin(conversation_id)
 );

-- Message notifications are not sent across a blocked relationship.
create or replace function public.create_message_notification()
returns trigger language plpgsql security definer set search_path = public, private, pg_temp as $$
begin
  insert into public.notifications (recipient_id, actor_id, type, entity_id)
  select cp.user_id, new.sender_id, 'message', new.conversation_id
  from public.conversation_participants cp
  where cp.conversation_id = new.conversation_id
    and cp.user_id <> new.sender_id
    and not private.is_blocked_between(cp.user_id, new.sender_id);
  return new;
end;
$$;

-- Private attachments: object paths are conversation_id/sender_id/random-filename.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-attachments', 'chat-attachments', false, 15728640,
 array['image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain'])
on conflict (id) do update set public = false, file_size_limit = 15728640,
 allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "conversation members can read chat attachments" on storage.objects;
create policy "conversation members can read chat attachments" on storage.objects
 for select to authenticated using (
  bucket_id = 'chat-attachments'
  and case
   when (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
    and (storage.foldername(name))[2] ~* '^[0-9a-f-]{36}$'
   then private.is_conversation_member(((storage.foldername(name))[1])::uuid)
    and not private.is_blocked_between((select auth.uid()), ((storage.foldername(name))[2])::uuid)
   else false
  end
);
drop policy if exists "conversation members can upload chat attachments" on storage.objects;
create policy "conversation members can upload chat attachments" on storage.objects
 for insert to authenticated with check (
  bucket_id = 'chat-attachments'
  and case
   when (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
    and (storage.foldername(name))[2] = (select auth.uid())::text
   then private.is_conversation_member(((storage.foldername(name))[1])::uuid)
   else false
  end
);
drop policy if exists "senders can delete their chat attachments" on storage.objects;
create policy "senders can delete their chat attachments" on storage.objects
 for delete to authenticated using (
  bucket_id = 'chat-attachments'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and case when (storage.foldername(name))[1] ~* '^[0-9a-f-]{36}$'
   then private.is_conversation_member(((storage.foldername(name))[1])::uuid)
   else false end
);

alter table public.messages drop constraint if exists messages_content_valid;
alter table public.messages add constraint messages_content_valid check (
 (message_type = 'text' and char_length(btrim(body)) between 1 and 4000 and media_path is null and media_mime_type is null and duration_ms is null)
 or
 (message_type = 'voice' and body = '' and media_path is not null
  and media_path !~ '^/' and media_path like (conversation_id::text || '/' || sender_id::text || '/%')
  and media_mime_type in ('audio/webm','audio/mp4','audio/ogg','audio/mpeg')
  and duration_ms between 1 and 120000)
 or
 (message_type in ('image','file') and body = '' and media_path is not null
  and media_path !~ '^/' and media_path like (conversation_id::text || '/' || sender_id::text || '/%')
  and media_mime_type in ('image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain')
  and duration_ms is null)
);
