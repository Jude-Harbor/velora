import { useEffect } from 'react';
import { AppState } from 'react-native';
import { seasonalIconFor } from '@/utils/seasonalIcon';

type IconModule = {
  setAppIcon: (name: string | null) => Promise<string | false>;
  getAppIcon: () => Promise<string>;
};

/** The native module is missing in Expo Go and on web, so load it defensively. */
function loadIconModule(): IconModule | null {
  try {
    return require('@howincodes/expo-dynamic-app-icon') as IconModule;
  } catch {
    return null;
  }
}

/**
 * Keeps the launcher icon in sync with the date. Runs on launch and whenever the app returns to the
 * foreground. Android applies the change shortly after the app goes to the background, and an icon
 * can only change while the app has run, so the switch back on 1 January happens the first time the
 * app is opened on or after that day.
 */
export function useSeasonalIcon() {
  useEffect(() => {
    const mod = loadIconModule();
    if (!mod) return;
    let busy = false;
    const sync = async () => {
      if (busy) return;
      busy = true;
      try {
        const wanted = seasonalIconFor();
        const current = await mod.getAppIcon();
        const currentName = current === 'DEFAULT' ? null : current;
        if (currentName !== wanted) await mod.setAppIcon(wanted);
      } catch {
        /* icon switching is cosmetic: never break the app over it */
      } finally {
        busy = false;
      }
    };
    sync();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && sync());
    return () => sub.remove();
  }, []);
}
