-- Run once in the Supabase SQL Editor, after schema.sql and 002_deletes_typing_calls.sql.
-- Adds: custom contact names, files, stickers, screenshot notices and camera filters.

-- ---------------------------------------------------------------- my own names for contacts
alter table public.contacts add column nickname text check (char_length(nickname) <= 60);
grant update (nickname) on public.contacts to authenticated;

-- ---------------------------------------------------------------- new message kinds
alter table public.messages drop constraint messages_kind_check;
alter table public.messages add constraint messages_kind_check
  check (kind in ('text', 'image', 'voice', 'file', 'sticker', 'screenshot'));
alter table public.messages add column file_name text check (char_length(file_name) <= 200);
alter table public.messages add column file_size bigint;
grant insert (file_name, file_size) on public.messages to authenticated;

-- A deleted file must not leave its name behind.
create function public.clear_file_details() returns trigger language plpgsql as $$
begin
  if new.deleted_at is not null then new.file_name := null; new.file_size := null; end if;
  return new;
end $$;
create trigger on_message_deleted before update on public.messages for each row execute function public.clear_file_details();

-- ---------------------------------------------------------------- my sticker tray
create table public.stickers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  url text not null check (char_length(url) <= 500),
  created_at timestamptz not null default now(),
  unique (owner_id, url)
);
alter table public.stickers enable row level security;
revoke all on public.stickers from anon, authenticated;
grant select, insert, delete on public.stickers to authenticated;
create policy stickers_own on public.stickers for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- ---------------------------------------------------------------- camera filters (shared with everyone signed in)
create table public.filters (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 40),
  image_url text not null check (char_length(image_url) <= 500),
  -- Placement measured in face widths, from the middle of the face.
  offset_x real not null default 0 check (offset_x between -3 and 3),
  offset_y real not null default 0 check (offset_y between -3 and 3),
  width real not null default 1 check (width between 0.1 and 4),
  created_at timestamptz not null default now()
);
alter table public.filters enable row level security;
revoke all on public.filters from anon, authenticated;
grant select, insert, delete on public.filters to authenticated;
create policy filters_read on public.filters for select to authenticated using (true);
create policy filters_add on public.filters for insert to authenticated with check (author_id = auth.uid());
create policy filters_remove on public.filters for delete to authenticated using (author_id = auth.uid());

-- ---------------------------------------------------------------- storage for stickers and filters
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('stickers', 'stickers', true, 1048576, array['image/png', 'image/webp', 'image/jpeg']),
  ('filters', 'filters', true, 2097152, array['image/png', 'image/webp'])
on conflict (id) do nothing;

-- stickers/<user>/<file> ; filters/<user>/<file>
create policy own_art_write on storage.objects for insert to authenticated
  with check (bucket_id in ('stickers', 'filters') and (storage.foldername(name))[1] = auth.uid()::text);
create policy own_art_read on storage.objects for select to authenticated
  using (bucket_id in ('stickers', 'filters') and (storage.foldername(name))[1] = auth.uid()::text);
create policy own_art_delete on storage.objects for delete to authenticated
  using (bucket_id in ('stickers', 'filters') and (storage.foldername(name))[1] = auth.uid()::text);

alter publication supabase_realtime add table public.stickers, public.filters;
