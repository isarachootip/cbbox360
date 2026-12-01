import React, { useMemo, useState } from 'react';
import { ShieldCheck, Sparkles, Eye } from 'lucide-react';
import type { CallLogRecord, HospitalSiteId } from '../../types';
import {
  HOSPITAL_SITES,
  computeCallQaDashboardStats,
  getHospitalSiteLabel,
} from '../../domain/telephony/callQaEngine';
import { CallQaKpiRow } from './CallQaKpiRow';
import { CallRiskBadge, CallSentimentBadge } from './CallQaStatusIndicator';

interface CallQaDashboardPanelProps {
  callLogs: CallLogRecord[];
  onOpenDrawer: (call: CallLogRecord) => void;
  onOpenAnalyzeModal: () => void;
}

export const CallQaDashboardPanel: React.FC<CallQaDashboardPanelProps> = ({
  callLogs,
  onOpenDrawer,
  onOpenAnalyzeModal,
}) => {
  const [siteFilter, setSiteFilter] = useState<'all' | HospitalSiteId>('all');
  const [highRiskOnly, setHighRiskOnly] = useState(false);

  const siteScopedLogs = useMemo(
    () =>
      siteFilter === 'all'
        ? callLogs
        : callLogs.filter((c) => (c.siteId || 'phuket_dibuk') === siteFilter),
    [callLogs, siteFilter]
  );

  const stats = useMemo(() => computeCallQaDashboardStats(siteScopedLogs), [siteScopedLogs]);

  const analyzedRows = useMemo(() => {
    const withAnalysis = siteScopedLogs.filter((c) => Boolean(c.aiAnalysis));
    return highRiskOnly
      ? withAnalysis.filter((c) => c.aiAnalysis?.riskLevel === 'high')
      : withAnalysis;
  }, [siteScopedLogs, highRiskOnly]);

  return (
    <div className="space-y-4">
      <CallQaKpiRow stats={stats} />

      <div className="bg-white border border-border rounded-card shadow-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-divider flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-brand" />
            <h3 className="text-sm font-bold text-text-primary">
              HOD Call Quality Assurance Queue (ตรวจคุณภาพ 100%)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <select
              value={siteFilter}
              onChange={(e) => setSiteFilter(e.target.value as 'all' | HospitalSiteId)}
              className="px-2.5 py-1.5 border border-border rounded-lg bg-white text-text-primary font-medium"
            >
              <option value="all">ทุกโรงพยาบาล / สาขา</option>
              {HOSPITAL_SITES.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.label}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-1.5 cursor-pointer text-text-primary font-medium">
              <input
                type="checkbox"
                checked={highRiskOnly}
                onChange={(e) => setHighRiskOnly(e.target.checked)}
                className="accent-brand"
              />
              <span>เฉพาะสายเสี่ยงสูง (High Risk)</span>
            </label>

            <button
              type="button"
              onClick={onOpenAnalyzeModal}
              className="px-3 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-lg font-semibold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>วิเคราะห์สายใหม่</span>
            </button>
          </div>
        </div>

        {analyzedRows.length === 0 ? (
          <div className="p-8 text-center text-xs text-text-secondary space-y-2.5">
            <p>ยังไม่มีสายที่ผ่านการวิเคราะห์ AI QA ในเงื่อนไขที่เลือก</p>
            <button
              type="button"
              onClick={onOpenAnalyzeModal}
              className="px-3.5 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg font-semibold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>ทดลองวิเคราะห์สายโรงพยาบาลด้วย AI</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-bg-muted border-b border-border text-text-secondary font-semibold">
                  <th className="py-2.5 px-4">เวลา / เจ้าหน้าที่</th>
                  <th className="py-2.5 px-4">สาขา / แผนก</th>
                  <th className="py-2.5 px-4">ผู้โทร & AI Summary</th>
                  <th className="py-2.5 px-4">คะแนน QA</th>
                  <th className="py-2.5 px-4">ความเสี่ยง / อารมณ์</th>
                  <th className="py-2.5 px-4">สถานะ HOD</th>
                  <th className="py-2.5 px-4 text-right">ตรวจสอบ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {analyzedRows.map((log) => {
                  const qa = log.aiAnalysis!;
                  return (
                    <tr key={log.id} className="hover:bg-bg-subtle/60 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono font-medium text-text-primary">{log.timestamp}</div>
                        <div className="text-[11px] text-text-secondary">{log.agentName}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-text-primary">
                          {getHospitalSiteLabel(log.siteId)}
                        </div>
                        <div className="text-[11px] text-text-secondary">{log.department || '—'}</div>
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-semibold text-text-primary">
                          {log.customerName || log.phone}
                        </div>
                        <div className="text-[11px] text-text-secondary line-clamp-2">{qa.summary}</div>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-text-primary whitespace-nowrap">
                        {qa.qaScore}/100
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap space-y-0.5">
                        <div>
                          <CallRiskBadge riskLevel={qa.riskLevel} compact />
                        </div>
                        <div>
                          <CallSentimentBadge sentiment={qa.sentiment} />
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {qa.hodReview?.reviewed ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>ตรวจแล้ว</span>
                          </span>
                        ) : qa.riskLevel === 'high' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            <span>รอ HOD ตรวจ</span>
                          </span>
                        ) : (
                          <span className="text-text-secondary">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenDrawer(log)}
                          className="px-2.5 py-1.5 border border-border hover:bg-bg-subtle rounded-lg text-[11px] font-semibold text-brand inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" />
                          <span>ดูผล QA & Checklist</span>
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
    </div>
  );
};
