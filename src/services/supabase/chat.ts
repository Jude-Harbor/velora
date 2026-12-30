import { db } from '@/lib/supabase';
import type { Conversation, ConversationSummary, ID, Message, MessageKind, Reaction } from '@/types';
import type { ChatService } from '../interfaces';
import { cached, emitters, invalidate, ms, requireUser, signedUrls, unwrap, upload, userId, uuid, versions } from './core';
import { startLive } from './live';
import { forgetImage, shrinkImage } from '@/lib/media';
import { publishTyping, typingIn } from './typing';

interface MessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  kind: MessageKind;
  body: string;
  media_path: string | null;
  file_name?: string | null;
  file_size?: number | null;
  waveform: number[] | null;
  duration_sec: number | null;
  forwarded: boolean;
  reply_to: string | null;
  created_at: string;
  edited_at: string | null;
  deleted_at?: string | null;
  message_reactions?: { user_id: string; emoji: string }[];
  message_plays?: { user_id: string }[];
}
interface ConversationRow {
  id: string;
  type: 'direct' | 'group';
  name: string | null;
  description: string | null;
  image_url: string | null;
  created_at: string;
}
interface InboxRow {
  conversation: ConversationRow;
  members: { user_id: string; is_admin: boolean; receipt_at: string | null }[] | null;
  prefs: { pinned: boolean; muted: boolean; marked_unread: boolean; last_read_at: string } | null;
  last: MessageRow | null;
  unread: number;
}

/** Set by the settings service: false stops publishing read receipts. */
export const receipts = { enabled: true };

/** Messages still uploading or that failed; they exist only on this device. */
const outbox = new Map<string, Message>();
const local = new Map<string, Partial<Message>>(); // keeps the local file URI after upload

const inboxStore = cached('chat', 'inbox', async (): Promise<InboxRow[]> => ((await userId()) ? ((unwrap(await db().rpc('inbox')) ?? []) as InboxRow[]) : []));
const inbox = () => inboxStore.get();

function toMessage(r: MessageRow, me: string, readUpTo: number, url?: string): Message {
  const reactions: Reaction[] = [];
  for (const x of r.message_reactions ?? []) {
    const found = reactions.find((g) => g.emoji === x.emoji);
    if (found) found.userIds.push(x.user_id);
    else reactions.push({ emoji: x.emoji, userIds: [x.user_id] });
  }
  const createdAt = ms(r.created_at);
  return {
    id: r.id,
    conversationId: r.conversation_id,
    senderId: r.sender_id,
    kind: r.kind,
    text: r.body,
    imageUri: r.kind === 'image' ? url : undefined,
    audioUri: r.kind === 'voice' ? url : undefined,
    fileUri: r.kind === 'file' ? url : undefined,
    fileName: r.file_name ?? undefined,
    fileSize: r.file_size ?? undefined,
    waveform: r.waveform ?? undefined,
    durationSec: r.duration_sec ?? undefined,
    forwarded: r.forwarded || undefined,
    replyToId: r.reply_to ?? undefined,
    createdAt,
    editedAt: ms(r.edited_at) || undefined,
    deleted: !!r.deleted_at || undefined,
    played: r.message_plays?.some((p) => p.user_id === me) || undefined,
    // "read" only once every other member's receipt has passed this message.
    status: r.sender_id !== me ? 'delivered' : readUpTo >= createdAt ? 'read' : 'sent',
    reactions,
    ...(r.deleted_at ? undefined : local.get(r.id)),
  };
}

function readUpTo(row: InboxRow | undefined, me: string) {
  const others = (row?.members ?? []).filter((m) => m.user_id !== me);
  return others.length ? Math.min(...others.map((m) => ms(m.receipt_at))) : 0;
}

async function loadThread(conversationId: ID): Promise<Message[]> {
  const me = await userId();
  if (!me) return [];
  const res = await db()
    .from('messages')
    .select('*, message_reactions(user_id, emoji), message_plays(user_id)')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(500);
  const rows = ((unwrap(res) ?? []) as MessageRow[]).reverse();
  const urls = await signedUrls('chat-media', rows.flatMap((r) => (r.media_path ? [r.media_path] : [])));
  const seen = readUpTo((await inbox()).find((r) => r.conversation.id === conversationId), me);
  rows.forEach((r) => r.deleted_at && r.kind === 'image' && forgetImage(r.id));
  return rows.map((r) => toMessage(r, me, seen, r.media_path ? urls.get(r.media_path) : undefined));
}

const threads = new Map<string, ReturnType<typeof cached<Message[]>>>();
function threadStore(conversationId: ID) {
  let store = threads.get(conversationId);
  if (!store) {
    store = cached('chat', `thread:${conversationId}`, () => loadThread(conversationId));
    threads.set(conversationId, store);
  }
  return store;
}
const thread = (conversationId: ID) => threadStore(conversationId).get();

