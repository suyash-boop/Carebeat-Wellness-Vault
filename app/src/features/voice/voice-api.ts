import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import type { Language } from '@/i18n/languages';
import { apiRequest } from '@/lib/api/client';

/** Mirrors `server/src/routes/voice.ts`. */
export type Transcription = {
  transcript: string;
  /** Language Sarvam detected, when the app supports it. */
  language: Language | null;
};

export type Speech = { audio: string; contentType: string };

const VOICE_TIMEOUT_MS = 20_000;

/** Native recordings are AAC in an MP4 container (see `RECORDING_OPTIONS`). */
const NATIVE_AUDIO = { name: 'speech.m4a', type: 'audio/mp4' };

async function audioForm(uri: string): Promise<FormData> {
  const form = new FormData();
  if (Platform.OS === 'web') {
    // The web recorder returns a blob: URL.
    const blob = await (await fetch(uri)).blob();
    form.append('audio', blob, 'speech.webm');
  } else {
    // Expo's fetch (the global fetch since SDK 54) does not support React
    // Native's `{ uri }` file parts. It does send any part that exposes
    // `bytes()`, using its `name` and `type` for the part headers.
    const file = new File(uri);
    const part = { ...NATIVE_AUDIO, bytes: () => file.bytes() };
    form.append('audio', part as unknown as Blob);
  }
  return form;
}

export async function transcribeRecording(uri: string): Promise<Transcription> {
  return apiRequest<Transcription>('/voice/transcribe', {
    method: 'POST',
    body: await audioForm(uri),
    timeoutMs: VOICE_TIMEOUT_MS,
  });
}

export function synthesizeSpeech(text: string, language: Language): Promise<Speech> {
  return apiRequest<Speech>('/voice/speak', {
    method: 'POST',
    body: { text, language },
    timeoutMs: VOICE_TIMEOUT_MS,
  });
}
