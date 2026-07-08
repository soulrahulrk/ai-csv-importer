import { env } from '../../config/env.js';
import { ClaudeProvider } from './providers/claude.provider.js';
import { GeminiProvider } from './providers/gemini.provider.js';
import { MockAiProvider } from './providers/mock.provider.js';
import { OpenAiProvider } from './providers/openai.provider.js';
import type { AiProvider } from './types.js';

let cachedProvider: AiProvider | undefined;

/**
 * The ONE place that reads `AI_PROVIDER`. Every route, service, and test
 * depends on `AiProvider`, never on a concrete vendor class — so switching
 * OpenAI <-> Gemini <-> Claude <-> mock is a single environment variable
 * change, nothing else in the codebase moves.
 */
export function getAiProvider(): AiProvider {
  if (cachedProvider) return cachedProvider;

  switch (env.AI_PROVIDER) {
    case 'openai':
      cachedProvider = new OpenAiProvider();
      break;
    case 'gemini':
      cachedProvider = new GeminiProvider();
      break;
    case 'claude':
      cachedProvider = new ClaudeProvider();
      break;
    case 'mock':
    default:
      cachedProvider = new MockAiProvider();
      break;
  }

  return cachedProvider;
}

/** Test-only hook to reset the cached singleton between test files. */
export function _resetAiProviderCache(): void {
  cachedProvider = undefined;
}
