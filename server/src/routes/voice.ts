import { Router, type RequestHandler } from 'express';
import multer from 'multer';
import { z } from 'zod';

import { parseInput } from '../lib/validation.js';
import { ApiError } from '../middleware/error-handler.js';
import { getAuth, requireAuth } from '../middleware/require-auth.js';
import { speakText, transcribeSpeech } from '../services/voice-service.js';

/** The app stops recording at 30 s; 5 MB covers that even as uncompressed WAV. */
const MAX_AUDIO_BYTES = 5 * 1024 * 1024;

/** Browsers record WebM/MP4 containers, which may be labelled video/* even for audio only. */
function isAudio(mimeType: string): boolean {
  return mimeType.startsWith('audio/') || mimeType === 'video/webm' || mimeType === 'video/mp4';
}

// Memory storage only: audio is forwarded to Sarvam and then dropped, never written to disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AUDIO_BYTES, files: 1, fields: 0 },
}).single('audio');

/** Runs multer and turns its errors into the API's error shape. */
const receiveAudio: RequestHandler = (req, res, next) => {
  upload(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      next(
        error.code === 'LIMIT_FILE_SIZE'
          ? new ApiError(
              413,
              'PAYLOAD_TOO_LARGE',
              'Recording is too long. Keep it under 30 seconds.',
            )
          : new ApiError(400, 'INVALID_UPLOAD', 'Send one audio file in the "audio" field.'),
      );
      return;
    }
    next(error);
  });
};

const SpeakSchema = z.strictObject({
  // Longest assistant answer is 1,600 characters; bulbul:v3 accepts up to 2,500.
  text: z.string().trim().min(1).max(2_000),
  language: z.enum(['en', 'hi']),
});

export const voiceRouter = Router();

voiceRouter.use(requireAuth);

/** Multipart `audio` file → `{ transcript, language }`. Language is auto-detected. */
voiceRouter.post('/transcribe', receiveAudio, async (req, res) => {
  const { userId } = getAuth(req);
  const file = req.file;
  if (!file || file.size === 0) {
    throw new ApiError(400, 'AUDIO_MISSING', 'Send one audio file in the "audio" field.');
  }
  // Drop parameters such as ";codecs=opus" that browsers add.
  const mimeType = file.mimetype.split(';')[0]?.trim().toLowerCase() ?? '';
  if (!isAudio(mimeType)) {
    throw new ApiError(415, 'UNSUPPORTED_AUDIO', 'That file is not an audio recording.');
  }
  res.json(await transcribeSpeech(userId, file.buffer, mimeType));
});

/** `{ text, language }` → `{ audio (base64), contentType }`. */
voiceRouter.post('/speak', async (req, res) => {
  const { text, language } = parseInput(SpeakSchema, req.body);
  res.json(await speakText(text, language));
});
