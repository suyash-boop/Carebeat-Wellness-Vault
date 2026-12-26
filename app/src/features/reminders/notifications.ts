/**
 * Local (on-device) reminder notifications. They work offline in development
 * and store builds. Where they cannot work (the web build, and Expo Go on
 * Android), callers must report that honestly rather than pretend a reminder
 * will fire.
 */
import { isRunningInExpoGo } from 'expo';
import type * as NotificationsModule from 'expo-notifications';
import { Platform } from 'react-native';

const ANDROID_CHANNEL_ID = 'medicine-reminders';

/**
 * Since SDK 53, Expo Go on Android throws as soon as expo-notifications is
 * imported, so the module is only ever loaded where it is supported.
 */
export const notificationsSupported =
  Platform.OS !== 'web' && !(Platform.OS === 'android' && isRunningInExpoGo());

export type PermissionResult = 'granted' | 'denied' | 'unsupported';

let loaded: Promise<typeof NotificationsModule> | null = null;
let initialised = false;

/** Loads the module and sets foreground display + the Android channel, once. */
async function notifications(channelName?: string): Promise<typeof NotificationsModule> {
  loaded ??= import('expo-notifications');
  const Notifications = await loaded;
  if (initialised) return Notifications;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android' && channelName) {
    // Android 8+ requires a channel, and won't show the permission prompt without one.
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: channelName,
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  initialised = true;
  return Notifications;
}

/** Asks only when needed (contextual permissions). */
export async function ensureNotificationPermission(channelName: string): Promise<PermissionResult> {
  if (!notificationsSupported) return 'unsupported';
  const Notifications = await notifications(channelName);

  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return 'granted';
  if (!current.canAskAgain) return 'denied';
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted ? 'granted' : 'denied';
}

/** Schedules a notification every day at `time` ("HH:mm", device local time). */
export async function scheduleDailyNotification(input: {
  time: string;
  title: string;
  body: string;
}): Promise<string> {
  const Notifications = await notifications();
  const [hour = 0, minute = 0] = input.time.split(':').map(Number);
  return Notifications.scheduleNotificationAsync({
    content: { title: input.title, body: input.body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: ANDROID_CHANNEL_ID,
    },
  });
}

export async function cancelNotification(id: string): Promise<void> {
  if (!notificationsSupported) return;
  const Notifications = await notifications();
  await Notifications.cancelScheduledNotificationAsync(id);
}
