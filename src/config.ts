import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');

/** Any service with an OpenAI-compatible API works: Gemini, Groq, or a model on your own computer. */
export interface ModelConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  /** Empty means: search by words only. */
  embeddingModel: string;
  requestsPerMinute: number;
  timeoutMs: number;
}

export function readConfig(env = process.env): ModelConfig {
  const baseUrl = (env.LLM_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai').replace(/\/$/, '');
  const isLocal = /\/\/(localhost|127\.0\.0\.1)/.test(baseUrl);
  if (!env.LLM_API_KEY && !isLocal) {
    throw new Error('LLM_API_KEY is missing. Copy .env.example to .env and put your key there. Without a key, use --rules-only.');
  }
  return {
    baseUrl,
    apiKey: env.LLM_API_KEY || 'local',
    model: env.LLM_MODEL || 'gemini-3.5-flash-lite',
    embeddingModel: env.EMBEDDING_MODEL ?? (isLocal ? '' : 'gemini-embedding-001'),
    requestsPerMinute: Number(env.LLM_REQUESTS_PER_MINUTE || (isLocal ? 1000 : 10)),
    timeoutMs: Number(env.LLM_TIMEOUT_SECONDS || (isLocal ? 900 : 90)) * 1000,
  };
}
