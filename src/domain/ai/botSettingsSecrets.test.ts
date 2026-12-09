import { describe, it, expect } from 'vitest';
import { extractLegacyGeminiKey, stripBotSettingsSecrets } from './botSettingsSecrets';

describe('stripBotSettingsSecrets', () => {
  it('removes geminiApiKey and server-only masked fields', () => {
    const stripped = stripBotSettingsSecrets({
      isEnabled: true,
      geminiApiKey: 'AIzaSecret',
      geminiApiKeyConfigured: true,
      geminiApiKeyHint: '••••cret',
    });
    expect(stripped).toEqual({ isEnabled: true });
  });

  it('returns non-object input unchanged as an empty object', () => {
    expect(stripBotSettingsSecrets(null)).toEqual({});
  });
});

describe('extractLegacyGeminiKey', () => {
  it('returns a key previously persisted in localStorage so it can be migrated to the server once', () => {
    expect(extractLegacyGeminiKey({ geminiApiKey: '  AIzaOld1234 ' })).toBe('AIzaOld1234');
  });

  it('ignores empty, masked or missing keys', () => {
    expect(extractLegacyGeminiKey({ geminiApiKey: '' })).toBeNull();
    expect(extractLegacyGeminiKey({ geminiApiKey: '••••1234' })).toBeNull();
    expect(extractLegacyGeminiKey({})).toBeNull();
    expect(extractLegacyGeminiKey('nope')).toBeNull();
  });
});
