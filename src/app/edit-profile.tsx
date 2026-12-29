import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppHeader } from '@/components/AppHeader';
import { AppText } from '@/components/AppText';
import { AvatarPicker } from '@/components/AvatarPicker';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useAppData } from '@/hooks/AppData';
import { useUsernameAvailability, usernameMessage } from '@/hooks/useUsernameAvailability';
import { services } from '@/services';
import { normalizeUsername } from '@/utils/validation';

export default function EditProfile() {
  const router = useRouter();
  const { me } = useAppData();
  const [name, setName] = useState(me?.displayName ?? '');
  const [username, setUsername] = useState(me?.username ?? '');
  const [about, setAbout] = useState(me?.about ?? '');
  const [avatar, setAvatar] = useState(me?.avatarUri);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const availability = useUsernameAvailability(username);
  const msg = usernameMessage[availability];
  const unchanged = normalizeUsername(username) === me?.username;
  const usernameOk = unchanged || availability === 'available';

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await services.profile.updateMe({ displayName: name.trim(), username: normalizeUsername(username), about: about.trim(), avatarUri: avatar });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t save changes.');
      setSaving(false);
    }
  };

  return (
    <Screen>
      <AppHeader title="Edit profile" back />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, gap: 24 }}>
          <AvatarPicker name={name} uri={avatar} color={me?.avatarColor} onChange={setAvatar} />
          <TextField label="Display name" value={name} onChangeText={setName} maxLength={40} autoCapitalize="words" />
          <TextField
            label="Username"
            prefix="@"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
            helper={unchanged ? 'This is your current username.' : msg?.text}
            helperTone={unchanged ? 'secondary' : msg?.tone}
            right={availability === 'checking' && !unchanged ? <ActivityIndicator size="small" /> : undefined}
          />
          <TextField label="About" value={about} onChangeText={setAbout} maxLength={100} multiline helper={`${about.length}/100`} />
          {error ? <AppText tone="danger">{error}</AppText> : null}
          <View style={{ height: 4 }} />
          <Button title="Save changes" onPress={save} loading={saving} disabled={name.trim().length === 0 || !usernameOk} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
