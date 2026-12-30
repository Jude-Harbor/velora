import React, { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { Bell, BellOff, Mail, MailOpen, Pin, PinOff } from 'lucide-react-native';
import { conversationTitle, otherUser, useAppData } from '@/hooks/AppData';
import { services } from '@/services';
import { useTheme } from '@/theme/ThemeProvider';
import type { ConversationSummary, Message } from '@/types';
import { ActionSheet, SheetAction } from './ActionSheet';
import { ConversationTile } from './ConversationTile';

export function previewOfMessage(m?: Message): string {
  if (!m) return 'No messages yet';
  if (m.deleted) return m.kind === 'image' ? 'Photo deleted' : m.kind === 'voice' ? 'Voice message deleted' : 'Message deleted';
  if (m.kind === 'image') return '📷 Photo';
  if (m.kind === 'voice') return '🎤 Voice message';
  return m.text;
}

interface Props {
  conversation: ConversationSummary;
  onLongPress: (c: ConversationSummary) => void;
}

/** One inbox row; shared by the Chats and Groups lists. */
export function ConversationRow({ conversation: c, onLongPress }: Props) {
  const router = useRouter();
  const { users, me } = useAppData();
  const meId = me?.id;
  const other = c.type === 'direct' ? otherUser(c, users, meId) : undefined;
  const title = conversationTitle(c, users, meId);
  const last = c.lastMessage;
  const mine = last?.senderId === meId;
  let prefix: string | undefined;
  if (c.type === 'group' && last && !last.deleted) prefix = mine ? 'You: ' : `${(users[last.senderId]?.displayName ?? 'Someone').split(' ')[0]}: `;

  return (
    <ConversationTile
      title={title}
      avatarUri={c.type === 'group' ? c.imageUri : other?.avatarUri}
      avatarColor={other?.avatarColor}
      group={c.type === 'group'}
      online={other?.online}
      preview={previewOfMessage(last)}
      previewPrefix={prefix}
      mineStatus={c.type === 'direct' && mine && last && !last.deleted ? last.status : undefined}
      timestamp={last?.createdAt}
      unread={c.unread}
      markedUnread={c.markedUnread}
      pinned={c.pinned}
      muted={c.muted}
      typing={c.typingUserIds.length > 0}
      onPress={() => router.push({ pathname: '/chat/[id]', params: { id: c.id } })}
      onLongPress={() => onLongPress(c)}
    />
  );
}

/** Pin / mute / read-state sheet for a conversation. */
export function useConversationActions() {
  const { colors } = useTheme();
  const { users, me } = useAppData();
  const [target, setTarget] = useState<ConversationSummary | null>(null);

  const actions = useMemo<SheetAction[]>(() => {
    if (!target) return [];
    const icon = (I: typeof Pin) => <I size={22} color={colors.text} />;
    const hasUnread = target.unread > 0 || target.markedUnread;
    return [
      { key: 'pin', label: target.pinned ? 'Unpin' : 'Pin to top', icon: icon(target.pinned ? PinOff : Pin), onPress: () => services.chat.setPinned(target.id, !target.pinned) },
      { key: 'mute', label: target.muted ? 'Unmute' : 'Mute', icon: icon(target.muted ? Bell : BellOff), onPress: () => services.chat.setMuted(target.id, !target.muted) },
      {
        key: 'read',
        label: hasUnread ? 'Mark as read' : 'Mark as unread',
        icon: icon(hasUnread ? MailOpen : Mail),
        onPress: () => (hasUnread ? services.chat.markRead(target.id) : services.chat.markUnread(target.id)),
      },
    ];
  }, [target, colors.text]);

  const sheet = (
    <ActionSheet visible={!!target} onClose={() => setTarget(null)} title={target ? conversationTitle(target, users, me?.id) : undefined} actions={actions} />
  );
  return { open: setTarget, sheet };
}
