-- Run once in the Supabase SQL Editor, after 001.

-- 1. Names are now saved with a capital first letter ("milk" -> "Milk").
--    Fix the ones saved before that change. Only the first letter changes.
update public.items
set name = upper(left(name, 1)) || substr(name, 2)
where left(name, 1) <> upper(left(name, 1));

-- 2. The waste record asks for "my used/tossed items since <date>".
--    This index answers that without scanning every item a user ever had,
--    so the homepage stays fast as the history grows.
create index if not exists items_user_finished_idx
  on public.items (user_id, finished_at)
  where status in ('used', 'discarded');
