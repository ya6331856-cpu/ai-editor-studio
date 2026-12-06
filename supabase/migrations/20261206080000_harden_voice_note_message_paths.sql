-- Ensure a voice message can only reference a recording uploaded
-- into its own conversation folder by its sender.
alter table public.messages drop constraint if exists messages_content_valid;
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
      and media_path like conversation_id::text || '/' || sender_id::text || '/%'
      and media_mime_type in ('audio/webm','audio/mp4','audio/ogg','audio/mpeg')
      and duration_ms between 1 and 120000
    )
  );
