import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../db.js', () => ({ query: vi.fn(async () => ({ rows: [] })) }));

import { getBotSettings, updateBotSettings } from '../services/botSettingsStore.js';
import { getBotSettingsHandler, updateBotSettingsHandler } from './botController.js';

const mockRes = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn() });
const SECRET = 'AIzaSySecretValue4321';

describe('botController key masking', () => {
  beforeEach(async () => {
    await updateBotSettings({ geminiApiKey: SECRET, isEnabled: true });
  });

  it('GET never returns the raw Gemini key', () => {
    const res = mockRes();
    getBotSettingsHandler({}, res);
    const body = res.json.mock.calls[0][0];
    expect(JSON.stringify(body)).not.toContain(SECRET);
    expect(body.data).toMatchObject({ geminiApiKeyConfigured: true, geminiApiKeyHint: '••••4321' });
  });

  it('POST with an empty key (whole-settings save) keeps the stored key and masks the response', async () => {
    const res = mockRes();
    await updateBotSettingsHandler({ body: { isEnabled: false, geminiApiKey: '' } }, res);
    expect(getBotSettings().geminiApiKey).toBe(SECRET);
    expect(getBotSettings().isEnabled).toBe(false);
    expect(JSON.stringify(res.json.mock.calls[0][0])).not.toContain(SECRET);
  });

  it('POST with a new key replaces it; clearGeminiApiKey removes it', async () => {
    await updateBotSettingsHandler({ body: { geminiApiKey: 'AIzaNewKey8888' } }, mockRes());
    expect(getBotSettings().geminiApiKey).toBe('AIzaNewKey8888');

    await updateBotSettingsHandler({ body: { clearGeminiApiKey: true } }, mockRes());
    expect(getBotSettings().geminiApiKey).toBe('');
  });
});
