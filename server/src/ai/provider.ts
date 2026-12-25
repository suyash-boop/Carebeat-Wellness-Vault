import { env } from '../config/env.js';
import { GeminiProvider } from './gemini-provider.js';
import { GroqProvider } from './groq-provider.js';
import type { LlmProvider } from './llm.js';

function requireKey(key: string | undefined, name: string): string {
  // Env validation already enforces this; the check keeps the types honest.
  if (!key) throw new Error(`${name} is required for LLM_PROVIDER=${env.LLM_PROVIDER}`);
  return key;
}

/** The provider selected by `LLM_PROVIDER`. */
function createProvider(): LlmProvider {
  switch (env.LLM_PROVIDER) {
    case 'gemini':
      return new GeminiProvider(
        requireKey(env.GEMINI_API_KEY, 'GEMINI_API_KEY'),
        env.GEMINI_MODEL,
        env.GEMINI_FALLBACK_MODEL,
        env.GEMINI_THINKING_LEVEL,
      );
    case 'groq':
      return new GroqProvider(
        requireKey(env.GROQ_API_KEY, 'GROQ_API_KEY'),
        env.GROQ_MODEL,
        env.GROQ_FALLBACK_MODEL,
      );
  }
}

export const llm: LlmProvider = createProvider();
