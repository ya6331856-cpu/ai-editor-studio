create table public.posts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 content text not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint posts_content_length check(char_length(btrim(content)) between 1 and 2000)
);
create index posts_created_at_idx on public.posts(created_at desc);
create index posts_user_created_at_idx on public.posts(user_id,created_at desc);
alter table public.posts enable row level security;
grant select on public.posts to anon, authenticated;
grant insert,update,delete on public.posts to authenticated;
create policy "Public posts are viewable by everyone" on public.posts for select to anon,authenticated using(true);
create policy "Users can create their own posts" on public.posts for insert to authenticated with check((select auth.uid())=user_id);
create policy "Users can update their own posts" on public.posts for update to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "Users can delete their own posts" on public.posts for delete to authenticated using((select auth.uid())=user_id);

create table public.post_likes (
 post_id uuid not null references public.posts(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(post_id,user_id)
);
create index post_likes_user_id_idx on public.post_likes(user_id);
alter table public.post_likes enable row level security;
grant select on public.post_likes to anon,authenticated;
grant insert,delete on public.post_likes to authenticated;
create policy "Post likes are publicly viewable" on public.post_likes for select to anon,authenticated using(true);
create policy "Users can like posts as themselves" on public.post_likes for insert to authenticated with check((select auth.uid())=user_id);
create policy "Users can remove their own likes" on public.post_likes for delete to authenticated using((select auth.uid())=user_id);

create table public.post_comments (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.posts(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 content text not null,
 created_at timestamptz not null default now(),
 constraint post_comments_content_length check(char_length(btrim(content)) between 1 and 1000)
);
create index post_comments_post_created_idx on public.post_comments(post_id,created_at asc);
create index post_comments_user_id_idx on public.post_comments(user_id);
alter table public.post_comments enable row level security;
grant select on public.post_comments to anon,authenticated;
grant insert,update,delete on public.post_comments to authenticated;
create policy "Post comments are publicly viewable" on public.post_comments for select to anon,authenticated using(true);
create policy "Users can comment as themselves" on public.post_comments for insert to authenticated with check((select auth.uid())=user_id);
create policy "Users can update their own comments" on public.post_comments for update to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "Users can delete their own comments" on public.post_comments for delete to authenticated using((select auth.uid())=user_id);
