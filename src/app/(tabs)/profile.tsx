import React from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CircleUser, Pencil, Settings, Sparkles } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { SettingsRow, SettingsSection } from '@/components/SettingsRow';
import { SkeletonBlock } from '@/components/LoadingSkeleton';
import { useAppData } from '@/hooks/AppData';
import { useStatusGroups } from '@/hooks/useStatusGroups';
import { useTheme } from '@/theme/ThemeProvider';

export default function ProfileScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { me } = useAppData();
  const { mine } = useStatusGroups();

  return (
    <Screen edges={['top']}>
      <AppHeader
        title="Profile"
        large
        actions={[{ icon: <Settings size={22} color={colors.text} />, label: 'Settings', onPress: () => router.push('/settings') }]}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {!me ? (
          <View style={{ alignItems: 'center', gap: 12, paddingTop: 24 }}>
            <SkeletonBlock width={112} height={112} radius={56} />
            <SkeletonBlock width={160} height={20} />
            <SkeletonBlock width={100} height={14} />
          </View>
        ) : (
          <View style={{ alignItems: 'center', paddingTop: 12, paddingHorizontal: 24, gap: 6 }}>
            <Avatar name={me.displayName} uri={me.avatarUri} color={me.avatarColor} size={104} />
            <AppText variant="title" style={{ marginTop: 10 }}>
              {me.displayName}
            </AppText>
            <AppText tone="accent" weight="600">
              @{me.username}
            </AppText>
            <AppText tone="secondary" align="center" style={{ marginTop: 4 }}>
              {me.about || 'Add something about yourself'}
            </AppText>
            <Button title="Edit profile" variant="secondary" icon={<Pencil size={17} color={colors.text} />} onPress={() => router.push('/edit-profile')} style={{ marginTop: 16, height: 46 }} />
          </View>
        )}

        <SettingsSection>
          <SettingsRow
            icon={<Sparkles size={20} color={colors.textSecondary} />}
            title="My status"
            subtitle={mine.length ? `${mine.length} active · expires after 24 hours` : 'Share an update that disappears in 24 hours'}
            onPress={() => router.push('/status')}
          />
          <SettingsRow icon={<CircleUser size={20} color={colors.textSecondary} />} title="Account information" onPress={() => router.push('/account')} />
          <SettingsRow icon={<Settings size={20} color={colors.textSecondary} />} title="Settings" onPress={() => router.push('/settings')} last />
        </SettingsSection>
      </ScrollView>
    </Screen>
  );
}
