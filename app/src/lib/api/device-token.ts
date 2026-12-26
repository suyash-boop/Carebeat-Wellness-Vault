/**
 * The device token is this install's API credential (created silently on
 * first use; there is no login). Kept in secure storage on native.
 */
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'carebeat.deviceToken';
const isWeb = Platform.OS === 'web';

export function getDeviceToken(): string | null {
  try {
    return isWeb ? localStorage.getItem(KEY) : SecureStore.getItem(KEY);
  } catch {
    return null;
  }
}

export function setDeviceToken(token: string): void {
  if (isWeb) localStorage.setItem(KEY, token);
  else SecureStore.setItem(KEY, token);
}

export async function clearDeviceToken(): Promise<void> {
  if (isWeb) localStorage.removeItem(KEY);
  else await SecureStore.deleteItemAsync(KEY);
}
