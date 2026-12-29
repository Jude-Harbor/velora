import React, { memo } from 'react';
import { Pressable, View } from 'react-native';
import { BellOff, Pin } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { formatConversationTime } from '@/utils/time';
import { Avatar } from './Avatar';
import { AppText } from './AppText';
import type { DeliveryStatus } from '@/types';

interface Props {
  title: string;
  avatarUri?: string;
  avatarColor?: string;
  group?: boolean;
  online?: boolean;
  preview: string;
  previewPrefix?: string;
  mineStatus?: DeliveryStatus;
  timestamp?: number;
  unread: number;
  markedUnread?: boolean;
  pinned?: boolean;
  muted?: boolean;
  typing?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}

const AVATAR = 54;
const GUTTER = 22; // room for the unread dot, left of the avatar

function Base({ title, avatarUri, avatarColor, group, online, preview, previewPrefix, mineStatus, timestamp, unread, markedUnread, pinned, muted, typing, onPress, onLongPress }: Props) {
  const { colors } = useTheme();
  const hasUnread = unread > 0 || markedUnread;
  const statusWord = mineStatus === 'read' ? 'Read' : mineStatus === 'delivered' ? 'Delivered' : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${typing ? 'Typing' : preview}. ${hasUnread ? `${unread || 1} unread.` : ''}${pinned ? ' Pinned.' : ''}${muted ? ' Muted.' : ''}`}
      accessibilityHint="Opens the conversation. Long press for options."
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={300}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingRight: 20,
        paddingVertical: 13,
        backgroundColor: pressed ? colors.surface : 'transparent',
      })}
    >
      <View style={{ width: GUTTER, alignSelf: 'center', alignItems: 'center' }}>
        {hasUnread ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: muted ? colors.textTertiary : colors.primary }} /> : null}
      </View>
      <Avatar name={title} uri={avatarUri} color={avatarColor} size={AVATAR} online={online} group={group} />
      <View style={{ flex: 1, marginLeft: 14, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <AppText variant="headline" weight={hasUnread ? '700' : '600'} numberOfLines={1} style={{ flex: 1 }}>
            {title}
          </AppText>
          {timestamp ? (
            <AppText variant="caption" tone="tertiary">
              {formatConversationTime(timestamp)}
            </AppText>
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <AppText variant="callout" tone={typing ? 'accent' : hasUnread ? 'primary' : 'secondary'} numberOfLines={2} style={{ flex: 1, minHeight: 40 }}>
            {typing ? 'typing…' : previewPrefix ? `${previewPrefix}${preview}` : preview}
          </AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 2 }}>
            {statusWord && !typing ? (
              <AppText variant="micro" tone="tertiary">
                {statusWord}
              </AppText>
            ) : null}
            {muted ? <BellOff size={14} color={colors.textTertiary} /> : null}
            {pinned ? <Pin size={14} color={colors.textTertiary} /> : null}
          </View>
        </View>
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: GUTTER + AVATAR + 14, right: 0, bottom: 0, height: 1, backgroundColor: colors.separator }} />
    </Pressable>
  );
}

export const ConversationTile = memo(Base);
