import { z } from 'zod';

import {
  buildAssistantContext,
  type ContextSource,
  type HospitalContext,
} from '../ai/assistant-context.js';
import { formatAnswer } from '../ai/answer-format.js';
import { EMERGENCY_REPLY, FALLBACK_REPLY, NO_PROFILE_REPLY } from '../ai/assistant-messages.js';
import {
  ASSISTANT_OUTPUT_SCHEMA,
  ASSISTANT_SYSTEM_PROMPT,
  buildUserPrompt,
  TOPICS,
} from '../ai/assistant-prompt.js';
import { LlmError } from '../ai/llm.js';
import { llm } from '../ai/provider.js';
import { env } from '../config/env.js';
import { TIME_24H, type PreparedAction } from '../contracts/actions.js';
import { logger } from '../lib/logger.js';
import { checkForEmergency, type EmergencyCategory } from '../safety/emergency-gate.js';
import { prepareMedicineReminder } from './action-service.js';

type Language = 'en' | 'hi';

const MAX_ANSWER_CHARS = 1_600;
/** Context ids such as [hospital:1] or [care-note] that a model sometimes copies into prose. */
const INLINE_SOURCE_ID =
  /\s*\[(?:hospital|medicine|condition):[^\]]*\]|\s*\[(?:care-note|allergies|carepatch|check-ins)\]/g;

const cleanAnswer = (answer: string) =>
  formatAnswer(answer.replace(INLINE_SOURCE_ID, '')).slice(0, MAX_ANSWER_CHARS);
const RETRY_DELAY_MS = 400;
const MIN_RETRY_BUDGET_MS = 4_000;
const TRANSIENT_STATUSES = new Set([429, 500, 502, 503, 504]);

