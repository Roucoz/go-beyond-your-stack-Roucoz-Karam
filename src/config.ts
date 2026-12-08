import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function boolFromEnv(value: string | undefined): boolean {
  return value === 'true' || value === '1';
}

function intFromEnv(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export interface LlmConfig {
  apiKey: string | undefined;
  baseUrl: string;
  model: string;
  timeoutMs: number;
  maxRetries: number;
  simulateFailure: boolean;
}

export interface Config {
  port: number;
  dbPath: string;
  skillsPath: string;
  llm: LlmConfig;
}

export const config: Config = {
  port: intFromEnv(process.env.PORT, 4000),
  dbPath: process.env.DB_PATH ?? path.join(repoRoot, 'data', 'learning-path.db'),
  skillsPath: path.join(repoRoot, 'data', 'skills.json'),
  llm: {
    apiKey: process.env.OPENAI_API_KEY?.trim() || undefined,
    baseUrl: process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1',
    model: process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
    timeoutMs: intFromEnv(process.env.LLM_TIMEOUT_MS, 20_000),
    maxRetries: intFromEnv(process.env.LLM_MAX_RETRIES, 2),
    simulateFailure: boolFromEnv(process.env.LLM_SIMULATE_FAILURE),
  },
};
