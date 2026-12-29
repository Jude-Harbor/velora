import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import type { Reaction } from '@/types';
import { AppText } from './AppText';

export const REACTION_EMOJIS = ['❤️', '😂', '😮', '😢', '👍', '👎'];

export function MessageReaction({ reaction, mine, onPress }: { reaction: Reaction; mine: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${reaction.emoji} ${reaction.userIds.length}`}
      onPress={onPress}
      hitSlop={6}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        paddingHorizontal: 7,
        height: 26,
        borderRadius: 13,
        backgroundColor: mine ? colors.primarySoft : colors.surface,
        // A background-coloured ring cuts the badge cleanly out of the bubble it overlaps.
        borderWidth: 2,
        borderColor: colors.background,
      }}
    >
      <AppText style={{ fontSize: 13, lineHeight: 17 }}>{reaction.emoji}</AppText>
      {reaction.userIds.length > 1 ? (
        <AppText variant="micro" tone="secondary">
          {reaction.userIds.length}
        </AppText>
      ) : null}
    </Pressable>
  );
}

export function ReactionPicker({ onPick, selected }: { onPick: (emoji: string) => void; selected?: string[] }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.surfaceAlt, borderRadius: 28, padding: 6 }}>
      {REACTION_EMOJIS.map((e) => (
        <Pressable
          key={e}
          accessibilityRole="button"
          accessibilityLabel={`React ${e}`}
          onPress={() => onPick(e)}
          style={({ pressed }) => ({
            width: 46,
            height: 46,
            borderRadius: 23,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: selected?.includes(e) ? colors.primarySoft : pressed ? colors.border : 'transparent',
          })}
        >
          <AppText style={{ fontSize: 26, lineHeight: 32 }}>{e}</AppText>
        </Pressable>
      ))}
    </View>
  );
}
