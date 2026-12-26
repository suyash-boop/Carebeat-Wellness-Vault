/**
 * Persistent storage for personal health data (profile, medicines, contacts).
 *
 * - Native: iOS Keychain / Android Keystore via expo-secure-store (synchronous
 *   API, so state is available on first render).
 * - Web: browser localStorage. The web build is a demo surface and must only
 *   ever hold fictional data.
 */
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { createJSONStorage, type StateStorage } from 'zustand/middleware';

const nativeSecureStorage: StateStorage = {
  getItem: (key) => SecureStore.getItem(key),
  setItem: (key, value) => SecureStore.setItem(key, value),
  removeItem: (key) => SecureStore.deleteItemAsync(key),
};

export const secureStorage = createJSONStorage(() =>
  Platform.OS === 'web' ? localStorage : nativeSecureStorage,
);
