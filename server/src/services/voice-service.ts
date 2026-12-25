import { db } from '../lib/db.js';
import { logger } from '../lib/logger.js';
import { ApiError } from '../middleware/error-handler.js';
import {
  SarvamError,
  synthesize,
  transcribe,
  type Speech,
  type Transcription,
  type VoiceLanguage,
} from '../voice/sarvam.js';

/**
 * Voice is a convenience layer: every failure maps
 * to an honest, retryable error so the app can fall back to typing or reading.
 * Raw audio is never stored and transcripts are never logged.
 */

const MAX_KEYTERMS = 50;
const MAX_KEYTERM_CHARS = 64;

function toApiError(error: unknown, operation: 'transcribe' | 'speak'): ApiError {
  if (!(error instanceof SarvamError)) throw error;
  logger.warn({ failure: error.failure, status: error.status, operation }, 'voice provider failed');

  if (error.failure === 'not_configured') {
    return new ApiError(503, 'VOICE_UNAVAILABLE', 'Voice is not available right now.');
  }
  if (error.failure === 'timeout') {
    return new ApiError(504, 'VOICE_TIMEOUT', 'Voice took too long. Please try again.', true);
  }
  // A 400/422 from Sarvam means it could not use the audio or text we sent.
  if (error.failure === 'http' && (error.status === 400 || error.status === 422)) {
    const message =
      operation === 'transcribe'
        ? 'That recording could not be understood. Please try again or type instead.'
        : 'This answer could not be read aloud.';
    return new ApiError(422, 'VOICE_REJECTED', message);
  }
  return new ApiError(
    502,
    'VOICE_FAILED',
    'Voice is not working right now. Please try again.',
    true,
  );
}

/** The patient's medicine names, so brand names like "Ecosprin" transcribe correctly. */
async function medicineKeyterms(userId: string): Promise<string[]> {
  const medicines = await db.medicine.findMany({
    where: { active: true, profile: { userId } },
    select: { displayName: true },
    take: MAX_KEYTERMS,
  });
  const names = medicines
    .map(({ displayName }) => displayName.trim())
    .filter((name) => name.length > 0 && name.length <= MAX_KEYTERM_CHARS);
  return [...new Set(names)];
}

export async function transcribeSpeech(
  userId: string,
  audio: Buffer,
  mimeType: string,
): Promise<Transcription> {
  const keyterms = await medicineKeyterms(userId);
  try {
    return await transcribe(audio, mimeType, keyterms);
  } catch (error) {
    throw toApiError(error, 'transcribe');
  }
}

export async function speakText(text: string, language: VoiceLanguage): Promise<Speech> {
  try {
    return await synthesize(text, language);
  } catch (error) {
    throw toApiError(error, 'speak');
  }
}
