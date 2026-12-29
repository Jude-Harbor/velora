import * as SecureStore from 'expo-secure-store';

/**
 * Small key/value wrapper for non-secret app state (theme, session flag, cached profile).
 *
 * IMPORTANT: Cryptographic private keys and passwords must never be written here. When
 * Signal Protocol support lands, key material belongs in the Android Keystore / iOS Keychain
 * through a dedicated key-store module, and message data in an encrypted database.
 */
export const storage = {
  async get(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      /* storage unavailable: preference simply won't persist */
    }
  },
  async remove(key: string): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      /* ignore */
    }
  },
};
