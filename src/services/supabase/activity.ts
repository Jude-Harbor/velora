/** Things other people just did, for notifications. Only arrives while the app or site is running. */
import { db } from '@/lib/supabase';
import type { MessageKind } from '@/types';
import { userId } from './core';
import { onSignal } from './signals';

export type Activity =
  | { type: 'message'; fromId: string; conversationId: string; kind: MessageKind; text: string }
  | { type: 'reaction'; fromId: string; conversationId: string; emoji: string }
  | { type: 'typing'; fromId: string; conversationId: string };

const listeners = new Set<(a: Activity) => void>();
export function onActivity(listener: (a: Activity) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const emit = (a: Activity) => listeners.forEach((l) => l(a));

export async function messageInserted(row: { sender_id: string; conversation_id: string; kind: MessageKind; body: string }) {
  if (row.sender_id === (await userId())) return;
  emit({ type: 'message', fromId: row.sender_id, conversationId: row.conversation_id, kind: row.kind, text: row.body });
}

/** Only reactions to my own messages are worth telling me about. */
export async function reactionChanged(row: { user_id?: string; message_id?: string; emoji?: string }) {
  const me = await userId();
  if (!me || !row.user_id || row.user_id === me || !row.message_id || !row.emoji) return;
  const { data } = await db().from('messages').select('conversation_id, sender_id').eq('id', row.message_id).maybeSingle();
  if (data?.sender_id === me) emit({ type: 'reaction', fromId: row.user_id, conversationId: data.conversation_id, emoji: row.emoji });
}

onSignal((s) => {
  if (s.kind === 'typing') emit({ type: 'typing', fromId: s.sender_id, conversationId: String(s.payload.conversationId) });
});
