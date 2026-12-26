import { Linking, Platform } from 'react-native';

/**
 * Honest outcome of a dial attempt. Opening the dialer is NOT a completed call:
 * the user still has to press "call", and we can never observe whether they did.
 *
 * - `dialer_opened`: the OS accepted the tel: link (native).
 * - `handed_off`: the browser was given the tel: link; we cannot tell whether
 *   the device can actually place calls (web).
 * - `unavailable`: no dialer could be opened.
 */
export type DialResult = 'dialer_opened' | 'handed_off' | 'unavailable';

export async function openDialer(phoneNumber: string): Promise<DialResult> {
  const digits = phoneNumber.replace(/[^\d+]/g, '');
  if (!digits) return 'unavailable';

  try {
    await Linking.openURL(`tel:${digits}`);
    return Platform.OS === 'web' ? 'handed_off' : 'dialer_opened';
  } catch {
    return 'unavailable';
  }
}
