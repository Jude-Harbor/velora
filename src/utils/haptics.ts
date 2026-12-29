import * as Haptics from 'expo-haptics';

/** Haptics are cosmetic: never let a missing/failed haptic engine break an interaction. */
const run = (fn: () => Promise<void>) => {
  try {
    fn().catch(() => {});
  } catch {
    /* ignore */
  }
};

export const haptics = {
  /** Light tap: sending, crossing a gesture threshold. */
  tap: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Slightly firmer: long-press, starting/locking a recording. */
  press: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** Picker-style tick: reactions, incoming message. */
  selection: () => run(() => Haptics.selectionAsync()),
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
