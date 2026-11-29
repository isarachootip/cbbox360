import type {
  CreditAccount,
  CreditLimitRequest,
  Customer,
  Deal,
  DealStage,
  Ticket,
  TierType,
} from './index';

export type DashboardTimeRange = '7d' | '30d' | '90d' | 'ytd';

export type DashboardTabId = 'overview' | 'sales' | 'service' | 'customer_credit';

export type ExecutiveAlertSeverity = 'danger' | 'warning' | 'info';

export type ExecutiveAlertKind =
  | 'credit_approval'
  | 'sla_breach'
  | 'stalled_deal'
  | 'churn_vip'
  | 'dsr_pending';

export interface ExecutiveAlertItem {
  id: string;
  kind: ExecutiveAlertKind;
  severity: ExecutiveAlertSeverity;
  statusLabel: string;
  title: string;
  subtitle: string;
  metricLabel: string;
  route: string;
  creditRequestId?: string;
}

export interface TrendPoint {
  label: string;
  revenue: number;
  cases: number;
}

export interface FunnelStageMetric {
  stage: DealStage;
  count: number;
  value: number;
  weightedValue: number;
  sharePercent: number;
}

export interface ChannelMetric {
  channel: string;
  count: number;
  value: number;
  sharePercent: number;
}

export interface OwnerPerformanceRow {
  ownerName: string;
  ownerInitials: string;
  wonValue: number;
  wonCount: number;
  openValue: number;
  openCount: number;
  winRatePercent: number;
}

export interface SalesMetrics {
  closedWonValue: number;
  closedWonCount: number;
  openPipelineValue: number;
  weightedPipelineValue: number;
  openDealCount: number;
  winRatePercent: number;
  avgWonDealValue: number;
  funnel: FunnelStageMetric[];
  byChannel: ChannelMetric[];
  owners: OwnerPerformanceRow[];
  stalledDeals: Deal[];
}

export interface StatusBreakdownRow {
  status: string;
  count: number;
  sharePercent: number;
}

export interface AgentWorkloadRow {
  agentName: string;
  openCases: number;
  overdueCases: number;
  activeChats: number;
  completedCalls: number;
}

export interface ServiceMetrics {
  totalCases: number;
  openCases: number;
  overdueCases: number;
  warningCases: number;
  resolvedCases: number;
  slaCompliancePercent: number;
  statusBreakdown: StatusBreakdownRow[];
  priorityBreakdown: StatusBreakdownRow[];
  inboxTotal: number;
  inboxOpen: number;
  inboxPending: number;
  inboxUnreadTotal: number;
  botContainedConversations: number;
  botContainmentRatePercent: number;
  channelMix: ChannelMetric[];
  voiceTotalCalls: number;
  voiceInbound: number;
  voiceOutbound: number;
  voiceMissed: number;
  voiceActive: number;
  agentWorkloads: AgentWorkloadRow[];
  overdueTicketList: Ticket[];
}

export interface TierDistributionRow {
  tier: TierType;
  count: number;
  sharePercent: number;
  totalSpend12M: number;
  color: string;
}

export interface CreditAgingBucket {
  aging: CreditAccount['aging'];
  count: number;
  overdueAmount: number;
  sharePercent: number;
  isDanger: boolean;
}

export interface CustomerCreditMetrics {
  totalCustomers: number;
  corporateCount: number;
  totalLtv: number;
  totalSpend12M: number;
  highChurnCount: number;
  mediumChurnCount: number;
  lowChurnCount: number;
  tierDistribution: TierDistributionRow[];
  atRiskVipCustomers: Customer[];
  marketingOptInRatePercent: number;
  pendingDsrCount: number;
  overdueDsrCount: number;
  creditEntitled: boolean;
  totalCreditLimit: number;
  totalCreditUsed: number;
  creditUtilizationPercent: number;
  totalOverdueAmount: number;
  agingBuckets: CreditAgingBucket[];
  pendingCreditRequests: CreditLimitRequest[];
}

export interface ExecutiveDashboardSnapshot {
  timeRange: DashboardTimeRange;
  sales: SalesMetrics;
  service: ServiceMetrics;
  customerCredit: CustomerCreditMetrics;
  alerts: ExecutiveAlertItem[];
  trends: TrendPoint[];
}
