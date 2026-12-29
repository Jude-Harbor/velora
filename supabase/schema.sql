-- VELORA database schema. Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Every table has row level security; the app only ever uses the publishable (anon) key.
-- Messages are NOT end-to-end encrypted: the database owner can read them.

-- ---------------------------------------------------------------- tables
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  username text unique check (username ~ '^[a-z0-9_]{3,20}$'),
  about text not null default '',
  avatar_url text,
  last_seen timestamptz
);

create table public.contacts (
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  contact_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner_id, contact_id)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('direct', 'group')),
  name text,
  description text,
  image_url text,
  direct_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  is_admin boolean not null default false,
  receipt_at timestamptz,               -- read receipt, only written when receipts are on
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

-- Personal per-conversation state, visible only to its owner.
create table public.conversation_prefs (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  pinned boolean not null default false,
  muted boolean not null default false,
  marked_unread boolean not null default false,
  last_read_at timestamptz not null default 'epoch',
  primary key (conversation_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind text not null default 'text' check (kind in ('text', 'image', 'voice')),
  body text not null default '' check (char_length(body) <= 4000),
  media_path text,
  waveform real[],
  duration_sec real,
  forwarded boolean not null default false,
  reply_to uuid,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index messages_conversation_time on public.messages (conversation_id, created_at desc);

create table public.message_reactions (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  emoji text not null check (char_length(emoji) <= 8),
  primary key (message_id, user_id)
);

create table public.message_plays (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  primary key (message_id, user_id)
);

create table public.statuses (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('text', 'photo', 'video')),
  body text,
  background text,
  media_path text,
  audience_mode text not null default 'all' check (audience_mode in ('all', 'only', 'except')),
  audience_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.status_views (
  status_id uuid not null references public.statuses(id) on delete cascade,
  viewer_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  primary key (status_id, viewer_id)
);

create table public.user_settings (
  user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  data jsonb not null default '{}'
);

-- ---------------------------------------------------------------- helpers (security definer avoids RLS recursion)
create function public.is_member(conv uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from conversation_members where conversation_id = conv and user_id = auth.uid());
$$;

create function public.is_admin(conv uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from conversation_members where conversation_id = conv and user_id = auth.uid() and is_admin);
$$;

create function public.can_see_profile(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select other = auth.uid()
    or exists (select 1 from contacts where owner_id = auth.uid() and contact_id = other)
    or exists (select 1 from conversation_members a join conversation_members b using (conversation_id)
               where a.user_id = auth.uid() and b.user_id = other);
$$;

create function public.has_blocked(blocker uuid, blocked uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select data -> 'blockedUserIds' ? blocked::text from user_settings where user_id = blocker), false);
$$;

-- False when the other person in a direct chat has blocked the sender.
create function public.can_send(conv uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_member(conv) and not exists (
    select 1 from conversations c join conversation_members m on m.conversation_id = c.id
    where c.id = conv and c.type = 'direct' and m.user_id <> auth.uid() and public.has_blocked(m.user_id, auth.uid()));
$$;

create function public.status_visible(author uuid, mode text, ids uuid[]) returns boolean
language sql stable security definer set search_path = public as $$
  select author = auth.uid() or (
    exists (select 1 from contacts where owner_id = author and contact_id = auth.uid()
            union all
            select 1 from conversation_members a join conversation_members b using (conversation_id)
            where a.user_id = author and b.user_id = auth.uid())
    and not public.has_blocked(author, auth.uid())
    and case mode when 'only' then auth.uid() = any(ids) when 'except' then not (auth.uid() = any(ids)) else true end);
$$;

-- ---------------------------------------------------------------- triggers
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create function public.touch_conversation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update conversations set updated_at = now() where id = new.conversation_id;
  return new;
end $$;
create trigger on_message_insert after insert on public.messages for each row execute function public.touch_conversation();

-- ---------------------------------------------------------------- row level security
alter table public.profiles enable row level security;
alter table public.contacts enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.conversation_prefs enable row level security;
alter table public.messages enable row level security;
alter table public.message_reactions enable row level security;
alter table public.message_plays enable row level security;
alter table public.statuses enable row level security;
alter table public.status_views enable row level security;
alter table public.user_settings enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles, public.contacts, public.conversations, public.conversation_members,
  public.conversation_prefs, public.messages, public.message_reactions, public.message_plays,
  public.statuses, public.status_views, public.user_settings to authenticated;

grant update (display_name, username, about, avatar_url, last_seen) on public.profiles to authenticated;
create policy profiles_read on public.profiles for select to authenticated using (public.can_see_profile(id));
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

grant insert, delete on public.contacts to authenticated;
create policy contacts_own on public.contacts for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

grant update (name, description, image_url) on public.conversations to authenticated;
create policy conversations_read on public.conversations for select to authenticated using (public.is_member(id));
create policy conversations_update on public.conversations for update to authenticated
  using (type = 'group' and public.is_admin(id)) with check (type = 'group' and public.is_admin(id));

-- Membership changes go through the functions below; members may only update their own read receipt.
grant update (receipt_at) on public.conversation_members to authenticated;
create policy members_read on public.conversation_members for select to authenticated using (public.is_member(conversation_id));
create policy members_receipt on public.conversation_members for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant insert, update on public.conversation_prefs to authenticated;
create policy prefs_own on public.conversation_prefs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_member(conversation_id));

grant insert (id, conversation_id, kind, body, media_path, waveform, duration_sec, forwarded, reply_to), delete on public.messages to authenticated;
grant update (body, edited_at) on public.messages to authenticated;
create policy messages_read on public.messages for select to authenticated using (public.is_member(conversation_id));
create policy messages_insert on public.messages for insert to authenticated with check (
  sender_id = auth.uid() and public.can_send(conversation_id)
  and (media_path is null or media_path like conversation_id::text || '/' || auth.uid()::text || '/%'));
create policy messages_update on public.messages for update to authenticated
  using (sender_id = auth.uid() and public.is_member(conversation_id)) with check (sender_id = auth.uid());
create policy messages_delete on public.messages for delete to authenticated
  using (sender_id = auth.uid() and public.is_member(conversation_id));

grant insert, update, delete on public.message_reactions to authenticated;
create policy reactions_read on public.message_reactions for select to authenticated
  using (exists (select 1 from public.messages m where m.id = message_id));
create policy reactions_write on public.message_reactions for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.messages m where m.id = message_id));
create policy reactions_update on public.message_reactions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and exists (select 1 from public.messages m where m.id = message_id));
create policy reactions_delete on public.message_reactions for delete to authenticated using (user_id = auth.uid());

