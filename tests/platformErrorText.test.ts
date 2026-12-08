// idaria ADR 0406: what Sendblue answers never travels upward; a code and a
// fixed sentence do, and the original is logged under the same code.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { describeErrorForLog, PLATFORM_ERROR_TEXT, platformErrorText, type PlatformErrorCode } from '../src/platformErrorText.js';
import { SendblueClient, SendblueError } from '../src/sendblueClient.js';
import { createConversationSendProvider, createTargetedSendProvider } from '../src/sendProviders.js';

const MARKER = 'MARKER https://api.sendblue.example/secret-key';

const clean = (value: unknown): void => {
  const text = JSON.stringify(value);
  assert.ok(!text.includes('MARKER') && !text.includes('secret-key'), text);
};

function client(answer: () => Promise<Response>): SendblueClient {
  return new SendblueClient({
    apiBaseUrl: 'https://api.sendblue.co',
    apiV2BaseUrl: 'https://api.sendblue.com',
    apiKeyId: 'k',
    apiSecretKey: 's',
    fromNumber: '+15550000000',
    fetchImpl: answer as unknown as typeof fetch,
    retryDelayMs: 0,
  });
}

const ANSWERS: readonly [string, () => Promise<Response>, number | undefined][] = [
  ['a 4xx body', async () => new Response(MARKER, { status: 401 }), 401],
  ['a 5xx body, twice', async () => new Response(MARKER, { status: 502 }), 502],
  ['an ERROR inside a 200', async () => new Response(JSON.stringify({ status: 'ERROR', error_message: MARKER })), 200],
  ['a network failure', async () => { throw new Error(MARKER); }, undefined],
];

describe('failure text (ADR 0406)', () => {
  it('every sentence is fixed text without a URL', () => {
    for (const code of Object.keys(PLATFORM_ERROR_TEXT) as PlatformErrorCode[]) {
      assert.match(code, /^[a-z][a-z0-9_]*$/);
      assert.doesNotMatch(platformErrorText(code, 403), /:\/\//);
    }
  });

  for (const [name, answer, status] of ANSWERS) {
    it(`${name}: neither the outcome nor the thrown message quotes it; the log does`, async () => {
      const logs: string[] = [];
      const deps = { client: client(answer), allowlist: new Set<string>(), log: (line: string) => void logs.push(line) };
      const outcomes = [
        await createConversationSendProvider(deps).sendToConversation('+4917000000000', { text: 'x' }),
        await createTargetedSendProvider(deps).sendToUser({ principalId: 'user:custom:+4917000000000' }, { text: 'x' }),
      ];
      for (const out of outcomes) {
        assert.deepEqual(out, {
          outcome: 'unreachable',
          code: 'channel_error',
          message: platformErrorText('send_failed', status),
        });
        clean(out);
      }
      assert.equal(logs.filter((l) => l.includes('MARKER')).length, outcomes.length);

      await assert.rejects(client(answer).sendMessage({ number: '+4917000000000', content: 'x' }), (err: unknown) => {
        assert.ok(err instanceof SendblueError);
        clean(err.message);
        assert.match(describeErrorForLog(err), /MARKER/);
        return true;
      });
    });
  }
});
