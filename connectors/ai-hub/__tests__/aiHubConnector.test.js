import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createAiHubApp } from '../../../ai-hub/src/app.js';
import { createAiHubConnector } from '../manifest.js';

describe('connectors/ai-hub pluggable connector', () => {
  let server;
  let baseUrl;

  beforeAll(async () => {
    const { app } = createAiHubApp();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('connects to live ai-hub server and returns fast-path response', async () => {
    const connector = createAiHubConnector();
    const health = await connector.testConnection({ baseUrl, apiKey: 'aihub_dev_default' });
    expect(health.ok).toBe(true);

    const chat = await connector.chatRespond(
      { packId: 'hospital', message: 'โรงพยาบาลเปิดกี่โมงคะ' },
      { baseUrl, apiKey: 'aihub_dev_default' }
    );
    expect(chat.ok).toBe(true);
    expect(chat.data.fastPath).toBe(true);
    expect(chat.data.replyText).toContain('08:00');
  });

  it('opens circuit breaker after 3 consecutive failures so CB360 falls back immediately', async () => {
    let calls = 0;
    const failingFetch = async () => {
      calls += 1;
      throw new Error('ECONNREFUSED');
    };

    const connector = createAiHubConnector({
      fetchFn: failingFetch,
      failureThreshold: 3,
      cooldownMs: 30_000,
    });

    const cfg = { baseUrl: 'http://127.0.0.1:49999', apiKey: 'aihub_dev_default' };
    await connector.chatRespond({ packId: 'hospital', message: 'test 1' }, cfg);
    await connector.chatRespond({ packId: 'hospital', message: 'test 2' }, cfg);
    await connector.chatRespond({ packId: 'hospital', message: 'test 3' }, cfg);

    expect(connector.getCircuitState().state).toBe('open');
    expect(calls).toBe(3);

    // 4th call must short-circuit without invoking fetch
    const fourth = await connector.chatRespond({ packId: 'hospital', message: 'test 4' }, cfg);
    expect(fourth.ok).toBe(false);
    expect(fourth.reason).toBe('CIRCUIT_OPEN');
    expect(calls).toBe(3);
  });
});
