import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Bell, BellOff, Crown, LogOut, MoreHorizontal, Pencil, Pin, ShieldCheck, ShieldOff, UserMinus, UserPlus, Users } from 'lucide-react-native';
import { ActionSheet } from '@/components/ActionSheet';
import { AppHeader } from '@/components/AppHeader';
import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { AvatarPicker } from '@/components/AvatarPicker';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { ConfirmationSheet } from '@/components/ConfirmationSheet';
import { ContactPicker } from '@/components/ContactPicker';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { SettingsRow, SettingsSection } from '@/components/SettingsRow';
import { TextField } from '@/components/TextField';
import { useAppData, useConversation } from '@/hooks/AppData';
import { services } from '@/services';
import { useTheme } from '@/theme/ThemeProvider';
import type { ID } from '@/types';

export default function GroupInfo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { users, me, contacts } = useAppData();
  const group = useConversation(id);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [adding, setAdding] = useState(false);
  const [toAdd, setToAdd] = useState<ID[]>([]);
  const [memberMenu, setMemberMenu] = useState<ID | null>(null);
  const [removing, setRemoving] = useState<ID | null>(null);
  const [leaving, setLeaving] = useState(false);

  if (!group || group.type !== 'group' || !me) {
    return (
      <Screen>
        <AppHeader back />
        <EmptyState icon={<Users size={34} color={colors.primary} />} title="Group not found" message="This group is no longer available." actionLabel="Back to groups" onAction={() => router.replace('/(tabs)/groups')} />
      </Screen>
    );
  }

  const isAdmin = group.adminIds.includes(me.id);
  const members = group.memberIds.map((m) => users[m]).filter(Boolean).sort((a, b) => Number(group.adminIds.includes(b.id)) - Number(group.adminIds.includes(a.id)));
  const menuUser = memberMenu ? users[memberMenu] : undefined;
  const menuIsAdmin = memberMenu ? group.adminIds.includes(memberMenu) : false;
  const removeUser = removing ? users[removing] : undefined;

  return (
    <Screen>
      <AppHeader
        title="Group info"
        back
        actions={isAdmin ? [{ icon: <Pencil size={20} color={colors.text} />, label: 'Edit group', onPress: () => { setDraftName(group.name ?? ''); setDraftDesc(group.description ?? ''); setEditing(true); } }] : []}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={{ alignItems: 'center', gap: 6, paddingHorizontal: 24, paddingTop: 8 }}>
          <Avatar name={group.name ?? 'Group'} uri={group.imageUri} size={104} group />
          <AppText variant="title" style={{ marginTop: 8 }} align="center">
            {group.name}
          </AppText>
          <AppText variant="caption" tone="secondary">
            Group · {group.memberIds.length} members
          </AppText>
          {group.description ? (
            <AppText tone="secondary" align="center" style={{ marginTop: 6 }}>
              {group.description}
            </AppText>
          ) : null}
        </View>

        <SettingsSection>
          <SettingsRow icon={<Pin size={18} color={colors.primary} />} title="Pin conversation" toggle={{ value: group.pinned, onChange: (v) => services.chat.setPinned(group.id, v) }} />
          <SettingsRow
            icon={group.muted ? <BellOff size={18} color={colors.primary} /> : <Bell size={18} color={colors.primary} />}
            title="Mute notifications"
            toggle={{ value: group.muted, onChange: (v) => services.chat.setMuted(group.id, v) }}
            last
          />
        </SettingsSection>

        <SettingsSection title={`Members · ${members.length}`}>
          {isAdmin ? (
            <SettingsRow icon={<UserPlus size={18} color={colors.primary} />} title="Add members" onPress={() => { setToAdd([]); setAdding(true); }} />
          ) : null}
          {members.map((u, i) => {
            const admin = group.adminIds.includes(u.id);
            const self = u.id === me.id;
            return (
              <View key={u.id} style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingVertical: 10, gap: 14, borderBottomWidth: i === members.length - 1 ? 0 : 1, borderBottomColor: colors.border }}>
                <Avatar name={u.displayName} uri={u.avatarUri} color={u.avatarColor} size={42} online={u.online} />
                <View style={{ flex: 1 }}>
                  <AppText variant="headline" numberOfLines={1}>
                    {self ? 'You' : u.displayName}
                  </AppText>
                  <AppText variant="caption" tone="secondary" numberOfLines={1}>
                    @{u.username}
                  </AppText>
                </View>
                {admin ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primarySoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 }}>
                    <Crown size={12} color={colors.primary} />
                    <AppText variant="micro" tone="accent">
                      Admin
                    </AppText>
                  </View>
                ) : null}
                {isAdmin && !self ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Manage ${u.displayName}`} onPress={() => setMemberMenu(u.id)} hitSlop={8} style={{ paddingHorizontal: 14 }}>
                    <MoreHorizontal size={20} color={colors.textSecondary} />
                  </Pressable>
                ) : (
                  <View style={{ width: 14 }} />
                )}
              </View>
            );
          })}
        </SettingsSection>

        <SettingsSection>
          <SettingsRow icon={<LogOut size={18} color={colors.danger} />} title="Leave group" destructive onPress={() => setLeaving(true)} last />
        </SettingsSection>
      </ScrollView>

      <BottomSheet visible={editing} onClose={() => setEditing(false)}>
        <View style={{ gap: 16, paddingBottom: 8 }}>
          <AppText variant="headline">Edit group</AppText>
          <View style={{ alignItems: 'center' }}>
            <AvatarPicker name={group.name ?? 'Group'} uri={group.imageUri} size={84} group onChange={(uri) => services.chat.updateGroup(group.id, { imageUri: uri })} />
          </View>
          <TextField label="Group name" value={draftName} onChangeText={setDraftName} maxLength={40} />
          <TextField label="Description" value={draftDesc} onChangeText={setDraftDesc} maxLength={120} multiline />
          <Button
            title="Save"
            disabled={draftName.trim().length === 0}
            onPress={() => {
              services.chat.updateGroup(group.id, { name: draftName.trim(), description: draftDesc.trim() });
              setEditing(false);
            }}
          />
        </View>
      </BottomSheet>

      <BottomSheet visible={adding} onClose={() => setAdding(false)}>
        <AppText variant="headline" style={{ paddingHorizontal: 4, marginBottom: 6 }}>
          Add members
        </AppText>
        <View style={{ height: 420 }}>
          <ContactPicker
            contacts={contacts}
            selectedIds={toAdd}
            disabledIds={group.memberIds}
            onPick={(u) => setToAdd((s) => (s.includes(u.id) ? s.filter((x) => x !== u.id) : [...s, u.id]))}
          />
        </View>
        <Button
          title={toAdd.length ? `Add ${toAdd.length}` : 'Add'}
          disabled={toAdd.length === 0}
          onPress={() => {
            services.chat.addMembers(group.id, toAdd);
            setAdding(false);
          }}
        />
      </BottomSheet>

      <ActionSheet
        visible={!!memberMenu}
        onClose={() => setMemberMenu(null)}
        title={menuUser?.displayName}
        actions={
          menuUser
            ? [
                {
                  key: 'admin',
                  label: menuIsAdmin ? 'Remove as admin' : 'Make admin',
                  icon: menuIsAdmin ? <ShieldOff size={22} color={colors.text} /> : <ShieldCheck size={22} color={colors.text} />,
                  onPress: () => services.chat.setAdmin(group.id, menuUser.id, !menuIsAdmin),
                },
                { key: 'remove', label: 'Remove from group', destructive: true, icon: <UserMinus size={22} color={colors.danger} />, onPress: () => setRemoving(menuUser.id) },
              ]
            : []
        }
      />
      <ConfirmationSheet
        visible={!!removing}
        title={`Remove ${removeUser?.displayName ?? 'member'}?`}
        message="They will no longer see new messages in this group."
        confirmLabel="Remove"
        destructive
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) services.chat.removeMember(group.id, removing);
          setRemoving(null);
        }}
      />
      <ConfirmationSheet
        visible={leaving}
        title="Leave this group?"
        message="You’ll stop receiving messages and the conversation will be removed from your list."
        confirmLabel="Leave group"
        destructive
        onCancel={() => setLeaving(false)}
        onConfirm={async () => {
          setLeaving(false);
          await services.chat.leaveGroup(group.id);
          router.dismissAll();
          router.replace('/(tabs)/groups');
        }}
      />
    </Screen>
  );
}
