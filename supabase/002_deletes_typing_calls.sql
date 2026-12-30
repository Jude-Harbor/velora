-- Run once in the Supabase SQL Editor, after schema.sql.
-- Adds: "X deleted a message" notices, typing indicators and call signalling.

-- ---------------------------------------------------------------- deletions leave a notice
alter table public.messages add column deleted_at timestamptz;

-- Wipes the content but keeps the row, so everyone sees that something was deleted.
-- Returns the attached file's path so the app can remove the file.
create function public.delete_message(msg uuid) returns text
language plpgsql security definer set search_path = public as $$
declare found messages;
begin
  select * into found from messages where id = msg;
  if found.id is null or found.sender_id <> auth.uid() or not public.is_member(found.conversation_id) then
    raise exception 'Not allowed';
  end if;
  update messages set body = '', media_path = null, waveform = null, duration_sec = null, forwarded = false,
    reply_to = null, edited_at = null, deleted_at = now() where id = msg;
  delete from message_reactions where message_id = msg;
  return found.media_path;
end $$;

revoke delete on public.messages from authenticated;
drop policy messages_update on public.messages;
create policy messages_update on public.messages for update to authenticated
  using (sender_id = auth.uid() and deleted_at is null and public.is_member(conversation_id))
  with check (sender_id = auth.uid());

-- ---------------------------------------------------------------- short-lived signals (typing, calls)
-- sender_id is filled in by the database, so nobody can pretend to be someone else.
create table public.signals (
  id bigint generated always as identity primary key,
  sender_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('typing', 'typing-stop', 'offer', 'answer', 'ice', 'hangup', 'busy', 'answered-elsewhere')),
  payload jsonb not null default '{}' check (pg_column_size(payload) < 20000),
  created_at timestamptz not null default now()
);
create index signals_recipient on public.signals (recipient_id, created_at);
alter table public.signals enable row level security;
revoke all on public.signals from anon, authenticated;
grant select, delete on public.signals to authenticated;
grant insert (recipient_id, kind, payload) on public.signals to authenticated;
create policy signals_read on public.signals for select to authenticated using (recipient_id = auth.uid());
create policy signals_clear on public.signals for delete to authenticated using (recipient_id = auth.uid());
create policy signals_send on public.signals for insert to authenticated with check (
  sender_id = auth.uid() and public.can_see_profile(recipient_id) and not public.has_blocked(recipient_id, auth.uid()));

-- Old signals are useless; clear them as new ones arrive.
create function public.prune_signals() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from signals where recipient_id = new.recipient_id and created_at < now() - interval '2 minutes';
  return new;
end $$;
create trigger on_signal_insert after insert on public.signals for each row execute function public.prune_signals();

revoke execute on function public.delete_message(uuid), public.prune_signals() from public, anon;
grant execute on function public.delete_message(uuid) to authenticated;

alter publication supabase_realtime add table public.signals;
