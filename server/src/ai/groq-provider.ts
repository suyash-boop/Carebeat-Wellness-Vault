import {
  LlmError,
  parseJsonText,
  postJson,
  type LlmProvider,
  type StructuredRequest,
} from './llm.js';

const URL = 'https://api.groq.com/openai/v1/chat/completions';

type GroqResponse = {
  choices?: { finish_reason?: string; message?: { content?: string | null } }[];
};

/**
 * Groq via its OpenAI-compatible Chat Completions API, using strict
 * JSON-schema structured outputs (supported by the gpt-oss models).
 */
export class GroqProvider implements LlmProvider {
  readonly name = 'groq' as const;

  constructor(
    private readonly apiKey: string,
    readonly model: string,
    private readonly fallbackModel: string,
  ) {}

  async generateJson(request: StructuredRequest): Promise<unknown> {
    const model = request.attempt ? this.fallbackModel : this.model;
    const isReasoningModel = model.startsWith('openai/gpt-oss');

    const payload = (await postJson(
      URL,
      { Authorization: `Bearer ${this.apiKey}` },
      {
        model,
        messages: [
          { role: 'system', content: request.system },
          { role: 'user', content: request.user },
        ],
        temperature: request.temperature,
        max_completion_tokens: request.maxOutputTokens,
        // Keep latency chat-friendly on reasoning models.
        ...(isReasoningModel && { reasoning_effort: 'low' }),
        response_format: {
          type: 'json_schema',
          json_schema: { name: request.schemaName, strict: true, schema: request.schema },
        },
      },
      request.signal,
    )) as GroqResponse;

    const choice = payload.choices?.[0];
    if (choice?.finish_reason === 'length') {
      throw new LlmError('truncated', 'Groq ran out of output tokens');
    }
    if (choice?.finish_reason === 'content_filter') {
      throw new LlmError('blocked', 'Groq content filter stopped the response');
    }
    return parseJsonText(choice?.message?.content ?? undefined);
  }
}
