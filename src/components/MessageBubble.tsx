import React, { memo, useCallback, useEffect } from 'react';
import { Image, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Ban, CornerUpLeft, Forward } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import type { DeliveryStatus, ID, Message, User } from '@/types';
import { formatClock } from '@/utils/time';
import { AppText } from './AppText';
import { MessageGestures } from './MessageGestures';
import { MessageReaction } from './MessageReaction';
import { VoiceMessage } from './VoiceMessage';

interface Props {
  message: Message;
  mine: boolean;
  meId: ID;
  /** Name used in the "deleted a message" notice. */
  deletedBy?: string;
  /** Shown above incoming messages in groups. */
  senderName?: string;
  senderColor?: string;
  replyTo?: Message;
  replyAuthor?: User;
  /** Last message of a run from one sender: gets full corners and the time/status line. */
  showTail: boolean;
  isFirstInGroup: boolean;
  /** True only for messages that arrived after the screen opened, so history never re-animates. */
  animateIn?: boolean;
  /** True while this message is being deleted, so it fades out instead of vanishing. */
  removing?: boolean;
  highlighted?: boolean;
  showReceipts?: boolean;
  onLongPress: (m: Message) => void;
  onReply: (m: Message) => void;
  onReactionPress: (m: Message, emoji: string) => void;
  onImagePress?: (uri: string) => void;
  /** Tapping the quoted preview jumps to the original message. */
  onQuotePress?: (id: ID) => void;
}

// Enter/exit use shared values rather than Reanimated layout animations: the latter leave the
// cell absolutely positioned on web inside the (flipped) inverted list. This works the same everywhere.
const ENTER_MS = { incoming: 220, outgoing: 200 };
const EXIT_MS = 180;

const STATUS_LABEL: Record<DeliveryStatus, string> = { sending: 'Sending…', sent: 'Sent', delivered: 'Delivered', read: 'Read', failed: 'Not sent' };
const FULL = 19;
const TIGHT = 5;

function quotePreview(m: Message) {
  return m.deleted ? 'Deleted message' : m.kind === 'image' ? '📷 Photo' : m.kind === 'voice' ? '🎤 Voice message' : m.text;
}

let emojiRe: RegExp | null | undefined;
/** Up to three emoji and nothing else render large, without a bubble. */
function isEmojiOnly(text: string) {
  if (emojiRe === undefined) {
    try {
      emojiRe = new RegExp('^(?:\\p{Extended_Pictographic}[\\p{Emoji_Modifier}\\uFE0F]*\\u200D?)+$', 'u');
    } catch {
      emojiRe = null;
    }
  }
  const t = text.trim();
  return !!emojiRe && t.length > 0 && t.length <= 14 && emojiRe.test(t) && Array.from(t).length <= 6;
}

