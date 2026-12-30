import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import Animated, { FadeIn, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Info, MessageCircleOff, Phone, Video } from 'lucide-react-native';
import { VoicePlayerProvider } from '@/audio/VoicePlayer';
import type { VoiceRecording } from '@/audio/useVoiceRecorder';
import { AppHeader } from '@/components/AppHeader';
import { AppText } from '@/components/AppText';
import { AttachmentPicker } from '@/components/AttachmentPicker';
import { Avatar } from '@/components/Avatar';
import { ConfirmationSheet } from '@/components/ConfirmationSheet';
import { EmptyState } from '@/components/EmptyState';
import { ImageViewer } from '@/components/ImageViewer';
import { MessageBubble } from '@/components/MessageBubble';
import { MessageActionMenu } from '@/components/MessageActionMenu';
import { MessageInfoSheet } from '@/components/MessageInfoSheet';
import { ForwardSheet } from '@/components/ForwardSheet';
import { ComposerContext, MessageComposer } from '@/components/MessageComposer';
import { Screen } from '@/components/Screen';
import { TypingIndicator } from '@/components/TypingIndicator';
import { conversationTitle, otherUser, useAppData, useConversation, useMessages } from '@/hooks/AppData';
import { services } from '@/services';
import { useGlass } from '@/theme/glass';
import { useScreenshotAlert } from '@/hooks/useScreenshotAlert';
import { useTheme } from '@/theme/ThemeProvider';
import type { Message } from '@/types';
import { haptics } from '@/utils/haptics';
import { formatClock, formatDayLabel, formatLastSeen, isSameDay } from '@/utils/time';
import { nativeOnly } from '@/utils/motion';

type Row =
  | { kind: 'msg'; id: string; message: Message; showTail: boolean; first: boolean }
  | { kind: 'day'; id: string; day: string; time: string }
  | { kind: 'unread'; id: string; count: number };

const GROUP_GAP_MS = 5 * 60_000;

export default function ChatScreen() {
  return (
    <VoicePlayerProvider>
      <ChatScreenInner />
    </VoicePlayerProvider>
  );
}

