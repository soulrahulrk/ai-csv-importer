import { GoogleGenAI } from '@google/genai';
import { aiExtractionResponseSchema } from '@csv-importer/shared';
import { env } from '../../../config/env.js';
import { extractJsonObject } from '../json-extractor.js';
import { buildUserPrompt, PROMPT_VERSION, SYSTEM_PROMPT } from '../prompt.js';
import { AiProviderError, type AiBatchInput, type AiBatchOutput, type AiProvider } from '../types.js';
import { isRetryableProviderError } from './retryable.js';

export class GeminiProvider implements AiProvider {
  readonly name = 'gemini';
  private readonly client: GoogleGenAI;

  constructor() {
    if (!env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is required when AI_PROVIDER=gemini');
    }
    this.client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }

  async extractBatch(input: AiBatchInput): Promise<AiBatchOutput> {
    const start = performance.now();
    try {
      const result = await this.client.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: buildUserPrompt(input),
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature: 0,
          responseMimeType: 'application/json',
        },
      });

      const rawText = result.text ?? '';
      const parsed = aiExtractionResponseSchema.parse(extractJsonObject(rawText));

      return {
        response: parsed,
        rawText,
        latencyMs: performance.now() - start,
        model: env.GEMINI_MODEL,
        promptVersion: PROMPT_VERSION,
      };
    } catch (error) {
      throw new AiProviderError(`Gemini extraction failed: ${(error as Error).message}`, {
        retryable: isRetryableProviderError(error),
        cause: error,
      });
    }
  }
}
