alter table public.posts
  add column if not exists media_path text,
  add column if not exists media_mime_type text;

alter table public.posts
  drop constraint if exists posts_media_pair_check;

alter table public.posts
  add constraint posts_media_pair_check
  check (
    (media_path is null and media_mime_type is null)
    or
    (
      media_path is not null
      and media_mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/gif')
    )
  );

alter table public.posts
  drop constraint if exists posts_media_owner_path_check;

alter table public.posts
  add constraint posts_media_owner_path_check
  check (
    media_path is null
    or (
      media_path !~ '^/'
      and split_part(media_path, '/', 1) = user_id::text
      and char_length(media_path) <= 500
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'post-media',
  'post-media',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can upload their own post media" on storage.objects;
create policy "Users can upload their own post media"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'post-media'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

drop policy if exists "Users can delete their own post media" on storage.objects;
create policy "Users can delete their own post media"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'post-media'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);