function ChatScreenInner() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { users, me, settings } = useAppData();
  const conversation = useConversation(id);
  const { messages, loading } = useMessages(id);
  const lastShot = useRef(0);
  useScreenshotAlert(
    useCallback(() => {
      // One notice even if several screenshots are taken in a row.
      if (!id || Date.now() - lastShot.current < 5000) return;
      lastShot.current = Date.now();
      services.chat.sendMessage(id, { kind: 'screenshot' });
    }, [id]),
  );
  const [mountedAt] = useState(() => Date.now());

  const [selected, setSelected] = useState<Message | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editing, setEditing] = useState<Message | null>(null);
  const [deleting, setDeleting] = useState<Message | null>(null);
  const [forwarding, setForwarding] = useState<Message | null>(null);
  const [info, setInfo] = useState<Message | null>(null);
  const [removingIds, setRemovingIds] = useState<string[]>([]);
  const [attachOpen, setAttachOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const barGlass = useGlass('bar');
  // Header and composer float over the list so messages blur beneath them.
  const [headerH, setHeaderH] = useState(120);
  const [composerH, setComposerH] = useState(64);
  const [viewing, setViewing] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  // A just-created chat takes a moment to arrive from the server.
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setGaveUp(true), 4000);
    return () => clearTimeout(t);
  }, []);
  const [keyboardUp, setKeyboardUp] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardUp(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardUp(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Remember how many messages were unread when the chat opened, to draw the "New messages" boundary.
  const [unreadAtOpen, setUnreadAtOpen] = useState<number | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  useEffect(() => {
    if (unreadAtOpen === null && conversation) setUnreadAtOpen(conversation.unread);
  }, [conversation, unreadAtOpen]);

  const unread = conversation?.unread ?? 0;
  const markedUnread = conversation?.markedUnread;
  useEffect(() => {
    if (id && (unread > 0 || markedUnread)) services.chat.markRead(id);
  }, [id, unread, markedUnread]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 1600);
    return () => clearTimeout(t);
  }, [toast]);

  const meId = me?.id ?? '';
  const isGroup = conversation?.type === 'group';
  const other = conversation && !isGroup ? otherUser(conversation, users, meId) : undefined;
  const title = conversation ? conversationTitle(conversation, users, meId) : '';
  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);

  // First message of the unread run (the last N messages from other people at open time).
  const firstUnreadId = useMemo(() => {
    if (!unreadAtOpen) return undefined;
    const incoming = messages.filter((m) => m.senderId !== meId);
    return incoming[Math.max(0, incoming.length - unreadAtOpen)]?.id;
  }, [messages, unreadAtOpen, meId]);

  // Chronological rows with day separators and the unread boundary, reversed for the inverted list.
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    messages.forEach((m, i) => {
      const prev = messages[i - 1];
      const next = messages[i + 1];
      if (!prev || !isSameDay(prev.createdAt, m.createdAt)) out.push({ kind: 'day', id: `d_${m.id}`, day: formatDayLabel(m.createdAt), time: formatClock(m.createdAt) });
      if (m.id === firstUnreadId) out.push({ kind: 'unread', id: 'unread_boundary', count: unreadAtOpen ?? 0 });
      const first = !prev || prev.senderId !== m.senderId || !isSameDay(prev.createdAt, m.createdAt) || m.createdAt - prev.createdAt > GROUP_GAP_MS || m.id === firstUnreadId;
      const showTail = !next || next.senderId !== m.senderId || !isSameDay(next.createdAt, m.createdAt) || next.createdAt - m.createdAt > GROUP_GAP_MS || next.id === firstUnreadId;
      out.push({ kind: 'msg', id: m.id, message: m, first, showTail });
    });
    return out.reverse();
  }, [messages, firstUnreadId, unreadAtOpen]);

  // Lift the pressed message above the action sheet so it stays visible.
  const selectedId = selected?.id;
  useEffect(() => {
    if (!selectedId) return;
    const index = rows.findIndex((r) => r.id === selectedId);
    if (index < 0) return;
    const t = setTimeout(() => {
      try {
        listRef.current?.scrollToIndex({ index, viewPosition: 0.62, animated: true });
      } catch {
        // Row not measured yet; leave the scroll position alone.
      }
    }, 120);
    return () => clearTimeout(t);
  }, [selectedId, rows]);
  const listRef = useRef<{ scrollToIndex: (o: { index: number; viewPosition: number; animated: boolean }) => void; scrollToOffset: (o: { offset: number; animated: boolean }) => void } | null>(null);
  const rowsRef = useRef(rows);
  useEffect(() => {
    rowsRef.current = rows;
  }, [rows]);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const jumpTo = useCallback((messageId: string) => {
    const index = rowsRef.current.findIndex((r) => r.id === messageId);
    if (index < 0) return;
    listRef.current?.scrollToIndex({ index, viewPosition: 0.5, animated: true });
    setFlashId(messageId);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlashId(null), 1300);
  }, []);
  useEffect(
    () => () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    },
    [],
  );
  const onLongPress = useCallback((m: Message) => {
    haptics.press();
    Keyboard.dismiss();
    setSelected(m);
  }, []);
  const onReaction = useCallback((m: Message, emoji: string) => {
    if (id) services.chat.toggleReaction(id, m.id, emoji);
  }, [id]);
  const onReply = useCallback((m: Message) => {
    setEditing(null);
    setReplyTo(m);
  }, []);

  // Light haptic when a message from someone else arrives while this screen is open.
  const lastIncoming = useRef<string | undefined>(undefined);
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (!last) return;
    if (lastIncoming.current !== undefined && last.id !== lastIncoming.current && last.senderId !== meId) haptics.tap();
    lastIncoming.current = last.id;
  }, [messages, meId]);

  if (!conversation && !gaveUp) {
    return (
      <Screen>
        <AppHeader back />
      </Screen>
    );
  }
  if (!conversation) {
    return (
      <Screen>
        <AppHeader back />
        <EmptyState icon={<MessageCircleOff size={34} color={colors.primary} />} title="Conversation not found" message="It may have been removed." actionLabel="Back to chats" onAction={() => router.replace('/(tabs)/chats')} />
      </Screen>
    );
  }

  const typingNames = conversation.typingUserIds.map((u) => users[u]?.displayName.split(' ')[0]).filter(Boolean);
  const subtitle = typingNames.length
    ? 'typing…'
    : isGroup
      ? `${conversation.memberIds.length} members`
      : settings?.onlineVisibility === 'nobody'
        ? undefined
        : other?.online
          ? 'Online'
          : formatLastSeen(other?.lastSeen);

  const composerContext: ComposerContext = editing
    ? { editing }
    : replyTo
      ? { reply: { message: replyTo, author: replyTo.senderId === meId ? 'yourself' : users[replyTo.senderId]?.displayName ?? 'Contact' } }
      : {};

  const startCall = (video: boolean) =>
    router.push({ pathname: '/call/[id]', params: { id: conversation.id, mode: 'outgoing', video: video ? '1' : '0' } });

  const send = (text: string) => {
    services.chat.setTyping(conversation.id, false);
    services.chat.sendMessage(conversation.id, { text, replyToId: replyTo?.id });
    setReplyTo(null);
  };
  const sendVoice = (r: VoiceRecording) => {
    services.chat.sendMessage(conversation.id, { kind: 'voice', audioUri: r.uri, durationSec: r.durationSec, waveform: r.waveform, replyToId: replyTo?.id });
    setReplyTo(null);
  };
  const removeMessage = (m: Message) => {
    // Flag first so the bubble plays its exit animation, then drop it from the store.
    setRemovingIds((ids) => [...ids, m.id]);
    setTimeout(
      () => {
        services.chat.deleteMessage(conversation.id, m.id);
        setRemovingIds((ids) => ids.filter((x) => x !== m.id));
      },
      reduceMotion ? 0 : 200,
    );
  };

  return (
    <Screen edges={[]}>
      <View
        onLayout={(e) => setHeaderH(e.nativeEvent.layout.height)}
        style={[barGlass, { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2, paddingTop: insets.top, borderTopWidth: 0, borderLeftWidth: 0, borderRightWidth: 0 }]}
      >
      <AppHeader
        back
        left={isGroup ? <View style={{ width: 0 }} /> : <View style={{ width: 36 }} />}
        center={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${title}, conversation details`}
            onPress={() => router.push(isGroup ? { pathname: '/group/[id]', params: { id: conversation.id } } : { pathname: '/contact/[id]', params: { id: conversation.id } })}
            style={{ alignItems: 'center', paddingVertical: 4 }}
          >
            <Avatar name={title} uri={isGroup ? conversation.imageUri : other?.avatarUri} color={other?.avatarColor} size={34} group={isGroup} online={other?.online && settings?.onlineVisibility !== 'nobody'} />
            <AppText variant="caption" weight="600" numberOfLines={1} style={{ marginTop: 3 }}>
              {title}
            </AppText>
            {subtitle ? (
              <AppText variant="micro" tone={subtitle === 'Online' || subtitle === 'typing…' ? 'accent' : 'tertiary'} numberOfLines={1}>
                {subtitle}
              </AppText>
            ) : null}
          </Pressable>
        }
        actions={
          isGroup
            ? [{ icon: <Info size={22} color={colors.text} />, label: 'Conversation details', onPress: () => router.push({ pathname: '/group/[id]', params: { id: conversation.id } }) }]
            : [
                { icon: <Phone size={21} color={colors.text} />, label: 'Voice call', onPress: () => startCall(false) },
                { icon: <Video size={23} color={colors.text} />, label: 'Video call', onPress: () => startCall(true) },
              ]
        }
      />
      </View>

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
        <Animated.FlatList
          ref={listRef as never}
          inverted
          initialNumToRender={14}
          maxToRenderPerBatch={10}
          windowSize={9}
          removeClippedSubviews={false}
          keyboardDismissMode="interactive"
          data={rows}
          keyExtractor={(r) => r.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingTop: selected ? 340 : composerH + 8, paddingBottom: headerH + 8 }}
          onScrollToIndexFailed={(info) => {
            // Row not rendered yet: jump near it by average height, then retry once it exists.
            listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
            setTimeout(() => listRef.current?.scrollToIndex({ index: info.index, viewPosition: 0.5, animated: true }), 150);
          }}
          ListHeaderComponent={typingNames.length ? <TypingIndicator /> : undefined}
          ListFooterComponent={
            <View style={{ alignItems: 'center', paddingVertical: 12, paddingHorizontal: 32 }}>
              <AppText variant="micro" tone="tertiary" align="center">
                Messages are private from other users, but not end-to-end encrypted.
              </AppText>
            </View>
          }
          ListEmptyComponent={
            loading ? undefined : (
              <View style={{ transform: [{ scaleY: -1 }], paddingVertical: 60 }}>
                <AppText tone="secondary" align="center">
                  No messages yet. Say hello 👋
                </AppText>
              </View>
            )
          }
          renderItem={({ item }: { item: Row }) => {
            if (item.kind === 'day') {
              return (
                <AppText variant="caption" tone="secondary" align="center" style={{ marginTop: 22, marginBottom: 10 }}>
                  <AppText variant="caption" tone="secondary" weight="700">
                    {item.day}
                  </AppText>{' '}
                  {item.time}
                </AppText>
              );
            }
            if (item.kind === 'unread') {
              return (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 18, marginTop: 18, marginBottom: 4 }}>
                  <View style={{ flex: 1, height: 1, backgroundColor: colors.primary, opacity: 0.35 }} />
                  <AppText variant="caption" tone="accent" weight="600">
                    {item.count === 1 ? '1 new message' : `${item.count} new messages`}
                  </AppText>
                  <View style={{ flex: 1, height: 1, backgroundColor: colors.primary, opacity: 0.35 }} />
                </View>
              );
            }
            const m = item.message;
            const replied = m.replyToId ? byId.get(m.replyToId) : undefined;
            const sender = users[m.senderId];
            return (
              <MessageBubble
                message={m}
                mine={m.senderId === meId}
                meId={meId}
                deletedBy={sender?.displayName.split(' ')[0]}
                senderName={isGroup ? sender?.displayName : undefined}
                senderColor={sender?.avatarColor}
                replyTo={replied}
                replyAuthor={replied ? users[replied.senderId] : undefined}
                showTail={item.showTail}
                isFirstInGroup={item.first}
                animateIn={m.createdAt > mountedAt}
                showReceipts={settings?.readReceipts ?? true}
                highlighted={selected?.id === m.id || flashId === m.id}
                onQuotePress={jumpTo}
                removing={removingIds.includes(m.id)}
                onReply={onReply}
                onLongPress={onLongPress}
                onReactionPress={onReaction}
                onImagePress={setViewing}
              />
            );
          }}
        />

        {toast ? (
          <Animated.View
            entering={nativeOnly(FadeIn.duration(150))}
            exiting={nativeOnly(FadeOut.duration(200))}
            pointerEvents="none"
            style={{ position: 'absolute', bottom: composerH + 12, zIndex: 3, alignSelf: 'center', backgroundColor: colors.text, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 18 }}
          >
            <AppText variant="callout" style={{ color: colors.background }}>
              {toast}
            </AppText>
          </Animated.View>
        ) : null}

        <View onLayout={(e) => setComposerH(e.nativeEvent.layout.height)} style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <MessageComposer
          {...composerContext}
          bottomInset={!keyboardUp}
          onSend={send}
          mentionable={conversation.memberIds.filter((u) => u !== meId && users[u]?.username).map((u) => ({ username: users[u].username, name: users[u].displayName }))}
          onSticker={(url) => {
            services.chat.sendMessage(conversation.id, { kind: 'sticker', text: url, replyToId: replyTo?.id });
            setReplyTo(null);
          }}
          onTyping={(typing) => services.chat.setTyping(conversation.id, typing)}
          onSaveEdit={(text) => {
            if (editing) services.chat.editMessage(conversation.id, editing.id, text);
            setEditing(null);
          }}
          onCancelContext={() => {
            setReplyTo(null);
            setEditing(null);
          }}
          onAttach={() => setAttachOpen(true)}
          onNotice={setToast}
          onSendVoice={sendVoice}
        />
        </View>
        </View>
      </KeyboardAvoidingView>

      <MessageActionMenu
        message={selected}
        meId={meId}
        onClose={() => setSelected(null)}
        onReact={(e) => {
          if (selected) services.chat.toggleReaction(conversation.id, selected.id, e);
        }}
        onReply={() => selected && onReply(selected)}
        onCopy={() => {
          if (selected) Clipboard.setStringAsync(selected.text).then(() => setToast('Copied'));
        }}
        onForward={() => setForwarding(selected)}
        onEdit={() => {
          setReplyTo(null);
          setEditing(selected);
        }}
        onDelete={() => setDeleting(selected)}
        onInfo={() => setInfo(selected)}
      />
      <ImageViewer uri={viewing} onClose={() => setViewing(null)} />
      <ForwardSheet
        visible={!!forwarding}
        currentId={conversation.id}
        onClose={() => setForwarding(null)}
        onPick={(target, targetTitle) => {
          if (forwarding) {
            services.chat.sendMessage(target.id, { kind: forwarding.kind, text: forwarding.text, imageUri: forwarding.imageUri, audioUri: forwarding.audioUri, durationSec: forwarding.durationSec, waveform: forwarding.waveform, forwarded: true });
            setToast(`Forwarded to ${targetTitle}`);
          }
          setForwarding(null);
        }}
      />
      {info ? <MessageInfoSheet message={info} meId={meId} onClose={() => setInfo(null)} /> : null}
      <ConfirmationSheet
        visible={!!deleting}
        title="Delete message?"
        message="This deletes it for everyone in the conversation."
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            haptics.warning();
            removeMessage(deleting);
            if (replyTo?.id === deleting.id) setReplyTo(null);
            if (editing?.id === deleting.id) setEditing(null);
          }
          setDeleting(null);
        }}
      />
      <AttachmentPicker
        onFile={(file) => {
          services.chat.sendMessage(conversation.id, { kind: 'file', fileUri: file.uri, fileName: file.name, fileSize: file.size, replyToId: replyTo?.id });
          setReplyTo(null);
        }}
        visible={attachOpen}
        onClose={() => setAttachOpen(false)}
        onPicked={(uri) => services.chat.sendMessage(conversation.id, { kind: 'image', imageUri: uri, replyToId: replyTo?.id }).then(() => setReplyTo(null))}
      />
    </Screen>
  );
}
