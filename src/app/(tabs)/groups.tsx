import React, { useMemo, useState } from 'react';
import { FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, SearchX, TriangleAlert, Users } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { ConversationRow, useConversationActions } from '@/components/ConversationRow';
import { EmptyState } from '@/components/EmptyState';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { Screen } from '@/components/Screen';
import { SearchBar } from '@/components/SearchBar';
import { View } from 'react-native';
import { useAppData } from '@/hooks/AppData';
import { useTheme } from '@/theme/ThemeProvider';

export default function GroupsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { conversations, ready, error, reload } = useAppData();
  const [query, setQuery] = useState('');
  const { open, sheet } = useConversationActions();

  const groups = useMemo(() => conversations.filter((c) => c.type === 'group'), [conversations]);
  const q = query.trim().toLowerCase();
  const data = q ? groups.filter((g) => (g.name ?? '').toLowerCase().includes(q)) : groups;
  const sorted = [...data].sort((a, b) => Number(b.pinned) - Number(a.pinned));

  return (
    <Screen edges={['top']}>
      <AppHeader
        title="Groups"
        large
        actions={[{ icon: <Plus size={26} color={colors.text} />, label: 'Create group', onPress: () => router.push('/new-group') }]}
      />
      <View style={{ paddingHorizontal: 16, paddingBottom: 6 }}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search" />
      </View>
      {error ? (
        <EmptyState icon={<TriangleAlert size={34} color={colors.danger} />} title="Couldn’t load groups" message={error} actionLabel="Try again" onAction={reload} />
      ) : !ready ? (
        <LoadingSkeleton rows={4} />
      ) : groups.length === 0 ? (
        <EmptyState icon={<Users size={36} color={colors.primary} />} title="No groups yet" message="Create a group to chat with several people at once." actionLabel="Create group" onAction={() => router.push('/new-group')} />
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 16 }}
          ListEmptyComponent={<EmptyState icon={<SearchX size={34} color={colors.primary} />} title="No results" message={`No groups match “${query}”.`} />}
          renderItem={({ item }) => <ConversationRow conversation={item} onLongPress={open} />}
        />
      )}
      {sheet}
    </Screen>
  );
}
