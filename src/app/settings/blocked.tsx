import React from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { UserCheck } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { useAppData } from '@/hooks/AppData';
import { services } from '@/services';
import { useTheme } from '@/theme/ThemeProvider';

export default function Blocked() {
  const { colors } = useTheme();
  const { settings, users } = useAppData();
  const blocked = (settings?.blockedUserIds ?? []).map((id) => users[id]).filter(Boolean);
  return (
    <Screen>
      <AppHeader title="Blocked users" back />
      <FlatList
        data={blocked}
        keyExtractor={(u) => u.id}
        contentContainerStyle={{ flexGrow: 1 }}
        ListEmptyComponent={<EmptyState icon={<UserCheck size={34} color={colors.primary} />} title="No blocked users" message="People you block won’t appear in new conversations or statuses." />}
        renderItem={({ item }) => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 10 }}>
            <Avatar name={item.displayName} uri={item.avatarUri} color={item.avatarColor} size={44} />
            <View style={{ flex: 1 }}>
              <AppText variant="headline">{item.displayName}</AppText>
              <AppText variant="caption" tone="secondary">
                @{item.username}
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Unblock ${item.displayName}`}
              onPress={() => services.settings.update({ blockedUserIds: (settings?.blockedUserIds ?? []).filter((b) => b !== item.id) })}
              style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16, backgroundColor: colors.primarySoft }}
            >
              <AppText variant="callout" tone="accent" weight="600">
                Unblock
              </AppText>
            </Pressable>
          </View>
        )}
      />
    </Screen>
  );
}
