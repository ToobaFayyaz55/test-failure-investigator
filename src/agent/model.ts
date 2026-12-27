import type { ModelConfig } from '../config.ts';

export interface ToolCall { id: string; type: 'function'; function: { name: string; arguments: string } }
export type Message =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string | null; tool_calls?: ToolCall[] }
  | { role: 'tool'; tool_call_id: string; content: string };
export interface ToolDefinition {
  type: 'function';
  function: { name: string; description: string; parameters: Record<string, unknown> };
}
export interface Reply {
  message: Extract<Message, { role: 'assistant' }>;
  inputTokens: number;
  outputTokens: number;
}
export interface Model {
  readonly name: string;
  chat(messages: Message[], tools: ToolDefinition[], mustCall?: boolean): Promise<Reply>;
}

/** The free daily limit is used up. Trying again only makes sense tomorrow. */
export class DailyLimitError extends Error {}

/** The request itself was refused, for example because of a wrong key. Every other request would fail too. */
export class RefusedError extends Error {}

const MAX_TRIES = 5;

/** A small client for the OpenAI chat format, which Gemini, Groq, Ollama and llama.cpp all accept. */
export class ModelClient implements Model {
  private nextStart = 0;
  private readonly config: ModelConfig;
  private readonly wait: (ms: number) => Promise<unknown>;

  constructor(config: ModelConfig, wait = (ms: number): Promise<unknown> => new Promise((done) => setTimeout(done, ms))) {
    this.config = config;
    this.wait = wait;
  }

  get name() { return this.config.model; }

  async chat(messages: Message[], tools: ToolDefinition[], mustCall = false): Promise<Reply> {
    const data = await this.post('/chat/completions', {
      model: this.config.model,
      messages,
      tools,
      tool_choice: mustCall ? 'required' : 'auto',
    });
    const message = data.choices?.[0]?.message;
    if (!message) throw new Error(`The model sent no message: ${JSON.stringify(data).slice(0, 300)}`);
    return {
      // Kept exactly as received: Gemini adds a signature to its tool calls and wants it back unchanged.
      message: { ...message, role: 'assistant', content: message.content ?? null },
      inputTokens: data.usage?.prompt_tokens ?? 0,
      outputTokens: data.usage?.completion_tokens ?? 0,
    };
  }

  async embed(texts: string[], purpose: 'document' | 'query'): Promise<Float32Array[]> {
    const { embeddingModel } = this.config;
    // EmbeddingGemma was trained with these prefixes. Other models get the plain text.
    const prefix = !embeddingModel.includes('embeddinggemma') ? '' : purpose === 'query' ? 'task: search result | query: ' : 'title: none | text: ';
    const data = await this.post('/embeddings', { model: embeddingModel, input: texts.map((text) => prefix + text) });
    return (data.data as { index: number; embedding: number[] }[])
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
      .map((item) => Float32Array.from(item.embedding));
  }

  private async post(path: string, body: unknown): Promise<any> {
    for (let attempt = 1; ; attempt++) {
      await this.waitForTurn();
      let problem: string;
      let delay = 2 ** attempt * 1000;
      try {
        const response = await fetch(this.config.baseUrl + path, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${this.config.apiKey}` },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(this.config.timeoutMs),
        });
        if (response.ok) return await response.json();

        const text = await response.text();
        problem = `${response.status} ${text.slice(0, 400)}`;
        if (response.status === 429 && /per ?day|daily/i.test(text)) throw new DailyLimitError(problem);
        if (response.status !== 429 && response.status < 500) throw new RefusedError(`The model service refused the request: ${problem}`);
        const asked = Number(response.headers.get('retry-after') ?? text.match(/retry(?:Delay"?:\s*"| in )([\d.]+)s/)?.[1]);
        if (asked > 0) delay = asked * 1000 + 500;
      } catch (error) {
        if (error instanceof DailyLimitError || error instanceof RefusedError) throw error;
        problem = (error as Error).message;
      }
      if (attempt === MAX_TRIES) throw new Error(`The model service did not answer after ${MAX_TRIES} tries: ${problem}`);
      await this.wait(delay);
    }
  }

  /** Spreads the requests out, so that a free plan's limit per minute is not hit in the first place. */
  private async waitForTurn() {
    const now = Date.now();
    const start = Math.max(now, this.nextStart);
    this.nextStart = start + 60_000 / this.config.requestsPerMinute;
    if (start > now) await this.wait(start - now);
  }
}
