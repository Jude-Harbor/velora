import { Platform } from 'react-native';

/**
 * Reanimated's entering/exiting animations don't run in the production web build and can leave
 * content permanently hidden, so they are only applied on native.
 */
export const nativeOnly = <T,>(animation: T): T | undefined => (Platform.OS === 'web' ? undefined : animation);
