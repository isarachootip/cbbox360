import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { ServiceMetrics } from '../../types/dashboard';
import { KpiTile } from '../common/KpiTile';
import { StatusBadge } from '../common/StatusBadge';
import { HorizontalBarList } from './charts/HorizontalBarList';
import { VoiceSummaryCard } from './VoiceSummaryCard';

interface ServiceOmnichannelTabProps {
  service: ServiceMetrics;
  onNavigate: (route: string) => void;
}

export const ServiceOmnichannelTab: React.FC<ServiceOmnichannelTabProps> = ({
  service,
  onNavigate,
}) => {
  const statusItems = service.statusBreakdown.map((row) => ({
    id: row.status,
    label: row.status,
    valueLabel: `${row.count} เคส`,
    secondaryLabel: `${row.sharePercent}%`,
    percent: row.sharePercent,
    barColorClass:
      row.status === 'Resolved' || row.status === 'Closed'
        ? 'bg-emerald-500'
        : row.status === 'Pending'
          ? 'bg-amber-500'
          : row.status === 'Waiting'
            ? 'bg-purple-500'
            : 'bg-brand',
  }));

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile
          label="อัตราปิดเคสตาม SLA"
          value={`${service.slaCompliancePercent}%`}
          subValue={`ทั้งหมด ${service.totalCases} เคส · ปิดแล้ว ${service.resolvedCases}`}
          variant={service.slaCompliancePercent >= 85 ? 'success' : 'warning'}
          onClick={() => onNavigate('/cases')}
        />
        <KpiTile
          label="เคสเกินกำหนด SLA"
          value={service.overdueCases}
          subValue={`ใกล้ครบกำหนด (Warning) ${service.warningCases} เคส`}
          variant={service.overdueCases > 0 ? 'danger' : 'success'}
          onClick={() => onNavigate('/cases')}
        />
        <KpiTile
          label="Omnichannel Inbox Backlog"
          value={service.inboxOpen + service.inboxPending}
          subValue={`ข้อความยังไม่อ่าน ${service.inboxUnreadTotal} · ทั้งหมด ${service.inboxTotal} แชท`}
          variant={service.inboxUnreadTotal > 5 ? 'warning' : 'default'}
          onClick={() => onNavigate('/inbox')}
        />
        <KpiTile
          label="AI Bot Containment Rate"
          value={`${service.botContainmentRatePercent}%`}
          subValue={`บอทช่วยตอบ ${service.botContainedConversations}/${service.inboxTotal} ห้องแชท`}
          variant="highlight"
          onClick={() => onNavigate('/inbox')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <HorizontalBarList
          title="สัดส่วนเคสตามสถานะ (Service Case Breakdown)"
          subtitle="สรุปสถานะเคสทั้งหมดใน Tenant ปัจจุบัน"
          items={statusItems}
          emptyMessage="ยังไม่มีรายการเคสบริการ"
          onItemClick={() => onNavigate('/cases')}
        />
        <VoiceSummaryCard
          inbound={service.voiceInbound}
          outbound={service.voiceOutbound}
          missed={service.voiceMissed}
          totalCalls={service.voiceTotalCalls}
          activeCalls={service.voiceActive}
          onNavigate={onNavigate}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6 bg-white rounded-card border border-border shadow-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-text-primary">เคสที่เกิน SLA ต้องเร่งปิด</h3>
              <p className="text-xs text-text-secondary mt-0.5">รายการเคสที่ยังไม่ปิดและเกินเวลาที่กำหนด</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/cases')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover cursor-pointer"
            >
              ดูเคสทั้งหมด <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {service.overdueTicketList.length === 0 ? (
            <div className="py-8 text-center text-xs text-emerald-700 bg-bg-subtle rounded-xl border border-dashed border-border">
              ไม่มีเคสเกิน SLA ค้างอยู่ในขณะนี้
            </div>
          ) : (
            <div className="divide-y divide-divider">
              {service.overdueTicketList.slice(0, 5).map((ticket) => (
                <div key={ticket.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-brand-deep">{ticket.id}</span>
                      <StatusBadge status="Overdue" />
                      <span className="text-xs font-medium text-text-primary truncate">{ticket.title}</span>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5 truncate">
                      {ticket.customerName} · ผู้รับผิดชอบ {ticket.assignee}
                    </p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-rose-600 flex-shrink-0">
                    {ticket.slaFormatted}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="xl:col-span-6 bg-white rounded-card border border-border shadow-card p-5">
          <h3 className="text-sm font-semibold text-text-primary">ภาระงานรายเจ้าหน้าที่ (Agent Workload)</h3>
          <p className="text-xs text-text-secondary mt-0.5 mb-4">
            จำนวนเคสเปิด, เคสเกิน SLA, แชทที่ดูแล และสายโทรที่ปิดสำเร็จ
          </p>

          {service.agentWorkloads.length === 0 ? (
            <div className="py-8 text-center text-xs text-text-secondary bg-bg-subtle rounded-xl border border-dashed border-border">
              ยังไม่มีข้อมูลภาระงานเจ้าหน้าที่
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-text-secondary bg-bg-muted">
                    <th className="py-2.5 px-3 font-semibold">เจ้าหน้าที่</th>
                    <th className="py-2.5 px-3 font-semibold text-right">เคสเปิด</th>
                    <th className="py-2.5 px-3 font-semibold text-right">เกิน SLA</th>
                    <th className="py-2.5 px-3 font-semibold text-right">แชทค้าง</th>
                    <th className="py-2.5 px-3 font-semibold text-right">สายโทรจบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {service.agentWorkloads.map((row) => (
                    <tr key={row.agentName} className="hover:bg-bg-subtle/60">
                      <td className="py-2.5 px-3 font-medium text-text-primary">{row.agentName}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.openCases}</td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono tabular-nums font-semibold ${
                          row.overdueCases > 0 ? 'text-rose-600' : 'text-text-secondary'
                        }`}
                      >
                        {row.overdueCases}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.activeChats}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700">
                        {row.completedCalls}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
