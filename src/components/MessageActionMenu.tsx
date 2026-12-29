import React from 'react';
import { Pressable, View } from 'react-native';
import { Copy, Forward, Info, Pencil, Reply, Trash2 } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import type { ID, Message } from '@/types';
import { haptics } from '@/utils/haptics';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { ReactionPicker } from './MessageReaction';

interface Props {
  message: Message | null;
  meId: ID;
  onClose: () => void;
  onReact: (emoji: string) => void;
  onReply: () => void;
  onCopy: () => void;
  onForward: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onInfo: () => void;
}

interface Tile {
  key: string;
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  destructive?: boolean;
}

/**
 * Compact contextual menu: a reaction strip over a grid of actions. Kept short so the selected message
 * (which is emphasised) stays visible above the sheet.
 */
export function MessageActionMenu({ message, meId, onClose, onReact, onReply, onCopy, onForward, onEdit, onDelete, onInfo }: Props) {
  const { colors } = useTheme();
  const own = message?.senderId === meId;
  const tiles: Tile[] = message
    ? [
        { key: 'reply', label: 'Reply', icon: <Reply size={22} color={colors.text} />, onPress: onReply },
        ...(message.kind === 'text' ? [{ key: 'copy', label: 'Copy', icon: <Copy size={22} color={colors.text} />, onPress: onCopy }] : []),
        { key: 'forward', label: 'Forward', icon: <Forward size={22} color={colors.text} />, onPress: onForward },
        ...(own && message.kind === 'text' ? [{ key: 'edit', label: 'Edit', icon: <Pencil size={22} color={colors.text} />, onPress: onEdit }] : []),
        { key: 'info', label: 'Info', icon: <Info size={22} color={colors.text} />, onPress: onInfo },
        ...(own ? [{ key: 'delete', label: 'Delete', destructive: true, icon: <Trash2 size={22} color={colors.danger} />, onPress: onDelete }] : []),
      ]
    : [];

  return (
    <BottomSheet visible={!!message} onClose={onClose}>
      {message ? (
        <View style={{ gap: 14, paddingBottom: 4 }}>
          <ReactionPicker
            selected={message.reactions.filter((r) => r.userIds.includes(meId)).map((r) => r.emoji)}
            onPick={(e) => {
              haptics.selection();
              onReact(e);
              onClose();
            }}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {tiles.map((t) => (
              <Pressable
                key={t.key}
                accessibilityRole="button"
                accessibilityLabel={t.label}
                onPress={() => {
                  onClose();
                  t.onPress();
                }}
                style={({ pressed }) => ({ width: '25%', alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 16, backgroundColor: pressed ? colors.surfaceAlt : 'transparent' })}
              >
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: t.destructive ? colors.dangerSoft : colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>{t.icon}</View>
                <AppText variant="caption" tone={t.destructive ? 'danger' : 'secondary'}>
                  {t.label}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </BottomSheet>
  );
}
