import type {
  CustomerCreditMetrics,
  DashboardTimeRange,
  ExecutiveAlertItem,
  ExecutiveAlertSeverity,
  SalesMetrics,
  ServiceMetrics,
  TrendPoint,
} from '../../types/dashboard';

interface BuildAlertsInput {
  sales: SalesMetrics;
  service: ServiceMetrics;
  customerCredit: CustomerCreditMetrics;
}

interface BuildTrendInput {
  timeRange: DashboardTimeRange;
  sales: SalesMetrics;
  service: ServiceMetrics;
}

const SEVERITY_RANK: Record<ExecutiveAlertSeverity, number> = {
  danger: 0,
  warning: 1,
  info: 2,
};

const formatBaht = (amount: number): string =>
  `฿${Math.round(amount).toLocaleString('th-TH')}`;

export const buildExecutiveAlerts = ({
  sales,
  service,
  customerCredit,
}: BuildAlertsInput): ExecutiveAlertItem[] => {
  const alerts: ExecutiveAlertItem[] = [];

  if (customerCredit.creditEntitled) {
    customerCredit.pendingCreditRequests.forEach((req) => {
      alerts.push({
        id: `alert-credit-${req.id}`,
        kind: 'credit_approval',
        severity: 'warning',
        statusLabel: 'Pending',
        title: `คำขอเพิ่มวงเงิน: ${req.customerName}`,
        subtitle: `${formatBaht(req.currentLimit)} → ${formatBaht(req.requestedLimit)} · ชำระตรงเวลา ${req.onTimePaymentRate}%`,
        metricLabel: `+${formatBaht(req.requestedLimit - req.currentLimit)}`,
        route: '/credit',
        creditRequestId: req.id,
      });
    });
  }

  service.overdueTicketList.slice(0, 3).forEach((ticket) => {
    alerts.push({
      id: `alert-sla-${ticket.id}`,
      kind: 'sla_breach',
      severity: 'danger',
      statusLabel: 'Overdue',
      title: `เคสเกิน SLA: ${ticket.id} — ${ticket.title}`,
      subtitle: `${ticket.customerName} · ผู้รับผิดชอบ ${ticket.assignee}`,
      metricLabel: ticket.slaFormatted,
      route: '/cases',
    });
  });

  if (customerCredit.overdueDsrCount > 0 || customerCredit.pendingDsrCount > 0) {
    const hasOverdue = customerCredit.overdueDsrCount > 0;
    alerts.push({
      id: 'alert-dsr-summary',
      kind: 'dsr_pending',
      severity: hasOverdue ? 'danger' : 'warning',
      statusLabel: hasOverdue ? 'Overdue' : 'Pending',
      title: hasOverdue
        ? `คำขอ PDPA (DSR) เกินกำหนด ${customerCredit.overdueDsrCount} รายการ`
        : `คำขอ PDPA (DSR) รอดำเนินการ ${customerCredit.pendingDsrCount} รายการ`,
      subtitle: 'ต้องดำเนินการให้เสร็จภายในกรอบเวลา SLA ตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล',
      metricLabel: `${customerCredit.pendingDsrCount} รายการ`,
      route: '/consent',
    });
  }

  sales.stalledDeals.slice(0, 2).forEach((deal) => {
    alerts.push({
      id: `alert-deal-${deal.id}`,
      kind: 'stalled_deal',
      severity: 'warning',
      statusLabel: 'Waiting',
      title: `ดีลค้างนาน: ${deal.title}`,
      subtitle: `${deal.customerName} · Stage ${deal.stage} (${deal.ownerName})`,
      metricLabel: `${formatBaht(deal.value)} · ${deal.daysInStage} วัน`,
      route: '/pipeline',
    });
  });

  customerCredit.atRiskVipCustomers
    .filter((c) => c.churnRisk === 'สูง')
    .slice(0, 2)
    .forEach((cust) => {
      alerts.push({
        id: `alert-churn-${cust.id}`,
        kind: 'churn_vip',
        severity: 'danger',
        statusLabel: 'Danger',
        title: `ลูกค้าเสี่ยง Churn สูง: ${cust.name}`,
        subtitle: `Tier ${cust.tier} · ซื้อล่าสุด ${cust.lastOrderDaysAgo} วันที่แล้ว`,
        metricLabel: `LTV ${formatBaht(cust.lifetimeValue)}`,
        route: `/customers/${cust.id}`,
      });
    });

  return alerts.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
};

const TIME_RANGE_CONFIG: Record<
  DashboardTimeRange,
  { labels: readonly string[]; revWeights: readonly number[]; caseWeights: readonly number[]; scale: number }
> = {
  '7d': {
    labels: ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'],
    revWeights: [0.12, 0.16, 0.14, 0.19, 0.21, 0.1, 0.08],
    caseWeights: [0.16, 0.18, 0.15, 0.17, 0.16, 0.1, 0.08],
    scale: 0.35,
  },
  '30d': {
    labels: ['1–5', '6–10', '11–15', '16–20', '21–25', '26–30'],
    revWeights: [0.14, 0.16, 0.15, 0.18, 0.17, 0.2],
    caseWeights: [0.17, 0.15, 0.19, 0.16, 0.18, 0.15],
    scale: 1,
  },
  '90d': {
    labels: ['เดือน 1 ต้น', 'เดือน 1 ปลาย', 'เดือน 2 ต้น', 'เดือน 2 ปลาย', 'เดือน 3 ต้น', 'เดือน 3 ปลาย'],
    revWeights: [0.13, 0.15, 0.16, 0.17, 0.18, 0.21],
    caseWeights: [0.16, 0.17, 0.15, 0.18, 0.17, 0.17],
    scale: 2.6,
  },
  ytd: {
    labels: ['ม.ค.–ก.พ.', 'มี.ค.–เม.ย.', 'พ.ค.–มิ.ย.', 'ก.ค.–ส.ค.', 'ก.ย.–ต.ค.', 'พ.ย.–ธ.ค.'],
    revWeights: [0.13, 0.15, 0.16, 0.17, 0.19, 0.2],
    caseWeights: [0.15, 0.16, 0.18, 0.17, 0.17, 0.17],
    scale: 5.2,
  },
};

export const buildExecutiveTrendSeries = ({
  timeRange,
  sales,
  service,
}: BuildTrendInput): TrendPoint[] => {
  const cfg = TIME_RANGE_CONFIG[timeRange];
  const baseRevenue = Math.round(
    (sales.closedWonValue + sales.weightedPipelineValue * 0.4) * cfg.scale
  );
  const baseCases = Math.round((service.totalCases + service.inboxTotal) * cfg.scale);

  return cfg.labels.map((label, idx) => ({
    label,
    revenue: baseRevenue > 0 ? Math.round(baseRevenue * cfg.revWeights[idx]) : 0,
    cases: baseCases > 0 ? Math.max(1, Math.round(baseCases * cfg.caseWeights[idx])) : 0,
  }));
};
