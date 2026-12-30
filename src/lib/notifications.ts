/** Phone notifications, shown while VELORA is running (also in the background). */
import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function askToNotify() {
  // The linter can't see this export; TypeScript can.
  // eslint-disable-next-line import/namespace
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('activity', { name: 'Messages and activity', importance: Notifications.AndroidImportance.HIGH });
  await Notifications.requestPermissionsAsync();
}

/** Only when the app is out of sight; on screen the in-app banner does the job. */
export function systemNotify(title: string, body: string) {
  if (AppState.currentState === 'active') return;
  Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: Platform.OS === 'android' ? { channelId: 'activity' } : null }).catch(() => {});
}
