import React, { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppHeader } from '@/components/AppHeader';
import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { AvatarPicker } from '@/components/AvatarPicker';
import { Button } from '@/components/Button';
import { ContactPicker } from '@/components/ContactPicker';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useAppData } from '@/hooks/AppData';
import { services } from '@/services';
import type { ID } from '@/types';

export default function NewGroup() {
  const router = useRouter();
  const { contacts, settings } = useAppData();
  const [step, setStep] = useState<'members' | 'details'>('members');
  const [selected, setSelected] = useState<ID[]>([]);
  const [name, setName] = useState('');
  const [imageUri, setImageUri] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const available = contacts.filter((c) => !settings?.blockedUserIds.includes(c.id));

  const create = async () => {
    setSaving(true);
    setError(null);
    try {
      const g = await services.chat.createGroup({ name: name.trim(), memberIds: selected, imageUri });
      router.replace({ pathname: '/chat/[id]', params: { id: g.id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t create the group.');
      setSaving(false);
    }
  };

  if (step === 'members') {
    return (
      <Screen>
        <AppHeader title="Add members" subtitle={selected.length ? `${selected.length} selected` : 'Choose at least one person'} back />
        <ContactPicker contacts={available} selectedIds={selected} onPick={(u) => setSelected((s) => (s.includes(u.id) ? s.filter((x) => x !== u.id) : [...s, u.id]))} />
        <View style={{ padding: 16 }}>
          <Button title="Next" disabled={selected.length === 0} onPress={() => setStep('details')} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader title="New group" back onBack={() => setStep('members')} />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, gap: 24 }}>
          <AvatarPicker name={name || 'Group'} uri={imageUri} onChange={setImageUri} group />
          <TextField label="Group name" value={name} onChangeText={setName} placeholder="e.g. Weekend plans" maxLength={40} autoFocus />
          <View style={{ gap: 10 }}>
            <AppText variant="caption" tone="secondary" weight="600" style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
              {selected.length + 1} members
            </AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
              {selected.map((id) => {
                const u = contacts.find((c) => c.id === id);
                return u ? (
                  <View key={id} style={{ alignItems: 'center', width: 60, gap: 4 }}>
                    <Avatar name={u.displayName} uri={u.avatarUri} color={u.avatarColor} size={44} />
                    <AppText variant="micro" tone="secondary" numberOfLines={1}>
                      {u.displayName.split(' ')[0]}
                    </AppText>
                  </View>
                ) : null;
              })}
            </View>
          </View>
          {error ? <AppText tone="danger">{error}</AppText> : null}
          <Button title="Create group" onPress={create} loading={saving} disabled={name.trim().length === 0} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
