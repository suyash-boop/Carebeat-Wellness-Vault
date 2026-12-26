import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { DEMO_PROFILE } from '@/features/profile/demo-profile';
import type {
  Basics,
  ContactDraft,
  EmergencyContact,
  Health,
  Medicine,
  MedicineDraft,
} from '@/features/profile/schema';
import { createId } from '@/lib/id';
import { secureStorage } from '@/lib/secure-storage';

export type ProfileState = {
  basics: Basics | null;
  health: Health;
  careNote: string | undefined;
  medicines: Medicine[];
  contacts: EmergencyContact[];
  /** True when the profile was filled from the fictional demo patient. */
  isDemo: boolean;
};

type ProfileActions = {
  saveBasics: (basics: Basics) => void;
  saveHealth: (health: Health) => void;
  saveCareNote: (careNote: string | undefined) => void;
  addMedicine: (medicine: MedicineDraft) => void;
  removeMedicine: (id: string) => void;
  addContact: (contact: ContactDraft) => void;
  removeContact: (id: string) => void;
  loadDemoProfile: () => void;
};

export const EMPTY_PROFILE: ProfileState = {
  basics: null,
  health: {
    conditions: [],
    heartAttackApproxDate: undefined,
    otherConditions: undefined,
    allergies: undefined,
  },
  careNote: undefined,
  medicines: [],
  contacts: [],
  isDemo: false,
};

export const useProfileStore = create<ProfileState & ProfileActions>()(
  persist(
    (set) => ({
      ...EMPTY_PROFILE,
      saveBasics: (basics) => set({ basics }),
      saveHealth: (health) => set({ health }),
      saveCareNote: (careNote) => set({ careNote }),
      addMedicine: (medicine) =>
        set((state) => ({
          medicines: [...state.medicines, { ...medicine, id: createId('med') }],
        })),
      removeMedicine: (id) =>
        set((state) => ({ medicines: state.medicines.filter((item) => item.id !== id) })),
      addContact: ({ consent: _consent, ...contact }) =>
        set((state) => ({
          contacts: [
            ...state.contacts,
            { ...contact, id: createId('contact'), consentConfirmedAt: new Date().toISOString() },
          ],
        })),
      removeContact: (id) =>
        set((state) => ({ contacts: state.contacts.filter((item) => item.id !== id) })),
      // Keeps any contacts the user already added: demo data never includes real numbers.
      loadDemoProfile: () =>
        set((state) => ({
          ...DEMO_PROFILE,
          medicines: DEMO_PROFILE.medicines.map((medicine) => ({
            ...medicine,
            id: createId('med'),
          })),
          contacts: state.contacts,
          isDemo: true,
        })),
    }),
    {
      name: 'carebeat.profile',
      version: 1,
      storage: secureStorage,
      partialize: ({ basics, health, careNote, medicines, contacts, isDemo }): ProfileState => ({
        basics,
        health,
        careNote,
        medicines,
        contacts,
        isDemo,
      }),
    },
  ),
);
