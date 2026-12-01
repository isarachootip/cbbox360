import React, { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { CallAiAnalysis } from '../../types';

interface CallQaTabContentProps {
  aiAnalysis: CallAiAnalysis;
  reviewerName: string;
  onConfirmHodReview: (note: string) => void;
}

export const CallQaTabContent: React.FC<CallQaTabContentProps> = ({
  aiAnalysis,
  reviewerName,
  onConfirmHodReview,
}) => {
  const [hodNote, setHodNote] = useState('');
  const { qaCriteria, hodReview, riskReasons } = aiAnalysis;

  const handleConfirm = () => {
    onConfirmHodReview(hodNote);
    setHodNote('');
  };

  return (
    <>
      {riskReasons.length > 0 && (
        <div className="p-3.5 rounded-xl border border-rose-200 bg-white space-y-1.5">
          <div className="font-bold text-rose-600 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>ประเด็นความเสี่ยงที่ AI ตรวจพบ</span>
          </div>
          <ul className="list-disc list-inside text-text-primary space-y-0.5">
            {riskReasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="border border-border rounded-xl divide-y divide-divider">
        {qaCriteria.map((item) => (
          <div key={item.key} className="p-3.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-text-primary">
                {item.label}
                {item.critical && (
                  <span className="ml-1.5 text-[10px] text-rose-600 font-bold">*สำคัญ</span>
                )}
              </span>
              <span
                className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
                  item.passed ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    item.passed ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                <span>
                  {item.passed ? `ผ่าน (+${item.weight})` : `ไม่ผ่าน (0/${item.weight})`}
                </span>
              </span>
            </div>
            <p className="text-[11px] text-text-secondary">{item.evidence}</p>
          </div>
        ))}
      </div>

      <div className="p-4 rounded-xl bg-bg-subtle border border-border space-y-2.5">
        <div className="font-bold text-text-primary flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-brand" />
          <span>การตรวจสอบโดย HOD / Supervisor</span>
        </div>
        {hodReview?.reviewed ? (
          <div className="text-[11px] text-emerald-700 space-y-0.5">
            <div className="font-semibold">
              ตรวจสอบแล้วโดย {hodReview.reviewerName || reviewerName}
            </div>
            {hodReview.note && (
              <div className="text-text-secondary">หมายเหตุ: {hodReview.note}</div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <input
              type="text"
              value={hodNote}
              onChange={(e) => setHodNote(e.target.value)}
              placeholder="บันทึกข้อเสนอแนะสำหรับเจ้าหน้าที่ (ถ้ามี)..."
              className="w-full px-3 py-1.5 bg-white border border-border rounded-lg text-xs focus:outline-none focus:border-brand"
            />
            <button
              type="button"
              onClick={handleConfirm}
              className="px-3.5 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-semibold transition-colors"
            >
              ยืนยัน HOD ตรวจสอบสายนี้แล้ว
            </button>
          </div>
        )}
      </div>
    </>
  );
};
