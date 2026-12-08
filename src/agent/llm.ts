import { config } from '../config.js';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** The LLM could not be reached at all (network, timeout, 5xx, 429). */
export class LlmUnavailableError extends Error {
  override name = 'LlmUnavailableError';
}

/** The LLM answered but not in a usable shape (non-200, malformed body). */
export class LlmInvalidResponseError extends Error {
  override name = 'LlmInvalidResponseError';
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

interface ChatCompletionResponse {
  choices?: { message?: { content?: unknown } }[];
}

function extractContent(payload: ChatCompletionResponse): string {
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || content.trim().length === 0) {
    throw new LlmInvalidResponseError('LLM response did not contain a text completion');
  }
  return content;
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

async function requestOnce(messages: ChatMessage[], timeoutMs: number): Promise<string> {
  if (config.llm.simulateFailure) {
    throw new LlmUnavailableError('Simulated LLM failure (LLM_SIMULATE_FAILURE=true)');
  }

  const response = await fetch(`${config.llm.baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(config.llm.apiKey ? { Authorization: `Bearer ${config.llm.apiKey}` } : {}),
    },
    body: JSON.stringify({
      model: config.llm.model,
      messages,
      temperature: 0.2,
      response_format: { type: 'json_object' },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    const detail = `${response.status} ${response.statusText}${body ? `: ${body.slice(0, 300)}` : ''}`;
    if (isRetryableStatus(response.status)) {
      throw new LlmUnavailableError(`LLM endpoint returned ${detail}`);
    }
    throw new LlmInvalidResponseError(`LLM endpoint returned ${detail}`);
  }

  return extractContent((await response.json()) as ChatCompletionResponse);
}

/**
 * Call the chat-completions endpoint with a timeout and retries with
 * exponential backoff. Retries cover transient failures (network errors,
 * timeouts, 429, 5xx); a 4xx other than 429 fails immediately because
 * retrying would not help.
 */
export async function completeChat(
  messages: ChatMessage[],
  timeoutMs: number = config.llm.timeoutMs,
  maxRetries: number = config.llm.maxRetries,
): Promise<string> {
  if (!config.llm.apiKey && !config.llm.simulateFailure) {
    throw new LlmUnavailableError('OPENAI_API_KEY is not set');
  }

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await requestOnce(messages, timeoutMs);
    } catch (error) {
      lastError = error;
      const retryable =
        error instanceof LlmUnavailableError ||
        (error instanceof Error &&
          (error.name === 'TimeoutError' || error.name === 'AbortError'));
      if (!retryable || attempt === maxRetries) throw error;
      await sleep(500 * 2 ** attempt);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}
