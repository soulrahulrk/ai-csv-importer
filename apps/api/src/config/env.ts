import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  AI_PROVIDER: z.enum(['mock', 'openai', 'gemini', 'claude']).default('mock'),

  OPENAI_API_KEY: z.string().optional().default(''),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),

  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.0-flash'),

  CLAUDE_API_KEY: z.string().optional().default(''),
  CLAUDE_MODEL: z.string().default('claude-sonnet-5'),

  BATCH_SIZE: z.coerce.number().int().positive().default(25),
  BATCH_CONCURRENCY: z.coerce.number().int().positive().default(4),
  MAX_RETRIES: z.coerce.number().int().nonnegative().default(3),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().int().positive().default(15),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

export const corsOrigins = env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean);

export type Env = typeof env;
