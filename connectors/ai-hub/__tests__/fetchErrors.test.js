import { describe, it, expect } from 'vitest';
import { describeFetchError } from '../fetchErrors.js';
import { createAiHubConnector } from '../manifest.js';

const makeUndiciError = (cause) => {
  const err = new TypeError('fetch failed');
  err.cause = cause;
  return err;
};

describe('connectors/ai-hub describeFetchError', () => {
  it('surfaces DNS failure code and hostname hidden behind "fetch failed"', () => {
    const err = makeUndiciError({ code: 'ENOTFOUND', hostname: 'ai-hub' });
    expect(describeFetchError(err)).toBe('fetch failed (ENOTFOUND ai-hub)');
  });

  it('surfaces connection refused address and port', () => {
    const err = makeUndiciError({ code: 'ECONNREFUSED', address: '127.0.0.1', port: 4100 });
    expect(describeFetchError(err)).toBe('fetch failed (ECONNREFUSED 127.0.0.1:4100)');
  });

  it('maps AbortError to TIMEOUT and falls back to plain message', () => {
    const abort = new Error('aborted');
    abort.name = 'AbortError';
    expect(describeFetchError(abort)).toBe('TIMEOUT');
    expect(describeFetchError(new Error('boom'))).toBe('boom');
    expect(describeFetchError(undefined)).toBe('NETWORK_ERROR');
  });

  it('testConnection and chatRespond report the underlying cause', async () => {
    const fetchFn = async () => {
      throw makeUndiciError({ code: 'ENOTFOUND', hostname: 'ai-hub' });
    };
    const connector = createAiHubConnector({ fetchFn });
    const cfg = { baseUrl: 'http://ai-hub:4100' };

    const health = await connector.testConnection(cfg);
    expect(health.ok).toBe(false);
    expect(health.message).toContain('ENOTFOUND ai-hub');

    const chat = await connector.chatRespond({ message: 'hi' }, cfg);
    expect(chat.reason).toContain('ENOTFOUND ai-hub');
  });
});
