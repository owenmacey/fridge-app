-- Adds the date an item left the fridge, for the waste record.
-- Run once in the Supabase SQL Editor on a database created from an older
-- schema.sql. (A fresh setup from schema.sql already has this column.)

alter table public.items add column if not exists finished_at timestamptz;

-- Items already marked used or tossed before this column existed have no
-- finish date; leave them out of the record rather than guess one.
