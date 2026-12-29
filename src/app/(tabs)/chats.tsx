import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MessageCirclePlus, SearchX, TriangleAlert } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConversationRow, previewOfMessage, useConversationActions } from '@/components/ConversationRow';
import { EmptyState } from '@/components/EmptyState';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { Screen } from '@/components/Screen';
import { SearchBar } from '@/components/SearchBar';
import { StatusRing } from '@/components/StatusRing';
import { MessageCircle } from 'lucide-react-native';
import { conversationTitle, useAppData } from '@/hooks/AppData';
import { useStatusGroups } from '@/hooks/useStatusGroups';
import { useTheme } from '@/theme/ThemeProvider';

function StatusStrip() {
  const router = useRouter();
  const { me } = useAppData();
  const { mine, others } = useStatusGroups();
  if (!me) return null;
  return (
    <View style={{ paddingTop: 4, paddingBottom: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 4 }}>
        <AppText variant="callout" tone="secondary" weight="600">
          Status
        </AppText>
        <Pressable accessibilityRole="button" onPress={() => router.push('/status')} hitSlop={8}>
          <AppText variant="callout" tone="accent">
            See all
          </AppText>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, gap: 4 }}>
        <StatusRing
          name={me.displayName}
          uri={me.avatarUri}
          color={me.avatarColor}
          state={mine.length ? 'seen' : 'none'}
          label="My status"
          showAdd={mine.length === 0}
          onPress={() => (mine.length ? router.push({ pathname: '/status/viewer', params: { authorId: me.id } }) : router.push('/status/create'))}
        />
        {others.map((g) => (
          <StatusRing
            key={g.author.id}
            name={g.author.displayName}
            uri={g.author.avatarUri}
            color={g.author.avatarColor}
            state={g.unseen ? 'unseen' : 'seen'}
            label={g.author.displayName.split(' ')[0]}
            onPress={() => router.push({ pathname: '/status/viewer', params: { authorId: g.author.id } })}
          />
        ))}
      </ScrollView>
    </View>
  );
}

export default function ChatsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { conversations, users, me, ready, error, reload } = useAppData();
  const [query, setQuery] = useState('');
  const { open, sheet } = useConversationActions();

  const direct = useMemo(() => conversations.filter((c) => c.type === 'direct'), [conversations]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return direct;
    return direct.filter((c) => conversationTitle(c, users, me?.id).toLowerCase().includes(q) || previewOfMessage(c.lastMessage).toLowerCase().includes(q));
  }, [direct, query, users, me?.id]);

  const pinned = results.filter((c) => c.pinned);
  const rest = results.filter((c) => !c.pinned);
  const rows = [
    ...(pinned.length ? [{ type: 'header' as const, id: 'h_pinned', label: 'Pinned' }] : []),
    ...pinned.map((c) => ({ type: 'chat' as const, id: c.id, c })),
    ...(pinned.length && rest.length ? [{ type: 'header' as const, id: 'h_all', label: 'Messages' }] : []),
    ...rest.map((c) => ({ type: 'chat' as const, id: c.id, c })),
  ];

  return (
    <Screen edges={['top']}>
      <AppHeader
        title="Chats"
        large
        actions={[{ icon: <MessageCirclePlus size={24} color={colors.text} />, label: 'New conversation', onPress: () => router.push('/new-chat') }]}
      />
      <View style={{ paddingHorizontal: 16, paddingBottom: 6 }}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search" />
      </View>

      {error ? (
        <EmptyState icon={<TriangleAlert size={34} color={colors.danger} />} title="Couldn’t load your chats" message={error} actionLabel="Try again" onAction={reload} />
      ) : !ready ? (
        <LoadingSkeleton />
      ) : direct.length === 0 ? (
        <EmptyState
          icon={<MessageCircle size={36} color={colors.primary} />}
          title="No conversations yet"
          message="Start a conversation with someone in your contacts. Your chats will show up here."
          actionLabel="New conversation"
          onAction={() => router.push('/new-chat')}
        />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.id}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={query ? undefined : <StatusStrip />}
          contentContainerStyle={{ paddingBottom: 16, flexGrow: 1 }}
          ListEmptyComponent={
            <EmptyState icon={<SearchX size={34} color={colors.primary} />} title="No results" message={`Nothing matches “${query}”.`} />
          }
          renderItem={({ item }) =>
            item.type === 'header' ? (
              <AppText variant="callout" tone="secondary" weight="600" style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 2 }}>
                {item.label}
              </AppText>
            ) : (
              <ConversationRow conversation={item.c} onLongPress={open} />
            )
          }
        />
      )}
      {sheet}
    </Screen>
  );
}
