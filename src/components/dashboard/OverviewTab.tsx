import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { ExecutiveDashboardSnapshot } from '../../types/dashboard';
import { KpiTile } from '../common/KpiTile';
import { ActionableAlertsPanel } from './ActionableAlertsPanel';
import { TrendAreaChart } from './charts/TrendAreaChart';
import { DonutBreakdownChart } from './charts/DonutBreakdownChart';
import { HorizontalBarList } from './charts/HorizontalBarList';

interface OverviewTabProps {
  snapshot: ExecutiveDashboardSnapshot;
  onNavigate: (route: string) => void;
  onOpenCreditDecision: (requestId: string, decision: 'approve' | 'reject') => void;
}

const formatBaht = (n: number): string => `฿${Math.round(n).toLocaleString('th-TH')}`;

export const OverviewTab: React.FC<OverviewTabProps> = ({
  snapshot,
  onNavigate,
  onOpenCreditDecision,
}) => {
  const { sales, service, customerCredit, alerts, trends } = snapshot;

  const fourthTile = customerCredit.creditEntitled
    ? {
        label: 'ยอดค้างชำระสินเชื่อ (Overdue)',
        value: formatBaht(customerCredit.totalOverdueAmount),
        subValue: `รออนุมัติ ${customerCredit.pendingCreditRequests.length} คำขอ · ใช้ไป ${customerCredit.creditUtilizationPercent}%`,
        variant: (customerCredit.totalOverdueAmount > 0 ? 'warning' : 'success') as
          | 'warning'
          | 'success',
        route: '/credit',
      }
    : {
        label: 'คำขอ PDPA (DSR) ค้างดำเนินการ',
        value: customerCredit.pendingDsrCount,
        subValue: `Opt-in การตลาด ${customerCredit.marketingOptInRatePercent}%`,
        variant: (customerCredit.overdueDsrCount > 0 ? 'danger' : 'default') as
          | 'danger'
          | 'default',
        route: '/consent',
      };

  const tierSlices = customerCredit.tierDistribution.map((row) => ({
    id: row.tier,
    label: row.tier,
    value: row.count,
    color: row.color,
  }));

  const channelItems = service.channelMix.slice(0, 5).map((ch) => ({
    id: ch.channel,
    label: ch.channel,
    valueLabel: `${ch.count} รายการ`,
    secondaryLabel: `${ch.sharePercent}%`,
    percent: ch.sharePercent,
    barColorClass:
      ch.channel === 'LINE'
        ? 'bg-emerald-500'
        : ch.channel === 'Facebook'
          ? 'bg-blue-500'
          : 'bg-brand',
    dotColorClass:
      ch.channel === 'LINE'
        ? 'bg-emerald-500'
        : ch.channel === 'Facebook'
          ? 'bg-blue-500'
          : 'bg-brand',
  }));

  return (
    <div className="flex flex-col gap-5">
      {/* Row 1: Executive Pulse KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile
          label="ยอดปิดการขาย & Weighted Pipeline"
          value={formatBaht(sales.closedWonValue)}
          subValue={`Pipeline ถ่วงน้ำหนัก ${formatBaht(sales.weightedPipelineValue)} · Win ${sales.winRatePercent}%`}
          variant="highlight"
          rightElement={<ArrowUpRight className="w-4 h-4 text-brand" />}
          onClick={() => onNavigate('/pipeline')}
        />
        <KpiTile
          label="มูลค่าลูกค้าสะสม (Total LTV)"
          value={formatBaht(customerCredit.totalLtv)}
          subValue={`${customerCredit.totalCustomers} ราย · เสี่ยง Churn สูง ${customerCredit.highChurnCount} ราย`}
          variant={customerCredit.highChurnCount > 0 ? 'warning' : 'default'}
          rightElement={<ArrowUpRight className="w-4 h-4 text-text-muted" />}
          onClick={() => onNavigate('/customers')}
        />
        <KpiTile
          label="อัตราปิดเคสตาม SLA"
          value={`${service.slaCompliancePercent}%`}
          subValue={`เปิดอยู่ ${service.openCases} · เกิน SLA ${service.overdueCases} · Bot ช่วยตอบ ${service.botContainmentRatePercent}%`}
          variant={service.overdueCases > 0 ? 'danger' : 'success'}
          rightElement={<ArrowUpRight className="w-4 h-4 text-text-muted" />}
          onClick={() => onNavigate('/cases')}
        />
        <KpiTile
          label={fourthTile.label}
          value={fourthTile.value}
          subValue={fourthTile.subValue}
          variant={fourthTile.variant}
          rightElement={<ArrowUpRight className="w-4 h-4 text-text-muted" />}
          onClick={() => onNavigate(fourthTile.route)}
        />
      </div>

      {/* Row 2: Actionable Alerts + Revenue & Service Trend */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6">
          <ActionableAlertsPanel
            alerts={alerts}
            onNavigate={onNavigate}
            onOpenCreditDecision={onOpenCreditDecision}
          />
        </div>
        <div className="xl:col-span-6">
          <TrendAreaChart
            data={trends}
            title="แนวโน้มรายได้เทียบปริมาณงานบริการ"
            subtitle="วางเมาส์บนกราฟเพื่อดูยอดรายได้และปริมาณแชท/เคสในแต่ละช่วง"
          />
        </div>
      </div>

      {/* Row 3: Cross-module Snapshots */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <HorizontalBarList
          title="สัดส่วนช่องทางติดต่อลูกค้า (Omnichannel Mix)"
          subtitle="รวมปริมาณเคส, แชท Inbox และสายโทรศัพท์ 3CX"
          items={channelItems}
          emptyMessage="ยังไม่มีข้อมูลช่องทางติดต่อใน Tenant นี้"
          onItemClick={() => onNavigate('/inbox')}
        />
        <DonutBreakdownChart
          title="โครงสร้างระดับสมาชิก (Customer Tier)"
          subtitle={`ยอดซื้อรวม 12 เดือน ${formatBaht(customerCredit.totalSpend12M)}`}
          centerLabel="ลูกค้าทั้งหมด"
          centerValue={String(customerCredit.totalCustomers)}
          slices={tierSlices}
          onSliceClick={() => onNavigate('/tiers')}
        />
      </div>
    </div>
  );
};
