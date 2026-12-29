import { useEffect, useState } from 'react';
import { services } from '@/services';
import { normalizeUsername, USERNAME_RE } from '@/utils/validation';

export type UsernameState = 'idle' | 'invalid' | 'checking' | 'available' | 'taken' | 'error';

export function useUsernameAvailability(raw: string): UsernameState {
  const [state, setState] = useState<UsernameState>('idle');
  useEffect(() => {
    const username = normalizeUsername(raw);
    if (!username) return setState('idle');
    if (!USERNAME_RE.test(username)) return setState('invalid');
    setState('checking');
    let active = true;
    const t = setTimeout(() => {
      services.profile
        .isUsernameAvailable(username)
        .then((ok) => active && setState(ok ? 'available' : 'taken'))
        .catch(() => active && setState('error'));
    }, 350);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [raw]);
  return state;
}

export const usernameMessage: Record<UsernameState, { text: string; tone: 'secondary' | 'danger' | 'success' } | null> = {
  idle: { text: '3–20 characters: letters, numbers and underscores.', tone: 'secondary' },
  invalid: { text: 'Start with a letter. Use 3–20 letters, numbers or underscores.', tone: 'danger' },
  checking: { text: 'Checking availability…', tone: 'secondary' },
  available: { text: 'Username is available.', tone: 'success' },
  taken: { text: 'That username is already taken.', tone: 'danger' },
  error: { text: 'Couldn’t check right now. Try again.', tone: 'danger' },
};
