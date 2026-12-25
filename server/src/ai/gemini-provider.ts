import {
  LlmError,
  parseJsonText,
  postJson,
  type LlmProvider,
  type StructuredRequest,
} from './llm.js';

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

type ThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';

type GeminiResponse = {
  promptFeedback?: { blockReason?: string };
  candidates?: {
    finishReason?: string;
    content?: { parts?: { text?: string; thought?: boolean }[] };
  }[];
};

/** Google Gemini via the REST `generateContent` endpoint with JSON-schema output. */
export class GeminiProvider implements LlmProvider {
  readonly name = 'gemini' as const;

  constructor(
    private readonly apiKey: string,
    readonly model: string,
    private readonly fallbackModel: string,
    private readonly thinkingLevel: ThinkingLevel,
  ) {}

  async generateJson(request: StructuredRequest): Promise<unknown> {
    const model = request.attempt ? this.fallbackModel : this.model;
    const payload = (await postJson(
      `${BASE_URL}/${encodeURIComponent(model)}:generateContent`,
      { 'x-goog-api-key': this.apiKey },
      {
        systemInstruction: { parts: [{ text: request.system }] },
        contents: [{ role: 'user', parts: [{ text: request.user }] }],
        generationConfig: {
          temperature: request.temperature,
          maxOutputTokens: request.maxOutputTokens,
          thinkingConfig: { thinkingLevel: this.thinkingLevel },
          responseMimeType: 'application/json',
          responseJsonSchema: request.schema,
        },
      },
      request.signal,
    )) as GeminiResponse;

    if (payload.promptFeedback?.blockReason) {
      throw new LlmError(
        'blocked',
        `Gemini blocked the prompt: ${payload.promptFeedback.blockReason}`,
      );
    }

    const candidate = payload.candidates?.[0];
    if (candidate?.finishReason === 'MAX_TOKENS') {
      throw new LlmError('truncated', 'Gemini ran out of output tokens');
    }
    if (candidate?.finishReason && candidate.finishReason !== 'STOP') {
      throw new LlmError('blocked', `Gemini stopped early: ${candidate.finishReason}`);
    }

    const text = candidate?.content?.parts
      ?.filter((part) => !part.thought)
      .map((part) => part.text ?? '')
      .join('');
    return parseJsonText(text);
  }
}
