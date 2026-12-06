create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'direct' check (kind = 'direct'),
  direct_key text not null unique,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.conversation_participants (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_read_at timestamptz,
  primary key (conversation_id, user_id)
);
create index conversation_participants_user_idx on public.conversation_participants(user_id, joined_at desc);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  constraint messages_body_length check (char_length(btrim(body)) between 1 and 4000)
);
create index messages_conversation_created_idx on public.messages(conversation_id, created_at desc);
create index messages_sender_idx on public.messages(sender_id);
create index conversations_created_by_idx on public.conversations(created_by);

alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
grant select, insert on public.conversations to authenticated;
grant select, insert on public.conversation_participants to authenticated;
grant select, insert on public.messages to authenticated;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
create or replace function private.is_conversation_member(target_conversation uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.conversation_participants cp
    where cp.conversation_id = target_conversation and cp.user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_conversation_member(uuid) from public, anon;
grant execute on function private.is_conversation_member(uuid) to authenticated;

create policy "Members can view their conversations" on public.conversations
for select to authenticated using (private.is_conversation_member(id));
create policy "Users can create conversations" on public.conversations
for insert to authenticated with check (created_by = (select auth.uid()));

create policy "Members can view conversation participants" on public.conversation_participants
for select to authenticated using (private.is_conversation_member(conversation_id));
create policy "Conversation creator can add participants" on public.conversation_participants
for insert to authenticated with check (
  user_id = (select auth.uid()) or exists (
    select 1 from public.conversations c where c.id = conversation_id and c.created_by = (select auth.uid())
  )
);
create policy "Users can update their own read state" on public.conversation_participants
for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant update (last_read_at) on public.conversation_participants to authenticated;

create policy "Members can read messages" on public.messages
for select to authenticated using (private.is_conversation_member(conversation_id));
create policy "Members can send messages as themselves" on public.messages
for insert to authenticated with check (
  sender_id = (select auth.uid()) and private.is_conversation_member(conversation_id)
);
create policy "Senders can edit their own messages" on public.messages
for update to authenticated
using (sender_id = (select auth.uid()) and private.is_conversation_member(conversation_id))
with check (sender_id = (select auth.uid()) and private.is_conversation_member(conversation_id));
grant update (body, edited_at) on public.messages to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversation_participants') then
    alter publication supabase_realtime add table public.conversation_participants;
  end if;
end $$;