const patchMessage = (conversationId: ID, messageId: ID, change: (m: Message) => Message) =>
  threadStore(conversationId).patch((list) => list.map((m) => (m.id === messageId ? change(m) : m)));

const extensionOf = (name?: string) => /\.([a-z0-9]{1,8})$/i.exec(name ?? '')?.[1].toLowerCase() ?? 'bin';

const unsent = (conversationId: ID) => [...outbox.values()].filter((m) => m.conversationId === conversationId);

/** Run a server change, then refresh. */
async function mutate(work: () => PromiseLike<{ data: unknown; error: { message: string } | null }>) {
  try {
    unwrap(await work());
  } finally {
    invalidate('chat');
  }
}

async function setPrefs(conversationId: ID, patch: Record<string, unknown>) {
  const me = await requireUser();
  await mutate(() => db().from('conversation_prefs').upsert({ conversation_id: conversationId, user_id: me, ...patch }));
}

function toConversation(row: InboxRow): ConversationSummary {
  const c = row.conversation;
  return {
    id: c.id,
    type: c.type,
    name: c.name ?? undefined,
    description: c.description ?? undefined,
    imageUri: c.image_url ?? undefined,
    memberIds: (row.members ?? []).map((m) => m.user_id),
    adminIds: (row.members ?? []).filter((m) => m.is_admin).map((m) => m.user_id),
    pinned: !!row.prefs?.pinned,
    muted: !!row.prefs?.muted,
    unread: row.unread,
    markedUnread: !!row.prefs?.marked_unread,
    typingUserIds: typingIn(c.id),
    createdAt: ms(c.created_at),
    updatedAt: row.last ? ms(row.last.created_at) : ms(c.created_at),
  };
}

async function fresh(id: string): Promise<Conversation> {
  invalidate('chat', 'profile');
  const row = (await inboxStore.fresh()).find((r) => r.conversation.id === id);
  if (!row) throw new Error('Couldn’t open the conversation.');
  return toConversation(row);
}

