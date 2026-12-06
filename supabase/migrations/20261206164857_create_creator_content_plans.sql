create table if not exists public.creator_content_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  notes text check (notes is null or char_length(notes) <= 1000),
  planned_for timestamptz not null,
  status text not null default 'planned' check (status in ('planned','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists creator_content_plans_user_date_idx
  on public.creator_content_plans (user_id, planned_for);
alter table public.creator_content_plans enable row level security;
grant select, insert, update, delete on public.creator_content_plans to authenticated;
create policy "Users can view their own content plans"
  on public.creator_content_plans for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can create their own content plans"
  on public.creator_content_plans for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can update their own content plans"
  on public.creator_content_plans for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can delete their own content plans"
  on public.creator_content_plans for delete to authenticated
  using ((select auth.uid()) = user_id);