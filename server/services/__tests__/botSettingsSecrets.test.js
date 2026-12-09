import { describe, it, expect } from 'vitest';
import {
  describeGeminiKey,
  sanitizeBotSettingsUpdate,
  toPublicBotSettings,
} from '../botSettingsSecrets.js';

describe('toPublicBotSettings', () => {
  it('removes the raw key and exposes only configured flag + last-4 hint', () => {
    const pub = toPublicBotSettings({ isEnabled: true, geminiApiKey: 'AIzaSyABCDEFG1234' });
    expect(pub).not.toHaveProperty('geminiApiKey');
    expect(pub).toMatchObject({ isEnabled: true, geminiApiKeyConfigured: true, geminiApiKeyHint: '••••1234' });
    expect(JSON.stringify(pub)).not.toContain('AIzaSyABCDEFG');
  });

  it('reports not configured when the key is empty', () => {
    expect(toPublicBotSettings({ geminiApiKey: '' })).toMatchObject({
      geminiApiKeyConfigured: false,
      geminiApiKeyHint: null,
    });
  });
});

describe('sanitizeBotSettingsUpdate', () => {
  it('drops empty/missing key so whole-settings saves never wipe the stored key', () => {
    expect(sanitizeBotSettingsUpdate({ isEnabled: false, geminiApiKey: '' })).toEqual({ isEnabled: false });
    expect(sanitizeBotSettingsUpdate({ isEnabled: false })).toEqual({ isEnabled: false });
  });

  it('drops masked hints echoed back by clients and read-only fields', () => {
    expect(
      sanitizeBotSettingsUpdate({ geminiApiKey: '••••1234', geminiApiKeyConfigured: true, geminiApiKeyHint: '••••1234' })
    ).toEqual({});
  });

  it('accepts a new non-empty key (trimmed)', () => {
    expect(sanitizeBotSettingsUpdate({ geminiApiKey: '  AIzaNewKey9999  ' })).toEqual({ geminiApiKey: 'AIzaNewKey9999' });
  });

  it('clears the key only on explicit clearGeminiApiKey=true', () => {
    expect(sanitizeBotSettingsUpdate({ clearGeminiApiKey: true, geminiApiKey: 'x' })).toEqual({ geminiApiKey: '' });
  });
});

describe('describeGeminiKey', () => {
  it('prefers the Bot Settings key over the env key', () => {
    expect(describeGeminiKey({ geminiApiKey: 'AQ.vertex5678' }, { GEMINI_API_KEY: 'AIzaEnv0000' })).toEqual({
      keySource: 'bot_settings',
      keyHint: '••••5678',
    });
  });

  it('falls back to env, then none', () => {
    expect(describeGeminiKey({ geminiApiKey: '' }, { GEMINI_API_KEY: 'AIzaEnv0000' })).toEqual({
      keySource: 'env',
      keyHint: '••••0000',
    });
    expect(describeGeminiKey({}, {})).toEqual({ keySource: 'none', keyHint: null });
  });
});
