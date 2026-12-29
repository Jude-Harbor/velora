import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/AppText';
import { AvatarPicker } from '@/components/AvatarPicker';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useUsernameAvailability, usernameMessage } from '@/hooks/useUsernameAvailability';
import { services } from '@/services';
import { normalizeUsername } from '@/utils/validation';

export default function ProfileSetup() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [avatar, setAvatar] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const availability = useUsernameAvailability(username);
  const msg = usernameMessage[availability];
  const canContinue = name.trim().length > 0 && availability === 'available';

  const finish = async () => {
    setSaving(true);
    setError(null);
    try {
      await services.profile.updateMe({ displayName: name.trim(), username: normalizeUsername(username), avatarUri: avatar });
      await services.auth.completeSignIn();
      router.replace('/(tabs)/chats');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t save your profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, gap: 28, flexGrow: 1 }}>
          <View style={{ gap: 8, marginTop: 16 }}>
            <AppText variant="title">Set up your profile</AppText>
            <AppText tone="secondary">This is how people will see you on VELORA.</AppText>
          </View>
          <AvatarPicker name={name} uri={avatar} onChange={setAvatar} />
          <View style={{ gap: 16 }}>
            <TextField label="Display name" value={name} onChangeText={setName} placeholder="Your name" maxLength={40} autoCapitalize="words" />
            <TextField
              label="Username"
              prefix="@"
              value={username}
              onChangeText={setUsername}
              placeholder="username"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={20}
              helper={msg?.text}
              helperTone={msg?.tone}
              right={availability === 'checking' ? <ActivityIndicator size="small" /> : undefined}
            />
          </View>
          <View style={{ flex: 1 }} />
          {error ? (
            <AppText tone="danger" variant="callout">
              {error}
            </AppText>
          ) : null}
          <Button title="Continue" onPress={finish} loading={saving} disabled={!canContinue} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