function isTransient(error: unknown): error is LlmError {
  if (!(error instanceof LlmError)) return false;
  return (
    error.failure === 'network' ||
    (error.failure === 'http' && error.status !== undefined && TRANSIENT_STATUSES.has(error.status))
  );
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const ModelOutputSchema = z.object({
  answer: z.string().trim().min(1),
  sourceIds: z.array(z.string()),
  urgent: z.boolean(),
  topic: z.enum(TOPICS),
  proposedReminder: z.object({ medicineId: z.string(), time: z.string() }).nullable(),
});

export type AssistantSource = Pick<ContextSource, 'kind' | 'ref'>;

export type AssistantReply =
  | {
      type: 'emergency';
      emergency: true;
      /** `model_flagged`: the LLM escalated symptoms the phrase list did not catch. */
      category: EmergencyCategory | 'model_flagged';
      text: string;
    }
  | {
      type: 'answer';
      emergency: false;
      text: string;
      topic: (typeof TOPICS)[number];
      sources: AssistantSource[];
    }
  | {
      /** The model proposed an action; nothing happens until the patient confirms it. */
      type: 'action';
      emergency: false;
      text: string;
      topic: (typeof TOPICS)[number];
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

/**
 * Safety hierarchy: the deterministic emergency
 * gate runs first and short-circuits; the model can escalate to an emergency
 * but can never de-escalate one; every model output is validated.
 */
export async function askAssistant(input: {
  userId: string;
  language: Language;
  message: string;
  /** IANA zone for any reminder the model proposes. */
  timezone: string;
  nearbyHospitals?: HospitalContext[];
}): Promise<AssistantReply> {
  const { language, message } = input;
  const log = logger.child({ userId: input.userId, provider: llm.name, model: llm.model });

  const gate = checkForEmergency(message);
  if (gate.emergency) {
    log.info({ outcome: 'emergency_gate', category: gate.category }, 'assistant bypassed');
    return {
      type: 'emergency',
      emergency: true,
      category: gate.category,
      text: EMERGENCY_REPLY[language],
    };
  }

  const context = await buildAssistantContext(input.userId, input.nearbyHospitals);
  if (!context) {
    return {
      type: 'fallback',
      emergency: false,
      reason: 'no_profile',
      text: NO_PROFILE_REPLY[language],
      retryable: false,
    };
  }

  const startedAt = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.ASSISTANT_TIMEOUT_MS);

  const request = {
    system: ASSISTANT_SYSTEM_PROMPT,
    user: buildUserPrompt({ language, context: context.text, message }),
    schemaName: 'assistant_reply',
    schema: ASSISTANT_OUTPUT_SCHEMA,
    maxOutputTokens: 1_536,
    // Low enough for consistent health information, warm enough to sound natural.
    temperature: 0.35,
    signal: controller.signal,
  };

  try {
    let raw: unknown;
    try {
      raw = await llm.generateJson(request);
    } catch (error) {
      // One retry, on the provider's fallback model, for transient trouble
      // (overload, rate limit, network) — only if enough time budget is left.
      const remainingMs = env.ASSISTANT_TIMEOUT_MS - (performance.now() - startedAt);
      if (!isTransient(error) || remainingMs < MIN_RETRY_BUDGET_MS) throw error;
      log.info({ status: error.status }, 'assistant retrying on fallback model');
      await sleep(RETRY_DELAY_MS);
      raw = await llm.generateJson({ ...request, attempt: 1 });
    }

    const parsed = ModelOutputSchema.safeParse(raw);
    if (!parsed.success) throw new LlmError('invalid_output', 'Model output failed validation');
    const output = parsed.data;
    const latencyMs = Math.round(performance.now() - startedAt);

    if (output.urgent) {
      log.warn({ outcome: 'model_flagged_urgent', latencyMs }, 'assistant escalated to emergency');
      return {
        type: 'emergency',
        emergency: true,
        category: 'model_flagged',
        text: EMERGENCY_REPLY[language],
      };
    }

    // Hallucination control: keep only ids that exist in this patient's context.
    const sources = [...new Set(output.sourceIds)]
      .map((id) => context.sources.get(id))
      .filter((source): source is ContextSource => source !== undefined)
      .map(({ kind, ref }) => ({ kind, ref }));

    const action = output.proposedReminder
      ? await prepareProposedReminder(output.proposedReminder, context.sources, {
          userId: input.userId,
          language,
          timezone: input.timezone,
        })
      : null;
    if (output.proposedReminder && !action) {
      log.warn({ outcome: 'invalid_action_proposal' }, 'model proposed an invalid reminder');
    }

    log.info(
      {
        outcome: action ? 'action' : 'answer',
        topic: output.topic,
        sources: sources.length,
        latencyMs,
      },
      'assistant answered',
    );
    if (action) {
      return {
        type: 'action',
        emergency: false,
        text: cleanAnswer(output.answer),
        topic: output.topic,
        sources,
        action,
      };
    }
    return {
      type: 'answer',
      emergency: false,
      text: cleanAnswer(output.answer),
      topic: output.topic,
      sources,
    };
  } catch (error) {
    const failure = error instanceof LlmError ? error.failure : 'unknown';
    const status = error instanceof LlmError ? error.status : undefined;
    log.warn(
      {
        outcome: 'fallback',
        failure,
        status,
        latencyMs: Math.round(performance.now() - startedAt),
      },
      'assistant unavailable',
    );
    return {
      type: 'fallback',
      emergency: false,
      reason: 'unavailable',
      text: FALLBACK_REPLY[language],
      retryable: failure !== 'blocked',
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Turns a model proposal into a prepared (unconfirmed) action — but only if it
 * names a medicine from this patient's own context and a valid time. Anything
 * else is dropped: the model can suggest, never decide.
 */
async function prepareProposedReminder(
  proposal: { medicineId: string; time: string },
  sources: Map<string, ContextSource>,
  options: { userId: string; language: Language; timezone: string },
): Promise<PreparedAction | null> {
  const sourceId = proposal.medicineId.startsWith('medicine:')
    ? proposal.medicineId
    : `medicine:${proposal.medicineId}`;
  const source = sources.get(sourceId);
  if (source?.kind !== 'medicine' || !TIME_24H.test(proposal.time)) return null;

  return prepareMedicineReminder(
    options.userId,
    {
      medicineId: sourceId.slice('medicine:'.length),
      time: proposal.time,
      timezone: options.timezone,
    },
    options.language,
  );
}
