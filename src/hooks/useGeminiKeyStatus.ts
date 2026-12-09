import { useCallback, useEffect, useState } from 'react';
import { fetchAiStatus } from '../services/aiEngineApi';
import { clearGeminiApiKey, saveGeminiApiKey } from '../services/botSettingsApi';
import type { AiEngineStatus } from '../types/aiEngine';

export type GeminiKeySource = NonNullable<AiEngineStatus['keySource']>;

export interface GeminiKeyStatus {
  configured: boolean;
  keySource: GeminiKeySource;
  keyHint: string | null;
}

const UNKNOWN_STATUS: GeminiKeyStatus = { configured: false, keySource: 'none', keyHint: null };

/** Server-truth Gemini key status + write-only save/clear actions (key never read back). */
export function useGeminiKeyStatus() {
  const [status, setStatus] = useState<GeminiKeyStatus>(UNKNOWN_STATUS);
  const [isBusy, setIsBusy] = useState(false);

  const refresh = useCallback(async () => {
    const res = await fetchAiStatus();
    if (!res.ok) return;
    setStatus({
      configured: res.data.configured,
      keySource: res.data.keySource ?? 'none',
      keyHint: res.data.keyHint ?? null,
    });
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const runAndRefresh = async (action: () => Promise<{ ok: boolean }>) => {
    setIsBusy(true);
    const res = await action();
    await refresh();
    setIsBusy(false);
    return res.ok;
  };

  return {
    status,
    isBusy,
    saveKey: (key: string) => runAndRefresh(() => saveGeminiApiKey(key)),
    clearKey: () => runAndRefresh(clearGeminiApiKey),
  };
}
