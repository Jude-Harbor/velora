import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Users } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { AddByUsername } from '@/components/AddByUsername';
import { AppText } from '@/components/AppText';
import { ContactPicker } from '@/components/ContactPicker';
import { Screen } from '@/components/Screen';
import { useAppData } from '@/hooks/AppData';
import { services } from '@/services';
import { useTheme } from '@/theme/ThemeProvider';

export default function NewChat() {
  const router = useRouter();
  const { colors } = useTheme();
  const { contacts, settings } = useAppData();
  const available = contacts.filter((c) => !settings?.blockedUserIds.includes(c.id));

  return (
    <Screen>
      <AppHeader title="New conversation" back />
      <ContactPicker
        contacts={available}
        onPick={async (u) => {
          const c = await services.chat.getOrCreateDirect(u.id);
          router.replace({ pathname: '/chat/[id]', params: { id: c.id } });
        }}
        header={
          <View>
          <AddByUsername />
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/new-group')}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: pressed ? colors.surfaceAlt : 'transparent' })}
          >
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Users size={22} color={colors.primary} />
            </View>
            <AppText variant="headline">New group</AppText>
          </Pressable>
          </View>
        }
      />
    </Screen>
  );
}
