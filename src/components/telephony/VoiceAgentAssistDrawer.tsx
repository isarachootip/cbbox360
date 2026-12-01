import React, { useState } from 'react';
import { X, Sparkles, Stethoscope, Send, Copy, CheckCircle2, Loader2 } from 'lucide-react';
import type { HospitalSiteId, LiveEmotionType } from '../../types';
import { useTelephony } from '../../context/TelephonyContext';
import { useToast } from '../../context/ToastContext';
import { requestCallTransfer } from '../../services/voiceAssistApi';
import { requestVoiceCallAnalysis } from '../../services/voiceAiApi';
import { VoiceAssistDirectoryTab } from './VoiceAssistDirectoryTab';
import { ChatbotContextBridgeCard } from './ChatbotContextBridgeCard';

type AssistTab = 'live' | 'directory';

const EMOTION_DOT: Record<LiveEmotionType, { dot: string; text: string }> = {
  angry: { dot: 'bg-rose-500', text: 'text-rose-600' },
  stressed: { dot: 'bg-rose-500', text: 'text-rose-600' },
  anxious: { dot: 'bg-amber-500', text: 'text-amber-600' },
  neutral: { dot: 'bg-blue-500', text: 'text-blue-600' },
  positive: { dot: 'bg-emerald-500', text: 'text-emerald-600' },
};

const QUICK_SIMULATIONS = [
  { label: 'นัดหมอหัวใจ', text: 'ขอนัดตรวจสุขภาพหัวใจกับ นพ.กิตติพงศ์ พรุ่งนี้เช้า ใช้ประกัน AIA ครับ' },
  { label: 'กังวลค่ารักษา', text: 'กังวลเรื่องค่ารักษาผ่าตัดเข่ากับ พญ.สุกัญญา กลัวเกินวงเงินประกันค่ะ' },
  { label: 'โกรธ/ร้องเรียน (Alert HOD)', text: 'รอนานมากแล้วนะครับ ไม่พอใจมาก อยากคุยกับหัวหน้าแผนก จะร้องเรียน!' },
];

