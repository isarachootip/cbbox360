import React, { useState } from 'react';
import { Check, Eye, EyeOff, Key, Trash2 } from 'lucide-react';
import { useGeminiKeyStatus, GeminiKeySource } from '../../hooks/useGeminiKeyStatus';

const SOURCE_LABEL: Record<GeminiKeySource, string> = {
  bot_settings: 'ใช้ Key ที่บันทึกในหน้านี้',
  env: 'ใช้ GEMINI_API_KEY ของ Server',
  none: 'ยังไม่มี Key (ใช้ KM / ข้อความสำรอง)',
};

/**
 * GeminiApiKeyField — Write-only Gemini key input. The stored key is never sent back to the browser;
 * only its source and last-4 hint are shown. Status uses CB360 dot + colored text style.
 */
export const GeminiApiKeyField: React.FC = () => {
  const { status, isBusy, saveKey, clearKey } = useGeminiKeyStatus();
  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = async () => {
    if (!keyInput.trim()) return;
    const ok = await saveKey(keyInput);
    if (ok) {
      setKeyInput('');
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2500);
    }
  };

  const hint = status.keyHint ? ` (${status.keyHint})` : '';
  const placeholder = status.configured
    ? `ตั้งค่าแล้ว${hint} — พิมพ์ Key ใหม่เพื่อเปลี่ยน`
    : 'ใส่ Gemini API Key (AIza... หรือ AQ.)';

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-semibold">
        <span className={`w-1.5 h-1.5 rounded-full ${status.configured ? 'bg-purple-500' : 'bg-slate-400'}`} />
        <span className={status.configured ? 'text-purple-600' : 'text-slate-500'}>
          {status.configured ? 'AI Active' : 'AI ปิดอยู่'} · {SOURCE_LABEL[status.keySource]}
          {hint}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <Key className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            type={showKey ? 'text' : 'password'}
            value={keyInput}
            autoComplete="off"
            onChange={(e) => {
              setKeyInput(e.target.value);
              setIsSaved(false);
            }}
            placeholder={placeholder}
            className="w-full pl-8 pr-9 py-1.5 text-xs bg-white border border-border rounded-lg text-text-primary focus:outline-none focus:border-brand font-mono"
          />
          <button
            type="button"
            onClick={() => setShowKey(!showKey)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
            title={showKey ? 'ซ่อน API Key' : 'แสดง API Key'}
          >
            {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        </div>

        <button
          type="button"
          disabled={isBusy || !keyInput.trim()}
          onClick={() => void handleSave()}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer disabled:opacity-50 ${
            isSaved ? 'bg-emerald-600 text-white' : 'bg-brand hover:bg-brand-hover text-white'
          }`}
        >
          {isSaved ? <Check className="w-3.5 h-3.5" /> : null}
          <span>{isSaved ? 'บันทึกแล้ว' : 'บันทึก API Key'}</span>
        </button>

        {status.keySource === 'bot_settings' && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void clearKey()}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-border bg-white hover:bg-bg-subtle text-text-secondary hover:text-rose-600 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="ลบ Key ที่บันทึกไว้ (จะกลับไปใช้ GEMINI_API_KEY ของ Server ถ้ามี)"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>ลบ Key</span>
          </button>
        )}
      </div>
    </div>
  );
};
