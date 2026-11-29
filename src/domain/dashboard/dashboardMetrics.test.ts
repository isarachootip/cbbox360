import { describe, it, expect } from 'vitest';
import type {
  CallLogRecord,
  Conversation,
  CreditAccount,
  CreditLimitRequest,
  Customer,
  Deal,
  DsrRequest,
  Ticket,
  UserRole,
} from '../../types';
import {
  canAccessExecutiveDashboard,
  resolveDefaultLandingPath,
} from './dashboardAccess';
import { computeSalesMetrics } from './salesMetrics';
import { computeServiceMetrics } from './serviceMetrics';
import { computeCustomerCreditMetrics } from './customerCreditMetrics';
import {
  buildExecutiveAlerts,
  buildExecutiveTrendSeries,
} from './executiveAlertsAndTrends';

const makeCustomer = (overrides: Partial<Customer> = {}): Customer => ({
  id: 'C001',
  name: 'บจก. ทดสอบ จำกัด',
  initials: 'ทส',
  tier: 'PLATINUM',
  creditGrade: 'A',
  segments: ['Champions'],
  lifetimeValue: 1000000,
  spend12Months: 240000,
  orders12Months: 12,
  lastOrderDaysAgo: 5,
  lastOrderCode: 'SO-001',
  lastOrderAmount: 20000,
  tierValidUntil: '31 ธ.ค. 2026',
  tierProgressPercent: 100,
  tierTargetSpend: 150000,
  phone: '081-xxx-1111',
  fullPhone: '081-111-1111',
  email: 'test@example.com',
  channels: { line: true, facebook: false },
  birthday: '1 ม.ค.',
  customerSince: 'ม.ค. 2022',
  consent: { marketingLine: true, marketingEmail: false, marketingSms: false },
  creditLimit: 300000,
  creditUsed: 150000,
  creditOverdue: 0,
  churnRisk: 'ต่ำ',
  nextBestAction: { description: 'ติดตาม', actionLabel: 'โทร' },
  ...overrides,
});

const makeDeal = (overrides: Partial<Deal> = {}): Deal => ({
  id: 'D1',
  customerId: 'C001',
  customerName: 'บจก. ทดสอบ จำกัด',
  title: 'ดีลแพ็กเกจรายปี',
  value: 100000,
  stage: 'Proposal',
  probability: 50,
  ownerName: 'วิภา ส.',
  ownerInitials: 'วพ',
  source: 'LINE',
  daysInStage: 12,
  createdDate: '2026-11-01',
  ...overrides,
});

const makeTicket = (overrides: Partial<Ticket> = {}): Ticket => ({
  id: 'TK-1',
  customerId: 'C001',
  customerName: 'บจก. ทดสอบ จำกัด',
  customerTier: 'PLATINUM',
  title: 'ระบบขัดข้อง',
  category: 'เทคนิค',
  priority: 'Critical',
  channel: 'LINE',
  status: 'Open',
  slaHoursLeft: -2,
  slaFormatted: 'เกิน 2 ชม.',
  slaStatus: 'danger',
  assignee: 'วิภา ส.',
  createdAt: 'วันนี้ 09:00',
  activityLogs: [],
  ...overrides,
});

const makeConv = (overrides: Partial<Conversation> = {}): Conversation => ({
  id: 'CV-1',
  customerId: 'C001',
  customerName: 'บจก. ทดสอบ จำกัด',
  customerTier: 'PLATINUM',
  channel: 'LINE',
  channelAccount: 'CB360 Official',
  time: '10:00',
  lastMessagePreview: 'สอบถามราคา',
  unreadCount: 2,
  status: 'Open',
  assignedTo: 'วิภา ส.',
  team: 'Support',
  messages: [
    { id: 'm1', sender: 'customer', text: 'สวัสดี', time: '09:59' },
    { id: 'm2', sender: 'agent', text: 'ยินดีให้บริการ', time: '10:00', botSource: 'bot_gemini' },
  ],
  tabGroup: 'Mine',
  isBotActive: true,
  ...overrides,
});

const makeCall = (overrides: Partial<CallLogRecord> = {}): CallLogRecord => ({
  id: 'CALL-1',
  phone: '081-111-1111',
  normalizedPhone: '0811111111',
  direction: 'inbound',
  status: 'Completed',
  durationFormatted: '03:10',
  timestamp: 'วันนี้ 10:15',
  agentName: 'วิภา ส.',
  ...overrides,
});

