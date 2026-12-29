import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Check, SearchX } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import type { ID, User } from '@/types';
import { Avatar } from './Avatar';
import { AppText } from './AppText';
import { EmptyState } from './EmptyState';
import { SearchBar } from './SearchBar';

interface Props {
  contacts: User[];
  /** Pass selectedIds for multi-select; omit for tap-to-choose. */
  selectedIds?: ID[];
  disabledIds?: ID[];
  disabledLabel?: string;
  onPick: (user: User) => void;
  header?: React.ReactElement | null;
}

export function ContactPicker({ contacts, selectedIds, disabledIds = [], disabledLabel = 'Already added', onPick, header }: Props) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const multi = !!selectedIds;

  const data = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...contacts]
      .filter((c) => !q || c.displayName.toLowerCase().includes(q) || c.username.includes(q))
      .sort((a, b) => a.displayName.localeCompare(b.displayName));
  }, [contacts, query]);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search contacts" />
      </View>
      <FlatList
        data={data}
        keyExtractor={(u) => u.id}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={header ?? undefined}
        ListEmptyComponent={<EmptyState icon={<SearchX size={34} color={colors.primary} />} title="No contacts found" message="Try a different name or username." />}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
        renderItem={({ item }) => {
          const selected = selectedIds?.includes(item.id);
          const disabled = disabledIds.includes(item.id);
          return (
            <Pressable
              accessibilityRole={multi ? 'checkbox' : 'button'}
              accessibilityState={{ checked: !!selected, disabled }}
              disabled={disabled}
              onPress={() => onPick(item)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                paddingHorizontal: 16,
                paddingVertical: 10,
                opacity: disabled ? 0.5 : 1,
                backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
              })}
            >
              <Avatar name={item.displayName} uri={item.avatarUri} color={item.avatarColor} size={44} online={item.online} />
              <View style={{ flex: 1 }}>
                <AppText variant="headline" numberOfLines={1}>
                  {item.displayName}
                </AppText>
                <AppText variant="caption" tone="secondary" numberOfLines={1}>
                  {disabled ? disabledLabel : `@${item.username}`}
                </AppText>
              </View>
              {multi && !disabled ? (
                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    borderWidth: selected ? 0 : 1.5,
                    borderColor: colors.textTertiary,
                    backgroundColor: selected ? colors.primary : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {selected ? <Check size={15} color={colors.onPrimary} strokeWidth={3} /> : null}
                </View>
              ) : null}
            </Pressable>
          );
        }}
      />
    </View>
  );
}
