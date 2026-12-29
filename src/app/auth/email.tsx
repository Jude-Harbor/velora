import React, { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppHeader } from '@/components/AppHeader';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { services } from '@/services';

const MIN_PASSWORD = 8;

export default function EmailAuth() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState(params.mode === 'signin' ? 'signin' : 'signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const signup = mode === 'signup';
  const valid = /^\S+@\S+\.\S+$/.test(email.trim()) && password.length >= (signup ? MIN_PASSWORD : 1);

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (signup) {
        const { needsConfirmation } = await services.auth.signUp(email.trim(), password);
        if (needsConfirmation) {
          setMode('signin');
          setNotice('Check your email and tap the confirmation link, then sign in here.');
          return;
        }
        router.replace('/auth/profile-setup');
      } else {
        const { isNewUser } = await services.auth.signIn(email.trim(), password);
        if (isNewUser) router.replace('/auth/profile-setup');
        else {
          await services.auth.completeSignIn();
          router.replace('/(tabs)/chats');
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <AppHeader back />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, gap: 20, flexGrow: 1 }}>
          <View style={{ gap: 8 }}>
            <AppText variant="title">{signup ? 'Create your account' : 'Welcome back'}</AppText>
            <AppText tone="secondary">{signup ? 'Use your email and choose a password.' : 'Sign in with your email and password.'}</AppText>
          </View>
          <TextField label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
          <TextField
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete={signup ? 'new-password' : 'current-password'}
            helper={signup ? `At least ${MIN_PASSWORD} characters.` : undefined}
            onSubmitEditing={submit}
          />
          {notice ? <AppText variant="callout">{notice}</AppText> : null}
          {error ? (
            <AppText variant="callout" tone="danger">
              {error}
            </AppText>
          ) : null}
          <View style={{ flex: 1 }} />
          <Button title={signup ? 'Create account' : 'Sign in'} onPress={submit} loading={busy} disabled={!valid} />
          <Button
            title={signup ? 'I already have an account' : 'Create a new account'}
            variant="ghost"
            onPress={() => {
              setMode(signup ? 'signin' : 'signup');
              setError(null);
            }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