describe('Executive Dashboard RBAC & Landing Path', () => {
  it('grants access only to sysadmin, admin, and supervisor by default', () => {
    const allowed: UserRole[] = ['sysadmin', 'admin', 'supervisor'];
    const denied: UserRole[] = ['SF_1', 'SF_2', 'SF_3', 'doctor', 'nurse'];

    allowed.forEach((role) => {
      expect(canAccessExecutiveDashboard(role)).toBe(true);
      expect(resolveDefaultLandingPath(role)).toBe('/dashboard');
    });

    denied.forEach((role) => {
      expect(canAccessExecutiveDashboard(role)).toBe(false);
      expect(resolveDefaultLandingPath(role)).toBe('/customers');
    });

    expect(canAccessExecutiveDashboard(undefined)).toBe(false);
    expect(resolveDefaultLandingPath(undefined)).toBe('/customers');
  });
});

describe('computeSalesMetrics', () => {
  it('calculates pipeline, win rate, funnel, owners, and stalled deals accurately', () => {
    const deals: Deal[] = [
      makeDeal({ id: 'D1', stage: 'Closed Won', value: 200000, probability: 100, daysInStage: 2 }),
      makeDeal({ id: 'D2', stage: 'Closed Lost', value: 100000, probability: 0, daysInStage: 4 }),
      makeDeal({ id: 'D3', stage: 'Negotiation', value: 400000, probability: 75, daysInStage: 14, source: 'Sales rep' }),
      makeDeal({ id: 'D4', stage: 'Lead', value: 50000, probability: 10, daysInStage: 3, ownerName: 'ธนพล ก.', ownerInitials: 'ธพ' }),
    ];

    const res = computeSalesMetrics(deals);
    expect(res.closedWonValue).toBe(200000);
    expect(res.closedWonCount).toBe(1);
    expect(res.openPipelineValue).toBe(450000);
    expect(res.weightedPipelineValue).toBe(305000); // 400k*0.75 + 50k*0.10
    expect(res.winRatePercent).toBe(50); // 1 won / (1 won + 1 lost)
    expect(res.stalledDeals.map((d) => d.id)).toEqual(['D3']);
    expect(res.funnel).toHaveLength(5);
  });

  it('returns zero-safe metrics without NaN when tenant has no deals', () => {
    const res = computeSalesMetrics([]);
    expect(res.closedWonValue).toBe(0);
    expect(res.winRatePercent).toBe(0);
    expect(res.avgWonDealValue).toBe(0);
    expect(Number.isNaN(res.winRatePercent)).toBe(false);
  });
});

describe('computeServiceMetrics', () => {
  it('computes SLA compliance, bot containment, voice breakdown, and agent workloads', () => {
    const tickets = [
      makeTicket({ id: 'TK-1', slaStatus: 'danger', status: 'Open' }),
      makeTicket({ id: 'TK-2', slaStatus: 'normal', status: 'Resolved' }),
      makeTicket({ id: 'TK-3', slaStatus: 'warning', status: 'In Progress', assignee: 'สมศักดิ์' }),
    ];
    const conversations = [
      makeConv({ id: 'CV-1', unreadCount: 2, status: 'Open' }),
      makeConv({
        id: 'CV-2',
        channel: 'Facebook',
        status: 'Resolved',
        unreadCount: 0,
        messages: [{ id: 'm3', sender: 'agent', text: 'ตอบเอง', time: '10:05', botSource: 'human' }],
      }),
    ];
    const calls = [
      makeCall({ id: 'CL-1', direction: 'inbound', status: 'Completed' }),
      makeCall({ id: 'CL-2', direction: 'outbound', status: 'Missed' }),
    ];

    const res = computeServiceMetrics(tickets, conversations, calls);
    expect(res.totalCases).toBe(3);
    expect(res.overdueCases).toBe(1);
    expect(res.slaCompliancePercent).toBe(67); // 2 non-danger / 3
    expect(res.botContainedConversations).toBe(1);
    expect(res.botContainmentRatePercent).toBe(50);
    expect(res.voiceInbound).toBe(1);
    expect(res.voiceOutbound).toBe(1);
    expect(res.voiceMissed).toBe(1);
    expect(res.overdueTicketList.map((t) => t.id)).toEqual(['TK-1']);
  });

  it('handles empty tickets, chats, and call logs safely', () => {
    const res = computeServiceMetrics([], [], []);
    expect(res.slaCompliancePercent).toBe(100);
    expect(res.botContainmentRatePercent).toBe(0);
    expect(res.voiceTotalCalls).toBe(0);
  });
});

