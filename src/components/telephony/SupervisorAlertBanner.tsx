import React from 'react';
import { AlertTriangle, Check, Headphones } from 'lucide-react';
import { useTelephony } from '../../context/TelephonyContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getHospitalSiteLabel } from '../../domain/telephony/callQaEngine';

export const SupervisorAlertBanner: React.FC = () => {
  const { supervisorAlerts, acknowledgeSupervisorAlert, setIsAssistOpen } = useTelephony();
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const activeAlerts = supervisorAlerts.filter((a) => !a.acknowledged);
  if (activeAlerts.length === 0) return null;

  const latest = activeAlerts[0];
  const reviewerName = currentUser?.name || 'HOD / Supervisor';

  const handleAcknowledge = () => {
    acknowledgeSupervisorAlert(latest.id, reviewerName);
    showToast('รับทราบการแจ้งเตือนสายเสี่ยงสูงเรียบร้อยแล้ว', 'success');
  };

  return (
    <div className="bg-white border-b border-rose-200 border-l-4 border-l-rose-500 px-4 py-2.5 shadow-xs z-30 flex-shrink-0">
      <div className="max-w-[1640px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5 sm:mt-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 font-bold text-rose-600">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <span>HOD / Supervisor Alert · พบสายเสี่ยงสูงระหว่างสนทนา</span>
              </span>
              <span className="font-mono font-semibold text-text-primary">
                {latest.callerName || latest.callerPhone}
              </span>
              <span className="text-text-secondary">
                · เจ้าหน้าที่: {latest.agentName} · {getHospitalSiteLabel(latest.siteId)}
              </span>
            </div>
            <div className="text-[11px] text-text-secondary truncate mt-0.5">
              {latest.reason} — &ldquo;{latest.latestUtterance}&rdquo;
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsAssistOpen(true)}
            className="px-3 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>เปิด AI Assist ดูแลสาย</span>
          </button>
          <button
            type="button"
            onClick={handleAcknowledge}
            className="px-2.5 py-1.5 border border-border hover:bg-bg-subtle text-text-primary rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            <span>รับทราบ</span>
          </button>
        </div>
      </div>
    </div>
  );
};
