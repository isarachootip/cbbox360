import React from 'react';
import { Sparkles } from 'lucide-react';
import { BotSettings } from '../../types';
import { GeminiApiKeyField } from './GeminiApiKeyField';

interface BotAiSettingsCardProps {
  botSettings: BotSettings;
  updateBotSettings: (partial: Partial<BotSettings>) => void;
}

/**
 * BotAiSettingsCard — Configuration card for Gemini AI Smart Auto-Reply & Fallback
 * Strictly complies with CB360 Clean UI Guidelines:
 * Dot indicator (●) + Colored text, transparent backgrounds
 */
export const BotAiSettingsCard: React.FC<BotAiSettingsCardProps> = ({
  botSettings,
  updateBotSettings,
}) => {
  return (
    <div className="bg-bg-subtle/70 rounded-xl p-4 border border-border mt-4">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-4 h-4 text-purple-600" />
        <span className="text-xs font-bold text-text-primary">
          AI Smart Fallback &amp; Off-Hours (Gemini AI)
        </span>
      </div>

      <p className="text-[11px] text-text-secondary mb-3 leading-relaxed">
        เมื่อลูกค้าพิมพ์ข้อความทั่วไปที่ไม่ตรงกับคำสำคัญ หรือทักมานอกเวลาทำการ (เช่น{' '}
        <span className="font-semibold text-text-primary">&quot;ทำไมเงียบ&quot;</span>) ระบบจะใช้ Gemini AI
        ช่วยวิเคราะห์ประวัติการคุยล่าสุดและตอบกลับอย่างสุภาพและแม่นยำอัตโนมัติ
      </p>

      <GeminiApiKeyField />

      <div className="mt-3.5 pt-3 border-t border-divider flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-text-primary">
            โหมดการทำงานร่วมกับแอดมิน (AI vs Human Reply)
          </div>
          <p className="text-[11px] text-text-secondary mt-0.5">
            {botSettings.pauseBotOnAgentReply === false
              ? 'โหมด AI ตอบตลอด: แม้แอดมินพิมพ์เสริม AI ก็ยังตอบต่อได้ (สลับหยุดรายห้องได้ในหน้า Inbox)'
              : 'โหมดพักอัตโนมัติ: ทันทีที่แอดมินพิมพ์ตอบ ระบบจะพัก AI ในห้องนั้นให้คนคุยต่อ'}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            updateBotSettings({ pauseBotOnAgentReply: botSettings.pauseBotOnAgentReply === false })
          }
          className="shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-white hover:bg-bg-subtle text-xs font-semibold cursor-pointer"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              botSettings.pauseBotOnAgentReply === false ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
          <span
            className={
              botSettings.pauseBotOnAgentReply === false ? 'text-emerald-600' : 'text-amber-600'
            }
          >
            {botSettings.pauseBotOnAgentReply === false
              ? 'AI ตอบตลอด (Always-On)'
              : 'พัก AI เมื่อแอดมินตอบ'}
          </span>
        </button>
      </div>
    </div>
  );
};
