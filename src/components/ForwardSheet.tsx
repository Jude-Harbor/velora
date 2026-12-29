import React from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { conversationTitle, otherUser, useAppData } from '@/hooks/AppData';
import { useTheme } from '@/theme/ThemeProvider';
import type { ConversationSummary } from '@/types';
import { AppText } from './AppText';
import { Avatar } from './Avatar';
import { BottomSheet } from './BottomSheet';

interface Props {
  visible: boolean;
  /** Conversation the message came from; excluded from the list. */
  currentId?: string;
  onPick: (c: ConversationSummary, title: string) => void;
  onClose: () => void;
}

export function ForwardSheet({ visible, currentId, onPick, onClose }: Props) {
  const { colors } = useTheme();
  const { conversations, users, me } = useAppData();
  const list = conversations.filter((c) => c.id !== currentId);
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <AppText variant="headline" style={{ paddingHorizontal: 4, marginBottom: 6 }}>
        Forward to
      </AppText>
      <FlatList
        style={{ maxHeight: 380 }}
        data={list}
        keyExtractor={(c) => c.id}
        ListEmptyComponent={
          <AppText tone="secondary" style={{ padding: 16 }}>
            No other conversations yet.
          </AppText>
        }
        renderItem={({ item }) => {
          const title = conversationTitle(item, users, me?.id);
          const other = item.type === 'direct' ? otherUser(item, users, me?.id) : undefined;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Forward to ${title}`}
              onPress={() => {
                onClose();
                onPick(item, title);
              }}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 4, borderRadius: 14, backgroundColor: pressed ? colors.surfaceAlt : 'transparent' })}
            >
              <Avatar name={title} uri={item.type === 'group' ? item.imageUri : other?.avatarUri} color={other?.avatarColor} size={42} group={item.type === 'group'} />
              <View style={{ flex: 1 }}>
                <AppText variant="headline" numberOfLines={1}>
                  {title}
                </AppText>
              </View>
            </Pressable>
          );
        }}
      />
    </BottomSheet>
  );
}
