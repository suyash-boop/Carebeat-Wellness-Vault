import { getCalendars } from 'expo-localization';

import { hospitalsForAssistant, useHospitalsStore } from '@/features/hospitals/hospitals-store';
import type { PreparedAction } from '@/features/reminders/reminders-api';
import type { Language } from '@/i18n/languages';
import { apiRequest } from '@/lib/api/client';

/** Mirrors `AssistantReply` in server/src/services/assistant-service.ts. */
export type AssistantSource = {
  kind:
    | 'care_note'
    | 'medicine'
    | 'condition'
    | 'allergies'
    | 'hospital'
    | 'carepatch'
    | 'heart_report'
    | 'check_ins';
  /** Medicine name, condition code or hospital name; empty for care notes and allergies. */
  ref: string;
};

export type AssistantReply =
  | { type: 'emergency'; emergency: true; category: string; text: string }
  | { type: 'answer'; emergency: false; text: string; topic: string; sources: AssistantSource[] }
  | {
      /** A proposed action. Nothing has happened until the patient confirms it. */
      type: 'action';
      emergency: false;
      text: string;
      topic: string;
      sources: AssistantSource[];
      action: PreparedAction;
    }
  | {
      type: 'fallback';
      emergency: false;
      reason: 'no_profile' | 'unavailable';
      text: string;
      retryable: boolean;
    };

/** The model can take a few seconds; allow more than the default request timeout. */
const ASSISTANT_TIMEOUT_MS = 25_000;
const FALLBACK_TIME_ZONE = 'Asia/Kolkata';

export function askAssistant(transcript: string, language: Language): Promise<AssistantReply> {
  return apiRequest<AssistantReply>('/assistant', {
    method: 'POST',
    body: {
      language,
      transcript,
      // Reminders the assistant proposes are set in the phone's own time zone.
      timezone: getCalendars()[0]?.timeZone ?? FALLBACK_TIME_ZONE,
      // The last hospital search on this phone, so questions like "nearest hospital?" work.
      nearbyHospitals: hospitalsForAssistant(useHospitalsStore.getState().saved),
    },
    timeoutMs: ASSISTANT_TIMEOUT_MS,
  });
}
