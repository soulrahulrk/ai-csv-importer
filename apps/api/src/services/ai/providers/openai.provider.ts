import OpenAI from 'openai';
import { aiExtractionResponseSchema } from '@csv-importer/shared';
import { env } from '../../../config/env.js';
import { extractJsonObject } from '../json-extractor.js';
import { buildUserPrompt, PROMPT_VERSION, SYSTEM_PROMPT } from '../prompt.js';
import { AiProviderError, type AiBatchInput, type AiBatchOutput, type AiProvider } from '../types.js';
import { isRetryableProviderError } from './retryable.js';

export class OpenAiProvider implements AiProvider {
  readonly name = 'openai';
  private readonly client: OpenAI;

  constructor() {
    if (!env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is required when AI_PROVIDER=openai');
    }
    this.client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  }

  async extractBatch(input: AiBatchInput): Promise<AiBatchOutput> {
    const start = performance.now();
    let rawText = '';
    try {
      const completion = await this.client.chat.completions.create({
        model: env.OPENAI_MODEL,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: buildUserPrompt(input) },
        ],
      });

      rawText = completion.choices[0]?.message?.content ?? '';
      const parsed = aiExtractionResponseSchema.parse(extractJsonObject(rawText));

      return {
        response: parsed,
        rawText,
        latencyMs: performance.now() - start,
        model: env.OPENAI_MODEL,
        promptVersion: PROMPT_VERSION,
      };
    } catch (error) {
      throw new AiProviderError(`OpenAI extraction failed: ${(error as Error).message}`, {
        retryable: isRetryableProviderError(error),
        cause: error,
      });
    }
  }
}
