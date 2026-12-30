import { emitters, userId } from './core';
import { onSignal, sendSignal } from './signals';

const EXPIRES_MS = 4500;
const REPEAT_MS = 2500;

/** conversationId -> userId -> timer that clears the indicator. */
const active = new Map<string, Map<string, ReturnType<typeof setTimeout>>>();
const sentAt = new Map<string, number>();

export function typingIn(conversationId: string): string[] {
  return [...(active.get(conversationId)?.keys() ?? [])];
}

export function clearTyping(conversationId: string, user: string) {
  const users = active.get(conversationId);
  if (!users?.has(user)) return;
  clearTimeout(users.get(user));
  users.delete(user);
  emitters.chat.emit();
}

onSignal((s) => {
  if (s.kind !== 'typing' && s.kind !== 'typing-stop') return;
  const conversationId = String(s.payload.conversationId);
  if (s.kind === 'typing-stop') return clearTyping(conversationId, s.sender_id);
  const users = active.get(conversationId) ?? new Map();
  active.set(conversationId, users);
  const known = users.has(s.sender_id);
  clearTimeout(users.get(s.sender_id));
  users.set(s.sender_id, setTimeout(() => clearTyping(conversationId, s.sender_id), EXPIRES_MS));
  if (!known) emitters.chat.emit();
});

/** Tells the other members I'm typing (throttled) or that I stopped. */
export async function publishTyping(conversationId: string, memberIds: string[], isTyping: boolean) {
  const last = sentAt.get(conversationId) ?? 0;
  if (isTyping ? Date.now() - last < REPEAT_MS : !last) return;
  if (isTyping) sentAt.set(conversationId, Date.now());
  else sentAt.delete(conversationId);
  const me = await userId();
  // A missed typing hint doesn't matter, so failures are ignored.
  await Promise.all(memberIds.filter((m) => m !== me).map((m) => sendSignal(m, isTyping ? 'typing' : 'typing-stop', { conversationId }).catch(() => {})));
}
