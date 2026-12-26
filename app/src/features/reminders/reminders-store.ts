import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { ServerReminder } from '@/features/reminders/reminders-api';
import { secureStorage } from '@/lib/secure-storage';

/** A confirmed reminder plus the id of its on-device notification (if one was scheduled). */
export type LocalReminder = ServerReminder & {
  notificationId: string | null;
};

type RemindersState = {
  reminders: LocalReminder[];
  upsert: (reminder: LocalReminder) => void;
  remove: (id: string) => void;
};

/** Confirmed reminders, kept on the phone so notifications survive restarts and offline use. */
export const useRemindersStore = create<RemindersState>()(
  persist(
    (set) => ({
      reminders: [],
      upsert: (reminder) =>
        set((state) => ({
          reminders: [...state.reminders.filter((item) => item.id !== reminder.id), reminder].sort(
            (a, b) => a.time.localeCompare(b.time),
          ),
        })),
      remove: (id) =>
        set((state) => ({ reminders: state.reminders.filter((item) => item.id !== id) })),
    }),
    {
      name: 'carebeat.reminders',
      version: 1,
      storage: secureStorage,
      partialize: ({ reminders }) => ({ reminders }),
    },
  ),
);
