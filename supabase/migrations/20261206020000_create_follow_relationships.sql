create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint follows_no_self_follow check (follower_id <> following_id)
);
create index follows_following_id_idx on public.follows(following_id);
create index follows_follower_id_idx on public.follows(follower_id);
alter table public.follows enable row level security;
grant select on public.follows to anon, authenticated;
grant insert, delete on public.follows to authenticated;
create policy "Follow relationships are publicly viewable"
  on public.follows for select to anon, authenticated using (true);
create policy "Users can follow as themselves"
  on public.follows for insert to authenticated
  with check ((select auth.uid()) = follower_id and follower_id <> following_id);
create policy "Users can unfollow as themselves"
  on public.follows for delete to authenticated
  using ((select auth.uid()) = follower_id);
