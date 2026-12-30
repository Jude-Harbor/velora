import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ban, Bell, BellOff, MessageCircle, Phone, Pin, Video } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { ConfirmationSheet } from '@/components/ConfirmationSheet';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { SettingsRow, SettingsSection } from '@/components/SettingsRow';
import { otherUser, useAppData, useConversation } from '@/hooks/AppData';
import { services } from '@/services';
import { setNickname } from '@/services/supabase/extras';
import { notify } from '@/utils/notify';
import { useTheme } from '@/theme/ThemeProvider';
import { formatLastSeen } from '@/utils/time';

/** Conversation details for a direct chat. Route param `id` is the conversation id. */
export default function ContactDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { users, me, settings } = useAppData();
  const conversation = useConversation(id);
  const [blocking, setBlocking] = useState(false);
  const [nickname, setName] = useState<string | null>(null);
  const saveName = () => {
    if (nickname === null || !user) return;
    setNickname(user.id, nickname)
      .then(() => setName(null))
      .catch(() => notify('Couldn’t save the name', 'Please try again.'));
  };
  const user = conversation ? otherUser(conversation, users, me?.id) : undefined;

  if (!conversation || !user) {
    return (
      <Screen>
        <AppHeader back />
        <EmptyState icon={<Ban size={34} color={colors.primary} />} title="Contact not found" message="This conversation is no longer available." />
      </Screen>
    );
  }
  const blocked = settings?.blockedUserIds.includes(user.id) ?? false;
  const call = (video: boolean) => router.push({ pathname: '/call/[id]', params: { id: conversation.id, mode: 'outgoing', video: video ? '1' : '0' } });

  return (
    <Screen>
      <AppHeader title="Details" back />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={{ alignItems: 'center', gap: 6, paddingHorizontal: 24, paddingTop: 8 }}>
          <Avatar name={user.displayName} uri={user.avatarUri} color={user.avatarColor} size={104} online={user.online} />
          <AppText variant="title" style={{ marginTop: 8 }}>
            {user.displayName}
          </AppText>
          <AppText tone="accent" weight="600">
            @{user.username}
          </AppText>
          {nickname === null ? (
            <Pressable accessibilityRole="button" onPress={() => setName(user.displayName)} hitSlop={8}>
              <AppText variant="caption" tone="secondary" weight="600">
                Edit name
              </AppText>
            </Pressable>
          ) : (
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', alignSelf: 'stretch' }}>
              <TextInput
                autoFocus
                value={nickname}
                onChangeText={setName}
                onSubmitEditing={saveName}
                maxLength={60}
                placeholder="Leave empty to use their own name"
                placeholderTextColor={colors.textTertiary}
                accessibilityLabel="Contact name"
                style={{ flex: 1, color: colors.text, fontSize: 16, backgroundColor: colors.surfaceAlt, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 }}
              />
              <Button title="Save" onPress={saveName} style={{ height: 40, paddingHorizontal: 14 }} />
            </View>
          )}
          <AppText variant="caption" tone="secondary">
            {user.online ? 'Online' : formatLastSeen(user.lastSeen)}
          </AppText>
          <AppText tone="secondary" align="center" style={{ marginTop: 6 }}>
            {user.about}
          </AppText>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <Button title="Message" variant="secondary" icon={<MessageCircle size={18} color={colors.text} />} onPress={() => router.back()} style={{ height: 44, paddingHorizontal: 16 }} />
            <Button title="Call" variant="secondary" icon={<Phone size={18} color={colors.text} />} onPress={() => call(false)} style={{ height: 44, paddingHorizontal: 16 }} />
            <Button title="Video" variant="secondary" icon={<Video size={18} color={colors.text} />} onPress={() => call(true)} style={{ height: 44, paddingHorizontal: 16 }} />
          </View>
        </View>

        <SettingsSection>
          <SettingsRow
            icon={<Pin size={18} color={colors.primary} />}
            title="Pin conversation"
            toggle={{ value: conversation.pinned, onChange: (v) => services.chat.setPinned(conversation.id, v) }}
          />
          <SettingsRow
            icon={conversation.muted ? <BellOff size={18} color={colors.primary} /> : <Bell size={18} color={colors.primary} />}
            title="Mute notifications"
            toggle={{ value: conversation.muted, onChange: (v) => services.chat.setMuted(conversation.id, v) }}
            last
          />
        </SettingsSection>
        <SettingsSection>
          <SettingsRow
            icon={<Ban size={18} color={colors.danger} />}
            title={blocked ? `Unblock ${user.displayName.split(' ')[0]}` : `Block ${user.displayName.split(' ')[0]}`}
            destructive={!blocked}
            onPress={() => (blocked ? services.settings.update({ blockedUserIds: (settings?.blockedUserIds ?? []).filter((b) => b !== user.id) }) : setBlocking(true))}
            last
          />
        </SettingsSection>
      </ScrollView>
      <ConfirmationSheet
        visible={blocking}
        title={`Block ${user.displayName}?`}
        message="They won’t appear in your new conversation list or statuses. You can unblock them any time in Settings."
        confirmLabel="Block"
        destructive
        onCancel={() => setBlocking(false)}
        onConfirm={() => {
          services.settings.update({ blockedUserIds: [...(settings?.blockedUserIds ?? []), user.id] });
          setBlocking(false);
        }}
      />
    </Screen>
  );
}
