import { Linking } from 'react-native';

/**
 * Honest outcome of opening WhatsApp. It is never a sent message: WhatsApp
 * only fills in the text, the patient still presses Send, and we cannot see
 * whether they did.
 *
 * - `handed_off`: the wa.me link was opened (WhatsApp, or the browser if it is not installed).
 * - `unavailable`: nothing could be opened.
 */
export type WhatsAppResult = 'handed_off' | 'unavailable';

export async function openWhatsApp(phoneE164: string, text: string): Promise<WhatsAppResult> {
  const digits = phoneE164.replace(/\D/g, '');
  if (!digits) return 'unavailable';
  try {
    await Linking.openURL(`https://wa.me/${digits}?text=${encodeURIComponent(text)}`);
    return 'handed_off';
  } catch {
    return 'unavailable';
  }
}
