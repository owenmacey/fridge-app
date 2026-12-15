-- Fridge app database schema.
-- Run this whole file once in the Supabase SQL Editor (Dashboard -> SQL Editor).

create table public.items (
  id               uuid primary key default gen_random_uuid(),
  -- Filled in automatically with the logged-in user's id on insert.
  user_id          uuid not null default auth.uid()
                     references auth.users (id) on delete cascade,
  name             text not null check (length(trim(name)) > 0),
  category         text,
  quantity         numeric not null default 1 check (quantity > 0),
  unit             text,
  added_at         timestamptz not null default now(),
  expires_at       date,
  expiry_estimated boolean not null default false,
  source           text not null default 'manual'
                     check (source in ('manual', 'receipt', 'photo')),
  status           text not null default 'active'
                     check (status in ('active', 'used', 'discarded')),
  -- When the item was marked used or tossed; feeds the waste record.
  finished_at      timestamptz
);

-- The homepage asks for "my active items, soonest expiry first".
create index items_user_status_expires_idx
  on public.items (user_id, status, expires_at);

-- The waste record asks for "my used/tossed items since <date>".
create index items_user_finished_idx
  on public.items (user_id, finished_at)
  where status in ('used', 'discarded');

-- Row Level Security: without policies, nobody can read or write anything.
-- Each policy lets a user touch only rows where user_id is their own id.
alter table public.items enable row level security;

create policy "Users can read their own items"
  on public.items for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own items"
  on public.items for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own items"
  on public.items for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own items"
  on public.items for delete
  to authenticated
  using ((select auth.uid()) = user_id);
