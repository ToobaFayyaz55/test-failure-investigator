import assert from 'node:assert/strict';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test, type TestContext } from 'node:test';
import { DailyLimitError, ModelClient } from '../src/agent/model.ts';
import { readConfig } from '../src/config.ts';

/** A stand-in for the model service that gives prepared answers. */
async function service(t: TestContext, answers: { status?: number; body: unknown; headers?: Record<string, string> }[]) {
  const requests: { url: string; auth: string | undefined; body: any }[] = [];
  const server = createServer(async (request: IncomingMessage, response) => {
    let body = '';
    for await (const part of request) body += part;
    requests.push({ url: request.url!, auth: request.headers.authorization, body: JSON.parse(body) });
    const answer = answers.length > 1 ? answers.shift()! : answers[0];
    response.writeHead(answer.status ?? 200, { 'content-type': 'application/json', ...answer.headers });
    response.end(JSON.stringify(answer.body));
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const waits: number[] = [];
  const client = new ModelClient({
    baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, apiKey: 'k', model: 'm', embeddingModel: 'e',
    requestsPerMinute: 100_000, timeoutMs: 5000,
  }, async (ms) => { waits.push(ms); });
  t.after(() => server.close());
  return { client, requests, waits };
}
const message = { role: 'assistant', content: 'hi', tool_calls: [{ id: '1', type: 'function', function: { name: 'x', arguments: '{}' }, extra_content: { google: { thought_signature: 'sig' } } }] };
const good = { body: { choices: [{ message }], usage: { prompt_tokens: 7, completion_tokens: 2 } } };

test('an answer is returned unchanged, with its signature and token counts', async (t) => {
  const s = await service(t, [good]);
  const reply = await s.client.chat([{ role: 'user', content: 'q' }], [], true);
  assert.deepEqual(reply, { message, inputTokens: 7, outputTokens: 2 });
  assert.equal(s.requests[0].url, '/chat/completions');
  assert.equal(s.requests[0].auth, 'Bearer k');
  assert.equal(s.requests[0].body.tool_choice, 'required');
});

test('a busy service is tried again after the time it asks for', async (t) => {
  const s = await service(t, [{ status: 429, body: {}, headers: { 'retry-after': '3' } }, { status: 503, body: {} }, good]);
  await s.client.chat([], []);
  assert.equal(s.requests.length, 3);
  assert.ok(s.waits.includes(3500));
});

test('a used-up daily limit is not tried again', async (t) => {
  const s = await service(t, [{ status: 429, body: { error: 'quota GenerateRequestsPerDayPerProject' } }]);
  await assert.rejects(s.client.chat([], []), DailyLimitError);
  assert.equal(s.requests.length, 1);
});

test('a wrong key fails at once', async (t) => {
  const s = await service(t, [{ status: 401, body: { error: 'bad key' } }]);
  await assert.rejects(s.client.chat([], []), /refused the request: 401/);
  assert.equal(s.requests.length, 1);
});

test('settings: the key is required, except for a model on this computer', () => {
  assert.throws(() => readConfig({}), /LLM_API_KEY is missing/);
  assert.equal(readConfig({ LLM_API_KEY: 'k' }).model, 'gemini-3.5-flash-lite');
  const local = readConfig({ LLM_BASE_URL: 'http://localhost:11434/v1/' });
  assert.equal(local.baseUrl, 'http://localhost:11434/v1');
  assert.equal(local.embeddingModel, '');
});
