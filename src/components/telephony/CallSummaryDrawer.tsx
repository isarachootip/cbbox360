import React, { useState } from 'react';
import { X, Sparkles, ShieldCheck, FileText } from 'lucide-react';
import type { CallLogRecord } from '../../types';
import { getHospitalSiteLabel } from '../../domain/telephony/callQaEngine';
import { CallRiskBadge, CallSentimentBadge } from './CallQaStatusIndicator';
import { CallQaTabContent } from './CallQaTabContent';
import { ChatbotContextBridgeCard } from './ChatbotContextBridgeCard';

interface CallSummaryDrawerProps {
  call: CallLogRecord | null;
  reviewerName: string;
  onClose: () => void;
  onMarkHodReviewed: (callLogId: string, reviewerName: string, note?: string) => void;
}

type DrawerTab = 'summary' | 'qa' | 'transcript';

export const CallSummaryDrawer: React.FC<CallSummaryDrawerProps> = ({
  call,
  reviewerName,
  onClose,
  onMarkHodReviewed,
}) => {
  const [activeTab, setActiveTab] = useState<DrawerTab>('summary');

  if (!call || !call.aiAnalysis) return null;

  const { aiAnalysis } = call;
  const { checklist } = aiAnalysis;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35">
      <div className="w-full max-w-[490px] bg-white h-full shadow-2xl border-l border-border flex flex-col">
        <div className="px-5 py-4 border-b border-divider flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand" />
              <h3 className="text-sm font-bold text-text-primary">AI Call Summary & QA 100%</h3>
            </div>
            <p className="text-[11px] text-text-secondary mt-0.5">
              {call.customerName || call.phone} · {getHospitalSiteLabel(call.siteId)}
              {call.department ? ` · ${call.department}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-secondary hover:bg-bg-subtle hover:text-text-primary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-2.5 bg-bg-subtle border-b border-divider flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <span className="font-mono font-bold text-text-primary">
              QA Score: {aiAnalysis.qaScore}/100
            </span>
            <CallRiskBadge riskLevel={aiAnalysis.riskLevel} compact />
          </div>
          <CallSentimentBadge sentiment={aiAnalysis.sentiment} />
        </div>

        <div className="px-5 border-b border-divider flex items-center gap-4 text-xs font-semibold">
          {(
            [
              { id: 'summary', label: 'Call Notes & Checklist', icon: Sparkles },
              { id: 'qa', label: 'ผลตรวจ QA 100%', icon: ShieldCheck },
              { id: 'transcript', label: 'Transcript', icon: FileText },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`py-2.5 border-b-2 inline-flex items-center gap-1.5 transition-colors ${
                activeTab === id
                  ? 'border-brand text-brand'
                  : 'border-transparent text-text-secondary hover:text-text-primary'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-4 text-xs">
          {activeTab === 'summary' && (
            <>
              <ChatbotContextBridgeCard phone={call.phone} customerId={call.customerId} />

              <div className="p-3.5 rounded-xl bg-bg-subtle border border-border space-y-1.5">
                <div className="font-bold text-text-primary">บันทึกการโทรอัตโนมัติ (Call Notes)</div>
                <p className="text-text-primary leading-relaxed">{aiAnalysis.summary}</p>
              </div>

              <div className="border border-border rounded-xl p-4 space-y-2.5">
                <div className="font-bold text-text-primary">Hospital Call Checklist</div>
                <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-bg-muted">
                    <div className="text-text-secondary">การนัดหมาย</div>
                    <div className="font-semibold text-text-primary mt-0.5">
                      {checklist.appointmentNeeded ? 'ต้องนัดหมาย / ตรวจรักษา' : 'สอบถามข้อมูลทั่วไป'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-bg-muted">
                    <div className="text-text-secondary">วันและเวลา</div>
                    <div className="font-semibold text-text-primary mt-0.5">
                      {checklist.appointmentDateTime || '—'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-bg-muted">
                    <div className="text-text-secondary">แพทย์ผู้ตรวจ</div>
                    <div className="font-semibold text-text-primary mt-0.5">
                      {checklist.doctorName || '—'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-bg-muted">
                    <div className="text-text-secondary">สิทธิ / ประกัน</div>
                    <div className="font-semibold text-text-primary mt-0.5">
                      {checklist.insuranceOrCoverage || '—'}
                    </div>
                  </div>
                </div>

                {checklist.followUpItems.length > 0 && (
                  <div className="pt-2 border-t border-divider">
                    <div className="text-[11px] font-semibold text-text-secondary mb-1.5">
                      เรื่องที่ต้องติดตาม (Follow-up)
                    </div>
                    <ul className="space-y-1 text-text-primary list-disc list-inside">
                      {checklist.followUpItems.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'qa' && (
            <CallQaTabContent
              aiAnalysis={aiAnalysis}
              reviewerName={reviewerName}
              onConfirmHodReview={(note) => onMarkHodReviewed(call.id, reviewerName, note)}
            />
          )}

          {activeTab === 'transcript' && (
            <div className="space-y-2.5">
              {call.transcript && call.transcript.length > 0 ? (
                call.transcript.map((turn, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border ${
                      turn.speaker === 'agent'
                        ? 'bg-bg-subtle border-border ml-4'
                        : 'bg-white border-border mr-4'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-semibold text-text-secondary mb-1">
                      <span>{turn.speaker === 'agent' ? `เจ้าหน้าที่ (${call.agentName})` : 'ผู้โทร'}</span>
                      {turn.timestamp && <span className="font-mono">{turn.timestamp}</span>}
                    </div>
                    <p className="text-text-primary leading-relaxed">{turn.text}</p>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-text-secondary">ไม่มีบันทึก Transcript สำหรับสายนี้</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
