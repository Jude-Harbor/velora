import { useEffect } from 'react';
import { useIsFocused } from 'expo-router';
import { addScreenshotListener } from 'expo-screen-capture';

/** Calls back when a screenshot is taken while this screen is in front. Android 14 or newer. */
export function useScreenshotAlert(onShot: () => void) {
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    try {
      const subscription = addScreenshotListener(onShot);
      return () => subscription.remove();
    } catch {
      return undefined; // older phones don't report screenshots
    }
  }, [focused, onShot]);
}