function MessageBubbleBase(props: Props) {
  const { message: m, deletedBy, mine, meId, senderName, senderColor, replyTo, replyAuthor, showTail, isFirstInGroup, animateIn, removing, highlighted, showReceipts = true, onLongPress, onReply, onQuotePress, onImagePress } = props;
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const enter = useSharedValue(animateIn ? 0 : 1);
  const exit = useSharedValue(0);
  const measured = useSharedValue(0);
  const topMargin = isFirstInGroup ? 12 : 2;

  // Only messages created while the screen is open animate in; history renders at rest.
  useEffect(() => {
    if (animateIn) enter.value = withTiming(1, { duration: reduceMotion ? 0 : mine ? ENTER_MS.outgoing : ENTER_MS.incoming });
  }, [animateIn, enter, mine, reduceMotion]);
  useEffect(() => {
    if (removing) exit.value = withTiming(1, { duration: reduceMotion ? 0 : EXIT_MS });
  }, [removing, exit, reduceMotion]);

  const wrapStyle = useAnimatedStyle(() => {
    const rest = 1 - enter.value;
    const gone = exit.value;
    const base = {
      opacity: enter.value * (1 - gone),
      marginTop: topMargin * (1 - gone),
      transform: mine
        ? [{ translateY: rest * 6 }, { scale: (0.94 + 0.06 * enter.value) * (1 - 0.08 * gone) }]
        : [{ translateY: rest * 10 }, { scale: 1 - 0.08 * gone }],
    };
    // Collapse the row while it fades so neighbours slide into place.
    return gone > 0 && measured.value > 0 ? { ...base, height: measured.value * (1 - gone), overflow: 'hidden' as const } : base;
  });

  const isImage = m.kind === 'image' && !m.deleted;
  const bigEmoji = m.kind === 'text' && !m.deleted && !m.replyToId && !m.forwarded && isEmojiOnly(m.text);
  const bg = mine ? colors.bubbleOut : colors.bubbleIn;
  const fg = mine ? colors.bubbleOutText : colors.bubbleInText;

  // Runs of messages from one sender read as a stack: tight inner corners, full outer ones.
  const outerTop = isFirstInGroup ? FULL : TIGHT;
  const outerBottom = showTail ? FULL : TIGHT;
  const radii = mine
    ? { borderTopLeftRadius: FULL, borderBottomLeftRadius: FULL, borderTopRightRadius: outerTop, borderBottomRightRadius: outerBottom }
    : { borderTopRightRadius: FULL, borderBottomRightRadius: FULL, borderTopLeftRadius: outerTop, borderBottomLeftRadius: outerBottom };

  const status = !showReceipts && m.status === 'read' ? 'delivered' : m.status;
  const handleLong = useCallback(() => onLongPress(m), [onLongPress, m]);
  const handleReply = useCallback(() => onReply(m), [onReply, m]);
  const replyMissing = !!m.replyToId && !replyTo;
  const showQuote = (replyTo || replyMissing) && !m.deleted;
  const hasReactions = m.reactions.length > 0 && !m.deleted;
  const side = mine ? 'flex-end' : 'flex-start';
  if (m.deleted) {
    const who = mine ? 'You' : (deletedBy ?? 'They');
    const what = m.kind === 'image' ? 'a photo' : m.kind === 'voice' ? 'a voice message' : 'a message';
    return (
      <AppText variant="caption" tone="tertiary" align="center" style={{ marginTop: 10, marginBottom: 2, paddingHorizontal: 24 }}>
        {who} deleted {what}
      </AppText>
    );
  }

  const quoteAuthor = replyTo ? (replyTo.senderId === meId ? 'yourself' : replyAuthor?.displayName.split(' ')[0] ?? 'contact') : undefined;

  return (
    <Animated.View
      onLayout={(e) => {
        if (!removing) measured.value = e.nativeEvent.layout.height;
      }}
      style={[{ marginHorizontal: 14 }, wrapStyle]}
    >
      <MessageGestures
        mine={mine}
        enabled={!m.deleted && m.status !== 'sending'}
        highlighted={!!highlighted}
        onReply={handleReply}
        onLongPress={handleLong}
        accessibleGroup={m.kind !== 'voice'}
        accessibilityLabel={`${mine ? 'You' : senderName ?? 'Contact'}: ${m.deleted ? 'deleted message' : m.text || m.kind}, ${formatClock(m.createdAt)}`}
      >
        {senderName && !mine && isFirstInGroup ? (
          <AppText variant="caption" weight="600" style={{ color: senderColor ?? colors.textSecondary, marginLeft: 14, marginBottom: 3 }}>
            {senderName}
          </AppText>
        ) : null}

        {m.forwarded && !m.deleted ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: side, marginHorizontal: 6, marginBottom: 3 }}>
            <Forward size={12} color={colors.textTertiary} />
            <AppText variant="micro" tone="tertiary">
              Forwarded
            </AppText>
          </View>
        ) : null}

        {showQuote ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={replyTo ? `Replying to ${quoteAuthor}: ${quotePreview(replyTo)}. Jump to message` : 'Original message unavailable'}
            disabled={!replyTo || !onQuotePress}
            onPress={() => replyTo && onQuotePress?.(replyTo.id)}
            style={{ alignSelf: side, marginBottom: -12, marginHorizontal: 6 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 3, alignSelf: side }}>
              <CornerUpLeft size={12} color={colors.textTertiary} />
              <AppText variant="micro" tone="tertiary" numberOfLines={1}>
                {replyTo ? `Replying to ${quoteAuthor}` : 'Reply'}
              </AppText>
            </View>
            <View style={{ backgroundColor: colors.surface, borderRadius: 16, paddingHorizontal: 12, paddingTop: 7, paddingBottom: 18 }}>
              <AppText variant="caption" tone="secondary" numberOfLines={2}>
                {replyTo ? quotePreview(replyTo) : 'Original message unavailable'}
              </AppText>
            </View>
          </Pressable>
        ) : null}

        <View style={{ alignSelf: side, paddingTop: hasReactions ? 13 : 0 }}>
          {bigEmoji ? (
            <AppText style={{ fontSize: 44, lineHeight: 54 }}>{m.text.trim()}</AppText>
          ) : (
            <View
              style={[
                {
                  backgroundColor: m.deleted ? 'transparent' : bg,
                  paddingHorizontal: isImage ? 3 : 14,
                  paddingVertical: isImage ? 3 : 9,
                  borderWidth: m.deleted ? 1 : 0,
                  borderColor: colors.separator,
                },
                radii,
              ]}
            >
              {m.deleted ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ban size={14} color={colors.textTertiary} />
                  <AppText variant="callout" tone="tertiary" style={{ fontStyle: 'italic' }}>
                    This message was deleted
                  </AppText>
                </View>
              ) : m.kind === 'image' && m.imageUri ? (
                // The empty onLongPress stops a long press from also counting as a tap.
                <Pressable accessibilityRole="imagebutton" accessibilityLabel="Open photo" onPress={() => onImagePress?.(m.imageUri!)} onLongPress={() => {}} delayLongPress={300}>
                  <Image source={{ uri: m.imageUri }} style={{ width: 230, height: 230, backgroundColor: colors.surfaceAlt, ...radiiInner(mine, isFirstInGroup, showTail) }} accessibilityLabel="Photo" />
                </Pressable>
              ) : m.kind === 'voice' ? (
                <VoiceMessage message={m} mine={mine} fg={fg} track={mine ? 'rgba(255,255,255,0.22)' : colors.surfaceAlt} />
              ) : (
                <AppText variant="bubble" style={{ color: fg }}>
                  {m.text}
                </AppText>
              )}
            </View>
          )}

          {hasReactions ? (
            <View style={{ position: 'absolute', top: 0, flexDirection: 'row', gap: 2, ...(mine ? { left: -4 } : { right: -4 }) }}>
              {m.reactions.map((rx) => (
                <MessageReaction key={rx.emoji} reaction={rx} mine={rx.userIds.includes(meId)} onPress={() => props.onReactionPress(m, rx.emoji)} />
              ))}
            </View>
          ) : null}
        </View>

        {showTail && !m.deleted ? (
          <View style={{ flexDirection: 'row', alignSelf: side, alignItems: 'center', gap: 4, marginTop: 4, marginHorizontal: 6 }}>
            {m.editedAt ? (
              <AppText variant="micro" tone="tertiary">
                Edited ·
              </AppText>
            ) : null}
            <AppText variant="micro" tone="tertiary">
              {formatClock(m.createdAt)}
              {mine ? ` · ${STATUS_LABEL[status]}` : ''}
            </AppText>
          </View>
        ) : null}
      </MessageGestures>
    </Animated.View>
  );
}

/** Image corners follow the bubble's, inset by its 3px padding. */
function radiiInner(mine: boolean, first: boolean, last: boolean) {
  const t = first ? FULL - 3 : TIGHT;
  const b = last ? FULL - 3 : TIGHT;
  const f = FULL - 3;
  return mine
    ? { borderTopLeftRadius: f, borderBottomLeftRadius: f, borderTopRightRadius: t, borderBottomRightRadius: b }
    : { borderTopRightRadius: f, borderBottomRightRadius: f, borderTopLeftRadius: t, borderBottomLeftRadius: b };
}

export const MessageBubble = memo(MessageBubbleBase);