export const supabaseChat: ChatService = {
  async getConversations() {
    startLive();
    const me = (await userId()) ?? '';
    const rows = await inbox();
    return rows
      .map((row) => {
        const c = toConversation(row);
        const pending = unsent(c.id).at(-1);
        const last = pending ?? (row.last ? toMessage(row.last, me, readUpTo(row, me)) : undefined);
        return { ...c, lastMessage: last, updatedAt: pending?.createdAt ?? c.updatedAt };
      })
      // An empty direct chat stays hidden until someone writes something.
      .filter((c) => c.type === 'group' || c.lastMessage || c.pinned || opened.has(c.id))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  },

  async getMessages(conversationId) {
    const list = await thread(conversationId);
    const ids = new Set(list.map((m) => m.id));
    for (const m of unsent(conversationId)) if (ids.has(m.id)) outbox.delete(m.id);
    return [...list, ...unsent(conversationId)];
  },

  async sendMessage(conversationId, input) {
    const me = await requireUser();
    const kind = input.kind ?? 'text';
    const source = kind === 'voice' ? input.audioUri : kind === 'image' ? input.imageUri : kind === 'file' ? input.fileUri : undefined;
    const message: Message = {
      id: uuid(),
      conversationId,
      senderId: me,
      kind,
      text: input.text ?? '',
      imageUri: input.imageUri,
      audioUri: input.audioUri,
      fileUri: input.fileUri,
      fileName: input.fileName,
      fileSize: input.fileSize,
      waveform: input.waveform,
      durationSec: input.durationSec,
      forwarded: input.forwarded,
      replyToId: input.replyToId,
      createdAt: Date.now(),
      status: 'sending',
      reactions: [],
    };
    outbox.set(message.id, message);
    emitters.chat.emit(); // shows immediately from cache
    try {
      const file = source && kind === 'image' ? await shrinkImage(source) : source;
      const path = file ? await upload('chat-media', `${conversationId}/${me}`, file, kind === 'voice' ? 'm4a' : kind === 'file' ? extensionOf(input.fileName) : 'jpg', kind === 'file') : null;
      unwrap(
        await db().from('messages').insert({
          id: message.id,
          conversation_id: conversationId,
          kind,
          body: message.text,
          media_path: path,
          // Only sent for files, so other messages work before the database update is run.
          ...(kind === 'file' ? { file_name: input.fileName?.slice(0, 200), file_size: input.fileSize } : undefined),
          waveform: input.waveform ?? null,
          duration_sec: input.durationSec ?? null,
          forwarded: !!input.forwarded,
          reply_to: input.replyToId ?? null,
        }),
      );
      if (source) local.set(message.id, kind === 'voice' ? { audioUri: source } : kind === 'file' ? { fileUri: source } : { imageUri: source });
      outbox.set(message.id, { ...message, status: 'sent' });
      await setPrefs(conversationId, { marked_unread: false, last_read_at: new Date().toISOString() });
    } catch {
      outbox.set(message.id, { ...message, status: 'failed' });
      emitters.chat.emit();
    }
    return outbox.get(message.id) ?? message;
  },

  async editMessage(conversationId, messageId, text) {
    patchMessage(conversationId, messageId, (m) => ({ ...m, text, editedAt: Date.now() }));
    await mutate(() => db().from('messages').update({ body: text, edited_at: new Date().toISOString() }).eq('id', messageId));
  },

  async deleteMessage(conversationId, messageId) {
    const waiting = outbox.get(messageId);
    outbox.delete(messageId);
    // Only never-delivered messages can be dropped locally; a sent one must also be deleted on the server.
    if (waiting && waiting.status !== 'sent') {
      emitters.chat.emit();
      return;
    }
    patchMessage(conversationId, messageId, (m) => ({ ...m, deleted: true, text: '', imageUri: undefined, audioUri: undefined, reactions: [] }));
    let path: string | null = null;
    await mutate(async () => {
      const res = await db().rpc('delete_message', { msg: messageId });
      path = res.data;
      return res;
    });
    local.delete(messageId);
    forgetImage(messageId);
    if (path) await db().storage.from('chat-media').remove([path]);
  },

  setTyping(conversationId, typing) {
    inbox()
      .then((rows) => {
        const members = rows.find((r) => r.conversation.id === conversationId)?.members ?? [];
        return publishTyping(conversationId, members.map((m) => m.user_id), typing);
      })
      .catch(() => {});
  },

  async toggleReaction(conversationId, messageId, emoji) {
    const me = await requireUser();
    const current = (await thread(conversationId)).find((m) => m.id === messageId);
    const same = current?.reactions.find((r) => r.emoji === emoji)?.userIds.includes(me);
    patchMessage(conversationId, messageId, (m) => {
      const rest = m.reactions.map((r) => ({ ...r, userIds: r.userIds.filter((u) => u !== me) })).filter((r) => r.userIds.length);
      if (same) return { ...m, reactions: rest };
      const found = rest.find((r) => r.emoji === emoji);
      if (found) found.userIds.push(me);
      else rest.push({ emoji, userIds: [me] });
      return { ...m, reactions: rest };
    });
    await mutate(() =>
      same
        ? db().from('message_reactions').delete().eq('message_id', messageId).eq('user_id', me)
        : db().from('message_reactions').upsert({ message_id: messageId, user_id: me, emoji }),
    );
  },

  async markPlayed(_c, messageId) {
    const me = await requireUser();
    await mutate(() => db().from('message_plays').upsert({ message_id: messageId, user_id: me }, { ignoreDuplicates: true }));
  },

  async markRead(id) {
    const me = await requireUser();
    const now = new Date().toISOString();
    inboxStore.patch((rows) => rows.map((r) => (r.conversation.id === id ? { ...r, unread: 0 } : r)));
    if (receipts.enabled) await db().from('conversation_members').update({ receipt_at: now }).eq('conversation_id', id).eq('user_id', me);
    await setPrefs(id, { marked_unread: false, last_read_at: now });
  },
  async markUnread(id) {
    await setPrefs(id, { marked_unread: true });
  },
  async setPinned(id, pinned) {
    await setPrefs(id, { pinned });
  },
  async setMuted(id, muted) {
    await setPrefs(id, { muted });
  },

  async getOrCreateDirect(otherId) {
    const c = unwrap(await db().rpc('direct_conversation', { other: otherId })) as ConversationRow;
    opened.add(c.id);
    return fresh(c.id);
  },
  async createGroup({ name, memberIds, imageUri }) {
    const me = await requireUser();
    let image: string | null = null;
    if (imageUri) image = db().storage.from('avatars').getPublicUrl(await upload('avatars', me, imageUri, 'jpg')).data.publicUrl;
    const c = unwrap(await db().rpc('create_group', { group_name: name, member_ids: memberIds.filter((m) => m !== me), image })) as ConversationRow;
    return fresh(c.id);
  },
  async updateGroup(id, patch) {
    const me = await requireUser();
    const row: Record<string, string | null> = {};
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.description !== undefined) row.description = patch.description;
    if ('imageUri' in patch) {
      row.image_url = patch.imageUri ? db().storage.from('avatars').getPublicUrl(await upload('avatars', me, patch.imageUri, 'jpg')).data.publicUrl : null;
    }
    await mutate(() => db().from('conversations').update(row).eq('id', id));
  },
  async addMembers(id, userIds) {
    await mutate(() => db().rpc('add_members', { conv: id, member_ids: userIds }));
  },
  async removeMember(id, member) {
    await mutate(() => db().rpc('remove_member', { conv: id, member }));
  },
  async setAdmin(id, member, make) {
    await mutate(() => db().rpc('set_admin', { conv: id, member, make }));
  },
  async leaveGroup(id) {
    await mutate(() => db().rpc('leave_group', { conv: id }));
  },
  subscribe: emitters.chat.subscribe,
};

/** Direct chats opened this session, so a new one is visible before its first message. */
const opened = new Set<string>();
