/**
 * Provider-agnostic LLM interface. Callers never know which vendor answers.
 */

/** JSON Schema in the strict subset both providers accept: every property required, no extras. */
export type JsonSchema = Record<string, unknown>;

export type StructuredRequest = {
  system: string;
  user: string;
  schemaName: string;
  schema: JsonSchema;
  maxOutputTokens: number;
  temperature: number;
  signal: AbortSignal;
  /** 0 for the first try; retries may use the provider's fallback model. */
  attempt?: number;
};

export type LlmProviderName = 'gemini' | 'groq';

export interface LlmProvider {
  readonly name: LlmProviderName;
  readonly model: string;
  /** Returns the parsed JSON object. The caller must still validate its shape. */
  generateJson(request: StructuredRequest): Promise<unknown>;
}

export type LlmFailure =
  | 'timeout' // we aborted the request
  | 'network' // could not reach the provider
  | 'http' // provider returned an error status
  | 'blocked' // provider safety filter refused
  | 'truncated' // ran out of output tokens
  | 'invalid_output'; // response was not the JSON we asked for

export class LlmError extends Error {
  constructor(
    readonly failure: LlmFailure,
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'LlmError';
  }
}

/** Shared fetch wrapper: maps transport problems onto `LlmError`. */
export async function postJson(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  signal: AbortSignal,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal.aborted) throw new LlmError('timeout', 'LLM request timed out');
    throw new LlmError('network', error instanceof Error ? error.message : 'Network error');
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    // Provider error bodies can echo the prompt; keep only the status.
    throw new LlmError('http', `LLM provider returned HTTP ${response.status}`, response.status);
  }
  return payload;
}

export function parseJsonText(text: string | undefined): unknown {
  if (!text) throw new LlmError('invalid_output', 'Empty LLM response');
  try {
    return JSON.parse(text);
  } catch {
    throw new LlmError('invalid_output', 'LLM response was not valid JSON');
  }
}
