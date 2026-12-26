import { MEDICINE_SLOTS, slotTime, type MedicineSlot } from '@/features/profile/schema';
import type { Language } from '@/i18n/languages';

const LOCALES: Record<Language, string> = { en: 'en-IN', hi: 'hi-IN' };

/** `"21:00"` → `"9:00 pm"` (or the Hindi equivalent). */
export function formatClockTime(time: string, language: Language): string {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return new Intl.DateTimeFormat(LOCALES[language], {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(2000, 0, 1, hours, minutes));
}

export function formatSlotTime(slot: MedicineSlot, language: Language): string {
  return formatClockTime(slotTime(slot), language);
}

/** ISO timestamp → e.g. "11 Oct 2026, 2:45 pm". */
export function formatDateTime(iso: string, language: Language): string {
  return new Intl.DateTimeFormat(LOCALES[language], {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}

/** Slots in chronological order, regardless of the order they were picked. */
export function sortSlots(slots: readonly MedicineSlot[]): MedicineSlot[] {
  const order = MEDICINE_SLOTS.map((slot) => slot.id);
  return [...slots].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}