describe('computeCustomerCreditMetrics & Alerts/Trends', () => {
  const customers = [
    makeCustomer({ id: 'C1', tier: 'PLATINUM', churnRisk: 'สูง', lifetimeValue: 900000, spend12Months: 300000 }),
    makeCustomer({ id: 'C2', tier: 'GOLD', churnRisk: 'ต่ำ', lifetimeValue: 400000, spend12Months: 100000, consent: { marketingLine: false, marketingEmail: false, marketingSms: false } }),
  ];
  const creditAccounts: CreditAccount[] = [
    { id: 'CR-1', customerId: 'C1', customerName: 'บจก. A', grade: 'B', limit: 500000, used: 400000, usedPercent: 80, overdueAmount: 65000, aging: '61–90 วัน', nextAction: 'ติดตาม' },
  ];
  const creditRequests: CreditLimitRequest[] = [
    { id: 'REQ-1', customerId: 'C2', customerName: 'บจก. B', currentLimit: 100000, requestedLimit: 250000, sourceNote: 'ขยายสาขา', onTimePaymentRate: 97, tier: 'GOLD', grade: 'A', status: 'pending' },
  ];
  const dsrRequests: DsrRequest[] = [
    { id: 'DSR-1', customerId: 'C1', customerName: 'บจก. A', requestType: 'ACCESS_EXPORT', channel: 'LINE LIFF', reason: 'ขอสำเนา', status: 'Overdue', slaDaysLeft: -1, assignee: 'admin', createdAt: '2026-11-01' },
  ];

  it('strips credit exposure and credit alerts when creditEntitled is false', () => {
    const res = computeCustomerCreditMetrics({
      customers,
      creditAccounts,
      creditRequests,
      dsrRequests,
      creditEntitled: false,
    });
    expect(res.creditEntitled).toBe(false);
    expect(res.totalCreditLimit).toBe(0);
    expect(res.pendingCreditRequests).toEqual([]);
    expect(res.pendingDsrCount).toBe(1);
    expect(res.atRiskVipCustomers.map((c) => c.id)).toEqual(['C1']);

    const alerts = buildExecutiveAlerts({
      sales: computeSalesMetrics([]),
      service: computeServiceMetrics([], [], []),
      customerCredit: res,
    });
    expect(alerts.some((a) => a.kind === 'credit_approval')).toBe(false);
    expect(alerts.some((a) => a.kind === 'churn_vip')).toBe(true);
    expect(alerts.some((a) => a.kind === 'dsr_pending')).toBe(true);
  });

  it('includes credit approval alerts and deterministic trends across time ranges', () => {
    const sales = computeSalesMetrics([makeDeal({ stage: 'Closed Won', value: 300000, probability: 100 })]);
    const service = computeServiceMetrics([makeTicket()], [], []);
    const customerCredit = computeCustomerCreditMetrics({
      customers,
      creditAccounts,
      creditRequests,
      dsrRequests,
      creditEntitled: true,
    });

    expect(customerCredit.creditUtilizationPercent).toBe(80);
    expect(customerCredit.totalOverdueAmount).toBe(65000);
    expect(customerCredit.pendingCreditRequests).toHaveLength(1);

    const alerts = buildExecutiveAlerts({ sales, service, customerCredit });
    expect(alerts[0].severity).toBe('danger');
    expect(alerts.some((a) => a.kind === 'credit_approval' && a.creditRequestId === 'REQ-1')).toBe(true);

    expect(buildExecutiveTrendSeries({ timeRange: '7d', sales, service })).toHaveLength(7);
    expect(buildExecutiveTrendSeries({ timeRange: '30d', sales, service })).toHaveLength(6);
    expect(buildExecutiveTrendSeries({ timeRange: '90d', sales, service })).toHaveLength(6);
    expect(buildExecutiveTrendSeries({ timeRange: 'ytd', sales, service })).toHaveLength(6);

    const emptyTrends = buildExecutiveTrendSeries({
      timeRange: '7d',
      sales: computeSalesMetrics([]),
      service: computeServiceMetrics([], [], []),
    });
    expect(emptyTrends.every((p) => p.revenue === 0 && p.cases === 0)).toBe(true);
  });
});