export const VoiceAgentAssistDrawer: React.FC = () => {
  const {
    activeCall,
    isAssistOpen,
    setIsAssistOpen,
    liveTranscript,
    liveAssist,
    isAnalyzingLive,
    pushLiveUtterance,
    saveCallAiAnalysis,
    completeActiveCall,
  } = useTelephony();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AssistTab>('live');
  const [siteId, setSiteId] = useState<HospitalSiteId>('phuket_dibuk');
  const [utteranceInput, setUtteranceInput] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);
  const [isWrappingUp, setIsWrappingUp] = useState(false);

  if (!activeCall || !isAssistOpen) return null;

  const emotionStyle = liveAssist ? EMOTION_DOT[liveAssist.sentiment.emotion] : EMOTION_DOT.neutral;

  const handleSendCallerText = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setUtteranceInput('');
    await pushLiveUtterance(activeCall, 'caller', clean, siteId);
  };

  const handleUseReply = (replyText: string) => {
    navigator.clipboard.writeText(replyText);
    void pushLiveUtterance(activeCall, 'agent', replyText, siteId);
    showToast('คัดลอกคำตอบและบันทึกเข้าบทสนทนาสดแล้ว', 'success');
  };

  const handleTransfer = async (targetName: string, targetExt: string) => {
    setIsTransferring(true);
    try {
      const res = await requestCallTransfer({
        callId: activeCall.callId,
        targetName,
        targetExt,
      });
      showToast(`โอนสายไปยัง ${res.targetName} (Ext ${res.targetExt}) สำเร็จ`, 'success');
    } finally {
      setIsTransferring(false);
    }
  };

  const handleAutoWrapUp = async () => {
    setIsWrappingUp(true);
    try {
      const transcript =
        liveTranscript.length > 0
          ? liveTranscript
          : [{ speaker: 'caller' as const, text: 'ผู้ป่วยโทรสอบถามข้อมูลบริการโรงพยาบาล' }];
      const analysis = await requestVoiceCallAnalysis({
        transcript,
        siteId,
        department: liveAssist?.matchedDoctors[0]?.department || 'แผนกบริการผู้ป่วย',
        callerName: activeCall.customerName || activeCall.phone,
      });
      saveCallAiAnalysis(activeCall.id, analysis, transcript);
      completeActiveCall(analysis.summary);
      showToast('จบสายและสร้าง AI Call Summary + QA 100% เรียบร้อยแล้ว', 'success');
    } finally {
      setIsWrappingUp(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/25">
      <div className="w-full max-w-[470px] bg-white h-full shadow-2xl border-l border-border flex flex-col">
        <div className="px-5 py-3.5 border-b border-divider flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand" />
              <h3 className="text-sm font-bold text-text-primary">AI Agent Assist (Real-time)</h3>
            </div>
            <p className="text-[11px] text-text-secondary">
              สายสด: {activeCall.customerName || activeCall.phone}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsAssistOpen(false)}
            className="p-1.5 rounded-lg text-text-secondary hover:bg-bg-subtle"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-2 bg-bg-subtle border-b border-divider flex items-center justify-between text-xs">
          <span className="text-text-secondary">อารมณ์ผู้โทรแบบเรียลไทม์:</span>
          <span className={`inline-flex items-center gap-1.5 font-semibold ${emotionStyle.text}`}>
            <span className={`w-2 h-2 rounded-full ${emotionStyle.dot}`} />
            <span>{liveAssist ? liveAssist.sentiment.label : 'กำลังรอรับสัญญาณเสียง'}</span>
          </span>
        </div>

        <div className="px-5 border-b border-divider flex items-center gap-4 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('live')}
            className={`py-2.5 border-b-2 inline-flex items-center gap-1.5 ${
              activeTab === 'live' ? 'border-brand text-brand' : 'border-transparent text-text-secondary'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>คำตอบแนะนำ & อารมณ์สด</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('directory')}
            className={`py-2.5 border-b-2 inline-flex items-center gap-1.5 ${
              activeTab === 'directory' ? 'border-brand text-brand' : 'border-transparent text-text-secondary'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>แพทย์ / สิทธิ & โอนสาย</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4 text-xs">
          {activeTab === 'live' ? (
            <>
              <ChatbotContextBridgeCard
                phone={activeCall.phone}
                customerId={activeCall.customerId}
              />

              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-text-secondary">
                  จำลองคำพูดผู้โทร (Live STT Simulator)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_SIMULATIONS.map((sim) => (
                    <button
                      key={sim.label}
                      type="button"
                      disabled={isAnalyzingLive}
                      onClick={() => void handleSendCallerText(sim.text)}
                      className="px-2.5 py-1 border border-border hover:border-brand hover:text-brand rounded-lg text-[11px] font-medium bg-white cursor-pointer"
                    >
                      + {sim.label}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSendCallerText(utteranceInput);
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    value={utteranceInput}
                    onChange={(e) => setUtteranceInput(e.target.value)}
                    placeholder="พิมพ์คำพูดผู้โทรเพื่อทดสอบ AI Assist..."
                    className="flex-1 px-3 py-1.5 border border-border rounded-lg text-xs focus:outline-none focus:border-brand"
                  />
                  <button
                    type="submit"
                    disabled={isAnalyzingLive || !utteranceInput.trim()}
                    className="px-3 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-lg disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>

              {liveAssist && (
                <div className="space-y-2">
                  <div className="font-bold text-text-primary flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-brand" />
                    <span>คำตอบแนะนำแบบเรียลไทม์</span>
                  </div>
                  {liveAssist.suggestedReplies.map((opt, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-bg-subtle border border-border space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-brand text-[11px]">{opt.label}</span>
                        <button
                          type="button"
                          onClick={() => handleUseReply(opt.text)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>ใช้คำตอบนี้</span>
                        </button>
                      </div>
                      <p className="text-text-primary leading-relaxed">{opt.text}</p>
                    </div>
                  ))}
                </div>
              )}

              {liveTranscript.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-divider">
                  <div className="text-[11px] font-semibold text-text-secondary">บทสนทนาสดล่าสุด</div>
                  {liveTranscript.slice(-5).map((turn, i) => (
                    <div key={i} className="p-2 rounded-lg bg-bg-muted text-[11px]">
                      <span className="font-bold text-text-primary">
                        {turn.speaker === 'agent' ? 'เจ้าหน้าที่: ' : 'ผู้โทร: '}
                      </span>
                      <span className="text-text-primary">{turn.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <VoiceAssistDirectoryTab
              siteId={siteId}
              onChangeSite={setSiteId}
              onTransfer={(name, ext) => void handleTransfer(name, ext)}
              isTransferring={isTransferring}
            />
          )}
        </div>

        <div className="px-4 py-3 border-t border-divider bg-bg-subtle flex items-center justify-between gap-2">
          <span className="text-[11px] text-text-secondary">จบสายแล้วส่งเข้า AI Summary & QA 100%</span>
          <button
            type="button"
            disabled={isWrappingUp}
            onClick={() => void handleAutoWrapUp()}
            className="px-3.5 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {isWrappingUp ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>จบสาย & สรุปอัตโนมัติ</span>
          </button>
        </div>
      </div>
    </div>
  );
};
