-- Private voice notes for direct-message conversations.
-- Files are stored as <conversation-id>/<sender-user-id>/<random-file> in a private bucket.
alter table public.messages
  add column if not exists message_type text not null default 'text',
  add column if not exists media_path text,
  add column if not exists media_mime_type text,
  add column if not exists duration_ms integer;

alter table public.messages drop constraint if exists messages_body_length;
alter table public.messages
  add constraint messages_content_valid check (
    (
      message_type = 'text'
      and char_length(btrim(body)) between 1 and 4000
      and media_path is null
      and media_mime_type is null
      and duration_ms is null
    )
    or
    (
      message_type = 'voice'
      and body = ''
      and media_path is not null
      and media_path !~ '^/'
      and media_mime_type in ('audio/webm','audio/mp4','audio/ogg','audio/mpeg')
      and duration_ms between 1 and 120000
    )
  );

create index if not exists messages_voice_path_idx
  on public.messages (media_path) where message_type = 'voice';

create policy "conversation members can upload voice notes"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'voice-notes'
  and case
    when (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
      and (storage.foldername(name))[2] = (select auth.uid())::text
    then private.is_conversation_member(((storage.foldername(name))[1])::uuid)
    else false
  end
);

create policy "conversation members can read voice notes"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'voice-notes'
  and case
    when (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    then private.is_conversation_member(((storage.foldername(name))[1])::uuid)
    else false
  end
);

create policy "senders can delete their voice notes"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'voice-notes'
  and case
    when (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
      and (storage.foldername(name))[2] = (select auth.uid())::text
    then private.is_conversation_member(((storage.foldername(name))[1])::uuid)
    else false
  end
);
