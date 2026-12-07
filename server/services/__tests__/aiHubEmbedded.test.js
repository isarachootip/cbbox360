import { describe, it, expect, afterEach } from 'vitest';
import express from 'express';
import {
  EMBEDDED_AI_HUB_PATH,
  resolveAiHubMode,
  mountEmbeddedAiHub,
} from '../aiHubEmbedded.js';

describe('resolveAiHubMode', () => {
  it('defaults to embedded when AI_HUB_URL is not configured', () => {
    expect(resolveAiHubMode({})).toBe('embedded');
    expect(resolveAiHubMode({ AI_HUB_URL: '   ' })).toBe('embedded');
  });

  it('uses remote when AI_HUB_URL is configured', () => {
    expect(resolveAiHubMode({ AI_HUB_URL: 'https://ai.example.com' })).toBe('remote');
  });

  it('honours explicit AI_HUB_MODE over AI_HUB_URL', () => {
    expect(resolveAiHubMode({ AI_HUB_MODE: 'embedded', AI_HUB_URL: 'http://ai-hub:4100' })).toBe('embedded');
    expect(resolveAiHubMode({ AI_HUB_MODE: 'DISABLED' })).toBe('disabled');
    expect(resolveAiHubMode({ AI_HUB_MODE: 'remote', AI_HUB_URL: 'http://x' })).toBe('remote');
  });
});

describe('mountEmbeddedAiHub', () => {
  let server;

  afterEach(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    server = undefined;
  });

  it('mounts AI Hub in-process and points AI_HUB_URL at loopback', async () => {
    const app = express();
    const env = { AI_HUB_MODE: 'embedded', AI_HUB_URL: 'http://ai-hub:4100' };
    const result = await mountEmbeddedAiHub(app, { port: 3999, env });

    expect(result.mode).toBe('embedded');
    expect(result.baseUrl).toBe(`http://127.0.0.1:3999${EMBEDDED_AI_HUB_PATH}`);
    expect(env.AI_HUB_URL).toBe(result.baseUrl);
    expect(env.AI_HUB_EMBEDDED).toBe('true');

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', resolve);
    });
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}${EMBEDDED_AI_HUB_PATH}/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.service).toBe('cb360-ai-hub');
  });

  it('does not mount anything in remote mode', async () => {
    const app = express();
    const env = { AI_HUB_URL: 'https://ai.example.com' };
    const result = await mountEmbeddedAiHub(app, { port: 3000, env });
    expect(result).toEqual({ mode: 'remote', baseUrl: 'https://ai.example.com' });
    expect(env.AI_HUB_EMBEDDED).toBeUndefined();
  });
});
