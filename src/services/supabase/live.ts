import { AppState } from 'react-native';
import { db } from '@/lib/supabase';
import { connectSignals } from './signals';
import { messageInserted, reactionChanged } from './activity';
import { Area, forgetCache, forgetSignedUrls, invalidate, userId } from './core';

const TABLES: Record<string, Area[]> = {
  messages: ['chat'],
  message_reactions: ['chat'],
  message_plays: ['chat'],
  conversations: ['chat'],
  conversation_members: ['chat', 'profile'],
  conversation_prefs: ['chat'],
  contacts: ['profile'],
  profiles: ['profile'],
  stickers: ['chat'],
  statuses: ['status'],
  status_views: ['status'],
};

let started = false;
let channel: ReturnType<ReturnType<typeof db>['channel']> | undefined;
let beat: ReturnType<typeof setInterval> | undefined;
let pending = new Set<Area>();
let timer: ReturnType<typeof setTimeout> | undefined;
/** Set by the settings service: false hides "online" and "last seen". */
export const presence = { visible: true };

function queue(areas: Area[]) {
  areas.forEach((a) => pending.add(a));
  timer ??= setTimeout(() => {
    timer = undefined;
    const due = [...pending];
    pending = new Set();
    invalidate(...due);
  }, 120);
}

async function heartbeat() {
  const id = await userId();
  if (!id || AppState.currentState !== 'active') return;
  await db().from('profiles').update({ last_seen: presence.visible ? new Date().toISOString() : null }).eq('id', id);
}

async function connect() {
  if (channel) await db().removeChannel(channel);
  channel = undefined;
  if (beat) clearInterval(beat);
  await connectSignals();
  if (!(await userId())) return;
  let ch = db().channel('velora');
  for (const [table, areas] of Object.entries(TABLES)) {
    ch = ch.on('postgres_changes', { event: '*', schema: 'public', table }, () => queue(areas));
  }
  ch = ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (e) => void messageInserted(e.new as never));
  for (const event of ['INSERT', 'UPDATE'] as const) {
    ch = ch.on('postgres_changes', { event, schema: 'public', table: 'message_reactions' }, (e) => void reactionChanged(e.new as never));
  }
  channel = ch.subscribe();
  heartbeat();
  // Also refreshes others' "online" state, which only changes with time.
  beat = setInterval(() => {
    heartbeat();
    queue(['profile']);
  }, 45_000);
}

/** Starts realtime updates once and follows sign-in / sign-out. */
export function startLive() {
  if (started) return;
  started = true;
  let current: string | null | undefined;
  db().auth.onAuthStateChange((_event, session) => {
    const next = session?.user.id ?? null;
    if (next === current) return;
    current = next;
    // Deferred: calling Supabase inside this callback can deadlock the auth lock.
    setTimeout(() => {
      forgetSignedUrls();
      if (!next) forgetCache();
      connect();
      invalidate('chat', 'profile', 'status', 'settings');
    }, 0);
  });
  AppState.addEventListener('change', (s) => {
    // Catch up on anything missed while in the background.
    if (s === 'active') {
      heartbeat();
      queue(['chat', 'profile', 'status']);
    }
  });
}
