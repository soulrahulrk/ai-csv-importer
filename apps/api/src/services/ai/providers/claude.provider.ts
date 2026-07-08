import Anthropic from '@anthropic-ai/sdk';
import { aiExtractionResponseSchema } from '@csv-importer/shared';
import { env } from '../../../config/env.js';
import { extractJsonObject } from '../json-extractor.js';
import { buildUserPrompt, PROMPT_VERSION, SYSTEM_PROMPT } from '../prompt.js';
import { AiProviderError, type AiBatchInput, type AiBatchOutput, type AiProvider } from '../types.js';
import { isRetryableProviderError } from './retryable.js';

export class ClaudeProvider implements AiProvider {
  readonly name = 'claude';
  private readonly client: Anthropic;

  constructor() {
    if (!env.CLAUDE_API_KEY) {
      throw new Error('CLAUDE_API_KEY is required when AI_PROVIDER=claude');
    }
    this.client = new Anthropic({ apiKey: env.CLAUDE_API_KEY });
  }

  async extractBatch(input: AiBatchInput): Promise<AiBatchOutput> {
    const start = performance.now();
    try {
      const message = await this.client.messages.create({
        model: env.CLAUDE_MODEL,
        max_tokens: 4096,
        temperature: 0,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: buildUserPrompt(input) }],
      });

      const textBlock = message.content.find(
        (block): block is Anthropic.TextBlock => block.type === 'text',
      );
      const rawText = textBlock?.text ?? '';
      const parsed = aiExtractionResponseSchema.parse(extractJsonObject(rawText));

      return {
        response: parsed,
        rawText,
        latencyMs: performance.now() - start,
        model: env.CLAUDE_MODEL,
        promptVersion: PROMPT_VERSION,
      };
    } catch (error) {
      throw new AiProviderError(`Claude extraction failed: ${(error as Error).message}`, {
        retryable: isRetryableProviderError(error),
        cause: error,
      });
    }
  }
}
