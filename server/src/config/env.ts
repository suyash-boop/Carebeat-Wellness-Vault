import { z } from 'zod';

// Load .env if present (Node >= 21). Real deployments inject env vars directly.
try {
  process.loadEnvFile();
} catch {
  // no .env file — rely on the process environment
}

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    // Comma-separated list of allowed origins for the Expo web build / dev server.
    CORS_ORIGINS: z
      .string()
      .default('http://localhost:8081')
      .transform((value) =>
        value
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean),
      ),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    VALKEY_URL: z.url({ protocol: /^rediss?$/ }),
    FIELD_ENCRYPTION_KEY: z
      .base64()
      .transform((value) => Buffer.from(value, 'base64'))
      .refine((key) => key.length === 32, 'Must be 32 bytes (base64-encoded)'),

    // --- Assistant LLM: switch providers with LLM_PROVIDER, no code changes ---
    LLM_PROVIDER: z.enum(['gemini', 'groq']).default('gemini'),
    GEMINI_API_KEY: z.string().min(1).optional(),
    GEMINI_MODEL: z.string().min(1).default('gemini-3.5-flash'),
    /** Used for the retry when the primary model is overloaded. */
    GEMINI_FALLBACK_MODEL: z.string().min(1).default('gemini-3.5-flash-lite'),
    /** Higher levels are far slower (tens of seconds); keep minimal for a chat UI. */
    GEMINI_THINKING_LEVEL: z.enum(['minimal', 'low', 'medium', 'high']).default('minimal'),
    GROQ_API_KEY: z.string().min(1).optional(),
    GROQ_MODEL: z.string().min(1).default('openai/gpt-oss-120b'),
    GROQ_FALLBACK_MODEL: z.string().min(1).default('openai/gpt-oss-20b'),
    ASSISTANT_TIMEOUT_MS: z.coerce.number().int().min(1_000).max(60_000).default(15_000),

    // --- Voice (Sarvam). Optional: without a key, voice endpoints answer 503 and the app falls back to typing ---
    SARVAM_API_KEY: z.string().min(1).optional(),
    SARVAM_STT_MODEL: z.string().min(1).default('saaras:v4'),
    SARVAM_TTS_MODEL: z.string().min(1).default('bulbul:v3'),
    SARVAM_TTS_SPEAKER: z.string().min(1).default('shubh'),
    /** Slightly slower than normal speech is easier to follow for older patients. */
    SARVAM_TTS_PACE: z.coerce.number().min(0.5).max(2).default(0.9),
    VOICE_TIMEOUT_MS: z.coerce.number().int().min(1_000).max(60_000).default(15_000),

    // --- Nearby hospitals (OpenStreetMap Nominatim: free, no key) ---
    NOMINATIM_URL: z.url().default('https://nominatim.openstreetmap.org'),
    /** Nominatim's usage policy requires an identifying User-Agent. */
    PLACES_USER_AGENT: z.string().min(1).default('CareBeat/1.0 (hackathon demo)'),
    PLACES_TIMEOUT_MS: z.coerce.number().int().min(1_000).max(30_000).default(8_000),
  })
  .superRefine((value, ctx) => {
    // Only the selected provider's key is required.
    const keyName = value.LLM_PROVIDER === 'gemini' ? 'GEMINI_API_KEY' : 'GROQ_API_KEY';
    if (!value[keyName]) {
      ctx.addIssue({
        code: 'custom',
        path: [keyName],
        message: `Required when LLM_PROVIDER=${value.LLM_PROVIDER}`,
      });
    }
  });

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  // The logger depends on env, so report config errors directly. Only field
  // names and messages are printed — never the values, which may be secrets.
  console.error('Invalid environment configuration:', z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
export const isProduction = env.NODE_ENV === 'production';
