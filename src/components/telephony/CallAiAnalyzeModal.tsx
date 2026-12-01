import React, { useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import type { CallLogRecord, CallTranscriptTurn, HospitalSiteId } from '../../types';
import { HOSPITAL_CALL_PRESETS } from '../../data/hospitalCallPresets';
import { HOSPITAL_SITES } from '../../domain/telephony/callQaEngine';
import { formatNowCallTimestamp } from '../../domain/telephony/callLogHelpers';
import { normalizeThaiPhone } from '../../domain/telephony/phoneMatcher';
import { requestVoiceCallAnalysis } from '../../services/voiceAiApi';

interface CallAiAnalyzeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAnalyzed: (record: CallLogRecord) => void;
}

const parseRawTranscript = (raw: string): CallTranscriptTurn[] =>
  raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const isAgent = /^(เจ้าหน้าที่|agent)\s*:/i.test(line);
      return {
        speaker: isAgent ? 'agent' : 'caller',
        text: line.replace(/^(เจ้าหน้าที่|ผู้โทร|agent|caller)\s*:/i, '').trim(),
      };
    });

export const CallAiAnalyzeModal: React.FC<CallAiAnalyzeModalProps> = ({
  isOpen,
  onClose,
  onAnalyzed,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(HOSPITAL_CALL_PRESETS[0].id);
  const [customMode, setCustomMode] = useState(false);
  const [siteId, setSiteId] = useState<HospitalSiteId>('phuket_dibuk');
  const [department, setDepartment] = useState('ศูนย์หัวใจ (Heart Center)');
  const [callerName, setCallerName] = useState('คุณสมชาย ใจดี');
  const [customText, setCustomText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const selectedPreset =
    HOSPITAL_CALL_PRESETS.find((p) => p.id === selectedPresetId) || HOSPITAL_CALL_PRESETS[0];

  const handleAnalyze = async () => {
    setIsLoading(true);
    try {
      const transcript = customMode ? parseRawTranscript(customText) : selectedPreset.transcript;
      if (transcript.length === 0) return;

      const targetSite = customMode ? siteId : selectedPreset.siteId;
      const targetDept = customMode ? department : selectedPreset.department;
      const targetCaller = customMode ? callerName : selectedPreset.callerName;
      const targetPhone = customMode ? '081-999-0000' : selectedPreset.callerPhone;

      const analysis = await requestVoiceCallAnalysis({
        transcript,
        siteId: targetSite,
        department: targetDept,
        callerName: targetCaller,
      });

      const record: CallLogRecord = {
        id: `call-ai-${Date.now()}`,
        callId: `3cx-${Math.floor(10000 + Math.random() * 90000)}`,
        phone: targetPhone,
        normalizedPhone: normalizeThaiPhone(targetPhone) || targetPhone,
        ext: '104',
        direction: 'inbound',
        status: 'Completed',
        customerName: targetCaller,
        summary: analysis.summary,
        durationFormatted: customMode ? '03:20' : selectedPreset.durationFormatted,
        timestamp: formatNowCallTimestamp(),
        agentName: customMode ? 'วิภา ส.' : selectedPreset.agentName,
        siteId: targetSite,
        department: targetDept,
        transcript,
        aiAnalysis: analysis,
      };

      onAnalyzed(record);
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="วิเคราะห์สายสนทนาด้วย AI (Call Summary + QA 100%)">
      <div className="space-y-4 text-xs">
        <div className="flex items-center gap-2 border-b border-divider pb-2.5">
          <button
            type="button"
            onClick={() => setCustomMode(false)}
            className={`px-3 py-1.5 rounded-lg font-semibold ${
              !customMode ? 'bg-brand text-white' : 'bg-bg-subtle text-text-secondary'
            }`}
          >
            เลือกเคสจำลองโรงพยาบาล (3 เคส)
          </button>
          <button
            type="button"
            onClick={() => setCustomMode(true)}
            className={`px-3 py-1.5 rounded-lg font-semibold ${
              customMode ? 'bg-brand text-white' : 'bg-bg-subtle text-text-secondary'
            }`}
          >
            วาง Transcript เอง
          </button>
        </div>

        {!customMode ? (
          <div className="space-y-2">
            {HOSPITAL_CALL_PRESETS.map((preset) => (
              <label
                key={preset.id}
                className={`block p-3 rounded-xl border cursor-pointer transition-colors ${
                  selectedPresetId === preset.id
                    ? 'border-brand bg-bg-subtle'
                    : 'border-border bg-white hover:bg-bg-subtle/50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="hospitalPreset"
                    checked={selectedPresetId === preset.id}
                    onChange={() => setSelectedPresetId(preset.id)}
                    className="mt-0.5 accent-brand"
                  />
                  <div>
                    <div className="font-bold text-text-primary">{preset.title}</div>
                    <div className="text-[11px] text-text-secondary mt-0.5">
                      {preset.subtitle} · ผู้โทร: {preset.callerName} ({preset.callerPhone})
                    </div>
                  </div>
                </div>
              </label>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold text-text-secondary mb-1">โรงพยาบาล / สาขา</label>
                <select
                  value={siteId}
                  onChange={(e) => setSiteId(e.target.value as HospitalSiteId)}
                  className="w-full px-3 py-1.5 border border-border rounded-lg bg-white"
                >
                  {HOSPITAL_SITES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-text-secondary mb-1">แผนก / คลินิก</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3 py-1.5 border border-border rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-text-secondary mb-1">ชื่อผู้โทร</label>
              <input
                type="text"
                value={callerName}
                onChange={(e) => setCallerName(e.target.value)}
                className="w-full px-3 py-1.5 border border-border rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-text-secondary mb-1">
                บทสนทนา (ขึ้นต้นด้วย &quot;เจ้าหน้าที่:&quot; หรือ &quot;ผู้โทร:&quot; ทีละบรรทัด)
              </label>
              <textarea
                rows={5}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder={'เจ้าหน้าที่: สวัสดีค่ะ โรงพยาบาลกรุงเทพภูเก็ต...\nผู้โทร: ขอนัดตรวจกับ นพ.กิตติพงศ์ พรุ่งนี้ครับ'}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:border-brand"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-divider">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 border border-border rounded-lg font-semibold text-text-secondary hover:bg-bg-subtle"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={isLoading || (customMode && !customText.trim())}
            onClick={handleAnalyze}
            className="px-4 py-2 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-lg font-semibold inline-flex items-center gap-1.5"
          >
            {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{isLoading ? 'กำลังวิเคราะห์...' : 'รัน AI Summary & QA 100%'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
