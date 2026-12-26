import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEV_API_PORT = 4000;

/**
 * Where the CareBeat API lives:
 * 1. `EXPO_PUBLIC_API_URL` if set (staging / production builds).
 * 2. In development, the same machine that serves the Expo bundle, so a phone
 *    running Expo Go on the same Wi-Fi reaches the local API automatically.
 * 3. Otherwise `null`: the app works offline-only and never pretends to sync.
 */
function resolveApiBaseUrl(): string | null {
  const explicit = process.env.EXPO_PUBLIC_API_URL;
  if (explicit) return explicit.replace(/\/+$/, '');
  if (!__DEV__) return null;

  if (Platform.OS === 'web') {
    return typeof window === 'undefined'
      ? null
      : `${window.location.protocol}//${window.location.hostname}:${DEV_API_PORT}/api/v1`;
  }

  const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
  return devHost ? `http://${devHost}:${DEV_API_PORT}/api/v1` : null;
}

export const API_BASE_URL = resolveApiBaseUrl();
