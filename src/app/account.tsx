import React from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AtSign, Mail, Smartphone, User } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { Screen } from '@/components/Screen';
import { SettingsRow, SettingsSection } from '@/components/SettingsRow';
import { useAppData } from '@/hooks/AppData';
import { useTheme } from '@/theme/ThemeProvider';

export default function Account() {
  const router = useRouter();
  const { colors } = useTheme();
  const { me } = useAppData();
  if (!me) return null;
  const icon = (I: typeof User) => <I size={18} color={colors.primary} />;
  return (
    <Screen>
      <AppHeader title="Account information" back />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={{ alignItems: 'center', paddingTop: 8 }}>
          <Avatar name={me.displayName} uri={me.avatarUri} color={me.avatarColor} size={88} />
        </View>
        <SettingsSection footer="Your email is used to sign in. Changing it isn’t available yet.">
          <SettingsRow icon={icon(User)} title="Display name" value={me.displayName} onPress={() => router.push('/edit-profile')} />
          <SettingsRow icon={icon(AtSign)} title="Username" value={`@${me.username}`} onPress={() => router.push('/edit-profile')} />
          <SettingsRow icon={icon(Mail)} title="Email" value={me.email} />
          <SettingsRow icon={icon(Smartphone)} title="Linked devices" onPress={() => router.push('/settings/devices')} last />
        </SettingsSection>
        <AppText variant="caption" tone="tertiary" align="center" style={{ marginTop: 20 }}>
          About: {me.about || '—'}
        </AppText>
      </ScrollView>
    </Screen>
  );
}
