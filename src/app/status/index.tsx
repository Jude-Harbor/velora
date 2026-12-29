import React from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, Sparkles } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { AppText } from '@/components/AppText';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { SettingsRow, SettingsSection } from '@/components/SettingsRow';
import { StatusRing } from '@/components/StatusRing';
import { useAppData } from '@/hooks/AppData';
import { StatusGroup, useStatusGroups } from '@/hooks/useStatusGroups';
import { useTheme } from '@/theme/ThemeProvider';
import { formatConversationTime, statusExpiresIn } from '@/utils/time';

export default function StatusFeed() {
  const router = useRouter();
  const { colors } = useTheme();
  const { me, ready } = useAppData();
  const { mine, others } = useStatusGroups();
  const open = (authorId: string) => router.push({ pathname: '/status/viewer', params: { authorId } });
  const row = (g: StatusGroup, last: boolean) => (
    <SettingsRow
      key={g.author.id}
      title={g.author.displayName}
      subtitle={`${g.items.length} update${g.items.length > 1 ? 's' : ''} · ${formatConversationTime(g.latest)}`}
      onPress={() => open(g.author.id)}
      last={last}
      right={<StatusRing name={g.author.displayName} uri={g.author.avatarUri} color={g.author.avatarColor} size={40} state={g.unseen ? 'unseen' : 'seen'} />}
    />
  );
  const unseen = others.filter((g) => g.unseen);
  const seen = others.filter((g) => !g.unseen);
  const latestMine = mine[mine.length - 1];

  return (
    <Screen>
      <AppHeader title="Status" back actions={[{ icon: <Plus size={24} color={colors.text} />, label: 'New status', onPress: () => router.push('/status/create') }]} />
      <ScrollView contentContainerStyle={{ paddingBottom: 32, flexGrow: 1 }}>
        <SettingsSection>
          <SettingsRow
            title="My status"
            subtitle={latestMine ? `${mine.length} active · ${statusExpiresIn(mine[0].createdAt)}` : 'Tap to add a status update'}
            onPress={() => (mine.length && me ? open(me.id) : router.push('/status/create'))}
            right={me ? <StatusRing name={me.displayName} uri={me.avatarUri} color={me.avatarColor} size={40} state={mine.length ? 'seen' : 'none'} showAdd={!mine.length} /> : undefined}
            last
          />
        </SettingsSection>
        {unseen.length > 0 ? <SettingsSection title="Recent updates">{unseen.map((g, i) => row(g, i === unseen.length - 1))}</SettingsSection> : null}
        {seen.length > 0 ? <SettingsSection title="Viewed updates">{seen.map((g, i) => row(g, i === seen.length - 1))}</SettingsSection> : null}
        {ready && others.length === 0 ? (
          <View style={{ flex: 1, minHeight: 260 }}>
            <EmptyState icon={<Sparkles size={34} color={colors.primary} />} title="No updates right now" message="When your contacts share a status, it will show up here for 24 hours." />
          </View>
        ) : null}
        <AppText variant="caption" tone="tertiary" align="center" style={{ marginTop: 20, paddingHorizontal: 32 }}>
          Statuses disappear 24 hours after they’re posted.
        </AppText>
      </ScrollView>
    </Screen>
  );
}
