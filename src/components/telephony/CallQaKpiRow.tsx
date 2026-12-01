import React from 'react';
import { KpiTile } from '../common/KpiTile';
import type { CallQaDashboardStats } from '../../types';

interface CallQaKpiRowProps {
  stats: CallQaDashboardStats;
}

export const CallQaKpiRow: React.FC<CallQaKpiRowProps> = ({ stats }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      <KpiTile
        label="ครอบคลุมการตรวจ AI QA"
        value={`${stats.coveragePercent}%`}
        subValue={`${stats.analyzedCalls}/${stats.totalCalls} สาย`}
        variant={stats.coveragePercent === 100 ? 'success' : 'default'}
      />
      <KpiTile
        label="คะแนนคุณภาพเฉลี่ย (QA Score)"
        value={stats.analyzedCalls > 0 ? stats.averageQaScore : '—'}
        subValue="เต็ม 100"
        variant={stats.averageQaScore >= 85 ? 'success' : stats.averageQaScore >= 65 ? 'warning' : 'danger'}
      />
      <KpiTile
        label="สายเสี่ยงสูงรอ HOD ตรวจ"
        value={stats.pendingHodReviewCount}
        subValue={`จากทั้งหมด ${stats.highRiskCount} สายเสี่ยง`}
        variant={stats.pendingHodReviewCount > 0 ? 'danger' : 'success'}
      />
      <KpiTile
        label="HOD ตรวจสอบแล้ว"
        value={stats.reviewedCount}
        subValue="สายเสี่ยงสูง"
        variant="default"
      />
    </div>
  );
};
