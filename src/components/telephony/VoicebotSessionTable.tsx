import React from 'react';
import { ExternalLink, PhoneForwarded } from 'lucide-react';
import type { VoicebotActionType, VoicebotCallSessionLog } from '../../types';
import { getHospitalSiteLabel } from '../../domain/telephony/callQaEngine';

interface VoicebotSessionTableProps {
  sessions: VoicebotCallSessionLog[];
  onHandOffToScreenPop: (session: VoicebotCallSessionLog) => void;
}

const ACTION_BADGE: Record<VoicebotActionType, { dot: string; text: string; label: string }> = {
  self_service: { dot: 'bg-emerald-500', text: 'text-emerald-600', label: 'Self-Service อัตโนมัติ' },
  route_queue: { dot: 'bg-blue-500', text: 'text-blue-600', label: 'ส่งเข้าคิวแผนก' },
  emergency_transfer: { dot: 'bg-rose-500', text: 'text-rose-600', label: 'โอนสายด่วน ER' },
};

export const VoicebotSessionTable: React.FC<VoicebotSessionTableProps> = ({
  sessions,
  onHandOffToScreenPop,
}) => {
  return (
    <div className="bg-white border border-border rounded-card shadow-card overflow-hidden">
      <div className="px-5 py-3.5 border-b border-divider flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-sm text-text-primary">
          <PhoneForwarded className="w-4 h-4 text-brand" />
          <span>ประวัติการคัดกรองสายเข้าโดย AI Voicebot (Smart IVR Logs)</span>
        </div>
        <span className="text-xs font-mono text-text-secondary">{sessions.length} สาย</span>
      </div>

      {sessions.length === 0 ? (
        <div className="p-6 text-center text-xs text-text-secondary">
          ยังไม่มีรายการรับสายผ่าน AI Voicebot — ลองกดปุ่มตัวอย่างภาษา ไทย / EN / RU / ZH ด้านบนเพื่อทดสอบ
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-bg-muted border-b border-border text-text-secondary font-semibold">
                <th className="py-2.5 px-4">เวลา / เบอร์โทร</th>
                <th className="py-2.5 px-4">ภาษา / คำพูดผู้โทร</th>
                <th className="py-2.5 px-4">Intent & คิวปลายทาง</th>
                <th className="py-2.5 px-4">การดำเนินการ</th>
                <th className="py-2.5 px-4 text-right">ส่งต่อเจ้าหน้าที่</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {sessions.map((item) => {
                const badge = ACTION_BADGE[item.decision.action];
                return (
                  <tr key={item.id} className="hover:bg-bg-subtle/60 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono font-medium text-text-primary">{item.timestamp}</div>
                      <div className="text-[11px] font-mono text-text-secondary">
                        {item.callerPhone} {item.hisPatient ? `· ${item.hisPatient.hn}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-semibold text-brand text-[11px]">
                        {item.decision.languageLabel} · {getHospitalSiteLabel(item.siteId)}
                      </div>
                      <div className="text-text-primary line-clamp-1">&ldquo;{item.spokenInput}&rdquo;</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-text-primary">{item.decision.intentLabel}</div>
                      <div className="text-[11px] text-text-secondary">
                        {item.decision.targetQueueName} (Ext {item.decision.targetQueueExt})
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 font-semibold ${badge.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                        <span>{badge.label}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onHandOffToScreenPop(item)}
                        className="px-2.5 py-1.5 border border-border hover:bg-bg-subtle rounded-lg text-[11px] font-semibold text-brand inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>เปิด Screen-Pop</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