grant insert on public.message_plays to authenticated;
create policy plays_own on public.message_plays for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and exists (select 1 from public.messages m where m.id = message_id));

grant insert, delete on public.statuses to authenticated;
create policy statuses_read on public.statuses for select to authenticated
  using (public.status_visible(author_id, audience_mode, audience_ids));
create policy statuses_insert on public.statuses for insert to authenticated with check (author_id = auth.uid());
create policy statuses_delete on public.statuses for delete to authenticated using (author_id = auth.uid());

grant insert on public.status_views to authenticated;
create policy views_read on public.status_views for select to authenticated using (
  viewer_id = auth.uid() or exists (select 1 from public.statuses s where s.id = status_id and s.author_id = auth.uid()));
create policy views_insert on public.status_views for insert to authenticated
  with check (viewer_id = auth.uid() and exists (select 1 from public.statuses s where s.id = status_id));

grant insert, update on public.user_settings to authenticated;
create policy settings_own on public.user_settings for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------- functions the app calls
create function public.username_available(candidate text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from profiles where username = lower(candidate) and id <> auth.uid());
$$;

-- Exact-username lookup: adds the person to my contacts and returns their public profile.
create function public.add_contact(candidate text) returns public.profiles
language plpgsql security definer set search_path = public as $$
declare found profiles;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into found from profiles where username = lower(candidate);
  if found.id is null then raise exception 'No one has that username.'; end if;
  if found.id = auth.uid() then raise exception 'That is your own username.'; end if;
  insert into contacts (owner_id, contact_id) values (auth.uid(), found.id) on conflict do nothing;
  return found;
end $$;

create function public.direct_conversation(other uuid) returns public.conversations
language plpgsql security definer set search_path = public as $$
declare key text; conv conversations;
begin
  if auth.uid() is null or other = auth.uid() or not public.can_see_profile(other) then raise exception 'Not allowed'; end if;
  key := least(auth.uid()::text, other::text) || ':' || greatest(auth.uid()::text, other::text);
  insert into conversations (type, direct_key) values ('direct', key) on conflict (direct_key) do nothing;
  select * into conv from conversations where direct_key = key;
  insert into conversation_members (conversation_id, user_id) values (conv.id, auth.uid()), (conv.id, other) on conflict do nothing;
  return conv;
end $$;

