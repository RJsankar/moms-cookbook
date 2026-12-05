-- Run once in Supabase: SQL Editor > New query > paste > Run.
create table if not exists recipes (
  id text primary key,
  cook text not null,
  created_at timestamptz not null default now(),
  title text default '',
  ingredients text default '',
  steps text default '',
  transcript text default '',
  audio text,
  photo text,
  ready boolean default false
);
alter table recipes enable row level security;
-- Family app with no logins: anyone with the app can read and add. Keep the app's address private.
create policy "family read"   on recipes for select using (true);
create policy "family add"    on recipes for insert with check (true);
create policy "family edit"   on recipes for update using (true);
create policy "family delete" on recipes for delete using (true);

-- Public bucket so QR codes can play the audio without logging in.
insert into storage.buckets (id, name, public) values ('cookbook', 'cookbook', true)
  on conflict (id) do nothing;
create policy "family upload" on storage.objects for insert with check (bucket_id = 'cookbook');
create policy "family replace" on storage.objects for update using (bucket_id = 'cookbook');

-- Newer Supabase projects need these too (added after the first run on 2026-12-05).
grant select, insert, update, delete on public.recipes to anon;
create policy "family view files" on storage.objects for select using (bucket_id = 'cookbook');
