import React, { useState } from 'react';
import { View } from 'react-native';
import { services } from '@/services';
import { normalizeUsername } from '@/utils/validation';
import { Button } from './Button';
import { TextField } from './TextField';

/** Adds someone to contacts by their exact username. */
export function AddByUsername() {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ text: string; ok: boolean } | null>(null);

  const add = async () => {
    const username = normalizeUsername(value);
    if (!username) return;
    setBusy(true);
    setResult(null);
    try {
      const user = await services.profile.addContact(username);
      setValue('');
      setResult({ ok: true, text: `Added ${user.displayName}.` });
    } catch (e) {
      setResult({ ok: false, text: e instanceof Error ? e.message : 'Couldn’t add that person.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 8, gap: 8 }}>
      <TextField
        label="Add someone by username"
        prefix="@"
        value={value}
        onChangeText={setValue}
        placeholder="username"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={20}
        onSubmitEditing={add}
        helper={result?.text}
        helperTone={result ? (result.ok ? 'success' : 'danger') : undefined}
      />
      {value.trim() ? <Button title="Add contact" variant="secondary" onPress={add} loading={busy} /> : null}
    </View>
  );
}
