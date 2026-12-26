import type { AssistantSource } from '@/features/assistant/assistant-api';
import type { PreparedAction } from '@/features/reminders/reminders-api';

/** One turn of a voice conversation. Kept in memory only, never stored. */
export type ChatMessage =
  | { id: string; role: 'user'; text: string }
  | { id: string; role: 'assistant'; kind: 'answer'; text: string; sources: AssistantSource[] }
  | {
      id: string;
      role: 'assistant';
      kind: 'action';
      text: string;
      sources: AssistantSource[];
      action: PreparedAction;
    }
  | { id: string; role: 'assistant'; kind: 'emergency'; text: string }
  /** `retryQuestion` is set when trying again could help. */
  | { id: string; role: 'assistant'; kind: 'fallback'; text: string; retryQuestion?: string };

export type AssistantMessage = Extract<ChatMessage, { role: 'assistant' }>;