create function public.create_group(group_name text, member_ids uuid[], image text default null) returns public.conversations
language plpgsql security definer set search_path = public as $$
declare conv conversations; m uuid;
begin
  if auth.uid() is null or coalesce(trim(group_name), '') = '' then raise exception 'Not allowed'; end if;
  foreach m in array member_ids loop
    if not public.can_see_profile(m) then raise exception 'Not allowed'; end if;
  end loop;
  insert into conversations (type, name, image_url) values ('group', trim(group_name), image) returning * into conv;
  insert into conversation_members (conversation_id, user_id, is_admin) values (conv.id, auth.uid(), true);
  insert into conversation_members (conversation_id, user_id) select conv.id, unnest(member_ids) on conflict do nothing;
  return conv;
end $$;

create function public.add_members(conv uuid, member_ids uuid[]) returns void
language plpgsql security definer set search_path = public as $$
declare m uuid;
begin
  if not public.is_admin(conv) or (select type from conversations where id = conv) <> 'group' then raise exception 'Admins only'; end if;
  foreach m in array member_ids loop
    if not public.can_see_profile(m) then raise exception 'Not allowed'; end if;
    insert into conversation_members (conversation_id, user_id) values (conv, m) on conflict do nothing;
  end loop;
end $$;

create function public.remove_member(conv uuid, member uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin(conv) or (select type from conversations where id = conv) <> 'group' then raise exception 'Admins only'; end if;
  delete from conversation_members where conversation_id = conv and user_id = member;
end $$;

create function public.set_admin(conv uuid, member uuid, make boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin(conv) then raise exception 'Admins only'; end if;
  update conversation_members set is_admin = make where conversation_id = conv and user_id = member;
end $$;

create function public.leave_group(conv uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member(conv) or (select type from conversations where id = conv) <> 'group' then raise exception 'Not allowed'; end if;
  delete from conversation_members where conversation_id = conv and user_id = auth.uid();
  if not exists (select 1 from conversation_members where conversation_id = conv) then
    delete from conversations where id = conv;
  elsif not exists (select 1 from conversation_members where conversation_id = conv and is_admin) then
    update conversation_members set is_admin = true where conversation_id = conv
      and user_id = (select user_id from conversation_members where conversation_id = conv order by joined_at limit 1);
  end if;
end $$;

-- One round trip for the conversation list. Runs as the caller, so RLS applies.
create function public.inbox() returns jsonb
language sql stable security invoker set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'conversation', to_jsonb(c),
    'members', (select jsonb_agg(jsonb_build_object('user_id', m.user_id, 'is_admin', m.is_admin, 'receipt_at', m.receipt_at))
                from conversation_members m where m.conversation_id = c.id),
    'prefs', to_jsonb(p),
    'last', (select to_jsonb(x) from messages x where x.conversation_id = c.id order by x.created_at desc limit 1),
    'unread', (select count(*) from messages x where x.conversation_id = c.id and x.sender_id <> auth.uid()
               and x.created_at > coalesce(p.last_read_at, 'epoch'))
  )), '[]'::jsonb)
  from conversations c
  left join conversation_prefs p on p.conversation_id = c.id and p.user_id = auth.uid();
$$;

create function public.delete_own_account() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public) values
  ('avatars', 'avatars', true), ('chat-media', 'chat-media', false), ('status-media', 'status-media', false)
on conflict (id) do nothing;

-- avatars/<user>/<file> ; chat-media/<conversation>/<user>/<file> ; status-media/<user>/<file>
create policy avatars_write on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_manage on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy chat_media_read on storage.objects for select to authenticated
  using (bucket_id = 'chat-media' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy chat_media_write on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-media' and public.is_member(((storage.foldername(name))[1])::uuid)
              and (storage.foldername(name))[2] = auth.uid()::text);
create policy chat_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'chat-media' and (storage.foldername(name))[2] = auth.uid()::text);

create policy status_media_read on storage.objects for select to authenticated
  using (bucket_id = 'status-media' and ((storage.foldername(name))[1] = auth.uid()::text
         or exists (select 1 from public.statuses s where s.media_path = storage.objects.name)));
create policy status_media_write on storage.objects for insert to authenticated
  with check (bucket_id = 'status-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy status_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'status-media' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------- realtime
alter publication supabase_realtime add table
  public.profiles, public.contacts, public.conversations, public.conversation_members, public.conversation_prefs,
  public.messages, public.message_reactions, public.message_plays, public.statuses, public.status_views;
