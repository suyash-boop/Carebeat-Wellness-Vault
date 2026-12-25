import { env } from '../config/env.js';

/**
 * Thin client for Sarvam speech APIs (https://docs.sarvam.ai). Audio and text
 * pass straight through: nothing is stored, and error bodies are dropped
 * because they can echo user content.
 */

const BASE_URL = 'https://api.sarvam.ai';

export type VoiceLanguage = 'en' | 'hi';

const SARVAM_LANGUAGE: Record<VoiceLanguage, string> = { en: 'en-IN', hi: 'hi-IN' };

export type SarvamFailure = 'not_configured' | 'timeout' | 'network' | 'http' | 'invalid_output';

export class SarvamError extends Error {
  constructor(
    readonly failure: SarvamFailure,
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'SarvamError';
  }
}

function apiKey(): string {
  if (!env.SARVAM_API_KEY) throw new SarvamError('not_configured', 'SARVAM_API_KEY is not set');
  return env.SARVAM_API_KEY;
}

async function post(path: string, init: RequestInit): Promise<Record<string, unknown>> {
  const signal = AbortSignal.timeout(env.VOICE_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      method: 'POST',
      headers: { 'api-subscription-key': apiKey(), ...init.headers },
      signal,
    });
  } catch (error) {
    if (error instanceof SarvamError) throw error;
    if (signal.aborted) throw new SarvamError('timeout', `Sarvam ${path} timed out`);
    throw new SarvamError('network', error instanceof Error ? error.message : 'Network error');
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new SarvamError(
      'http',
      `Sarvam ${path} returned HTTP ${response.status}`,
      response.status,
    );
  }
  if (typeof payload !== 'object' || payload === null) {
    throw new SarvamError('invalid_output', `Sarvam ${path} returned no JSON`);
  }
  return payload as Record<string, unknown>;
}

export type Transcription = {
  transcript: string;
  /** Detected language when it is one the app supports, otherwise null. */
  language: VoiceLanguage | null;
};

/**
 * Speech-to-text with automatic language detection, so a patient can switch
 * between Hindi, English and Hinglish without changing a setting.
 * `keyterms` (e.g. the patient's medicine names) bias recognition.
 */
export async function transcribe(
  audio: Buffer,
  mimeType: string,
  keyterms: string[],
): Promise<Transcription> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(audio)], { type: mimeType }), 'speech');
  form.append('model', env.SARVAM_STT_MODEL);
  form.append('language_code', 'unknown');
  // Key terms are only supported by saaras:v4 and later.
  if (keyterms.length > 0 && env.SARVAM_STT_MODEL.startsWith('saaras:v4')) {
    form.append('keyterms', JSON.stringify(keyterms));
  }

  const payload = await post('/speech-to-text', { body: form });
  if (typeof payload.transcript !== 'string') {
    throw new SarvamError('invalid_output', 'Sarvam transcript missing');
  }
  const detected = Object.entries(SARVAM_LANGUAGE).find(
    ([, code]) => code === payload.language_code,
  )?.[0] as VoiceLanguage | undefined;

  return { transcript: payload.transcript.trim(), language: detected ?? null };
}

export type Speech = { audio: string; contentType: 'audio/mpeg' };

/** Text-to-speech. Returns base64 MP3, which is small and plays everywhere. */
export async function synthesize(text: string, language: VoiceLanguage): Promise<Speech> {
  const payload = await post('/text-to-speech', {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      language_code: SARVAM_LANGUAGE[language],
      model: env.SARVAM_TTS_MODEL,
      speaker: env.SARVAM_TTS_SPEAKER,
      pace: env.SARVAM_TTS_PACE,
      output_audio_codec: 'mp3',
    }),
  });
  const audio = Array.isArray(payload.audios) ? payload.audios[0] : undefined;
  if (typeof audio !== 'string' || audio.length === 0) {
    throw new SarvamError('invalid_output', 'Sarvam audio missing');
  }
  return { audio, contentType: 'audio/mpeg' };
}
