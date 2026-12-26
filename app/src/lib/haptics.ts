import { impactAsync, ImpactFeedbackStyle, selectionAsync } from 'expo-haptics';
import { Platform } from 'react-native';

/** Haptics are a nicety: never on web, and a failure is silently ignored. */
const supported = Platform.OS === 'ios' || Platform.OS === 'android';

/** A light tick, e.g. switching tabs. */
export function selectionFeedback() {
  if (supported) selectionAsync().catch(() => undefined);
}

/** A firmer tap for primary actions such as the voice button. */
export function impactFeedback() {
  if (supported) impactAsync(ImpactFeedbackStyle.Medium).catch(() => undefined);
}
