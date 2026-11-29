import type {
  CreditAccount,
  CreditLimitRequest,
  Customer,
  DsrRequest,
  TierType,
} from '../../types';
import type {
  CreditAgingBucket,
  CustomerCreditMetrics,
  TierDistributionRow,
} from '../../types/dashboard';

interface CustomerCreditInput {
  customers: Customer[];
  creditAccounts: CreditAccount[];
  creditRequests: CreditLimitRequest[];
  dsrRequests: DsrRequest[];
  creditEntitled: boolean;
}

const TIER_ORDER: readonly { tier: TierType; color: string }[] = [
  { tier: 'PLATINUM', color: '#6366F1' },
  { tier: 'GOLD', color: '#D97706' },
  { tier: 'SILVER', color: '#64748B' },
  { tier: 'MEMBER', color: '#1F6FD1' },
];

const AGING_ORDER: readonly CreditAccount['aging'][] = [
  'ปกติ',
  '1–30 วัน',
  '31–60 วัน',
  '61–90 วัน',
  '90+ วัน',
];

const safePercent = (part: number, total: number): number =>
  total > 0 ? Math.round((part / total) * 100) : 0;

export const computeCustomerCreditMetrics = ({
  customers,
  creditAccounts,
  creditRequests,
  dsrRequests,
  creditEntitled,
}: CustomerCreditInput): CustomerCreditMetrics => {
  const totalCustomers = customers.length;
  const corporateCount = customers.filter((c) => c.customerType === 'CORPORATE').length;
  const totalLtv = customers.reduce((sum, c) => sum + c.lifetimeValue, 0);
  const totalSpend12M = customers.reduce((sum, c) => sum + c.spend12Months, 0);

  const highChurnCount = customers.filter((c) => c.churnRisk === 'สูง').length;
  const mediumChurnCount = customers.filter((c) => c.churnRisk === 'ปานกลาง').length;
  const lowChurnCount = customers.filter((c) => c.churnRisk === 'ต่ำ').length;

  const tierDistribution: TierDistributionRow[] = TIER_ORDER.map(({ tier, color }) => {
    const members = customers.filter((c) => c.tier === tier);
    return {
      tier,
      count: members.length,
      sharePercent: safePercent(members.length, totalCustomers),
      totalSpend12M: members.reduce((sum, c) => sum + c.spend12Months, 0),
      color,
    };
  });

  const atRiskVipCustomers = customers
    .filter((c) => c.churnRisk === 'สูง' || (c.churnRisk === 'ปานกลาง' && (c.tier === 'PLATINUM' || c.tier === 'GOLD')))
    .sort((a, b) => {
      const riskScore = (c: Customer) => (c.churnRisk === 'สูง' ? 2 : 1);
      if (riskScore(b) !== riskScore(a)) return riskScore(b) - riskScore(a);
      return b.lifetimeValue - a.lifetimeValue;
    })
    .slice(0, 6);

  const marketingOptInCount = customers.filter(
    (c) => c.consent.marketingLine || c.consent.marketingEmail || c.consent.marketingSms
  ).length;
  const marketingOptInRatePercent = safePercent(marketingOptInCount, totalCustomers);

  const pendingDsrCount = dsrRequests.filter((d) => d.status !== 'Completed').length;
  const overdueDsrCount = dsrRequests.filter(
    (d) => d.status === 'Overdue' || (d.status !== 'Completed' && d.slaDaysLeft < 0)
  ).length;

  if (!creditEntitled) {
    return {
      totalCustomers,
      corporateCount,
      totalLtv,
      totalSpend12M,
      highChurnCount,
      mediumChurnCount,
      lowChurnCount,
      tierDistribution,
      atRiskVipCustomers,
      marketingOptInRatePercent,
      pendingDsrCount,
      overdueDsrCount,
      creditEntitled: false,
      totalCreditLimit: 0,
      totalCreditUsed: 0,
      creditUtilizationPercent: 0,
      totalOverdueAmount: 0,
      agingBuckets: [],
      pendingCreditRequests: [],
    };
  }

  const totalCreditLimit = creditAccounts.reduce((sum, a) => sum + a.limit, 0);
  const totalCreditUsed = creditAccounts.reduce((sum, a) => sum + a.used, 0);
  const creditUtilizationPercent = safePercent(totalCreditUsed, totalCreditLimit);
  const totalOverdueAmount = creditAccounts.reduce((sum, a) => sum + a.overdueAmount, 0);

  const agingBuckets: CreditAgingBucket[] = AGING_ORDER.map((aging) => {
    const matched = creditAccounts.filter((a) => a.aging === aging);
    const overdueAmount = matched.reduce((sum, a) => sum + a.overdueAmount, 0);
    return {
      aging,
      count: matched.length,
      overdueAmount,
      sharePercent: safePercent(matched.length, creditAccounts.length),
      isDanger: aging === '61–90 วัน' || aging === '90+ วัน',
    };
  });

  const pendingCreditRequests = creditRequests.filter((r) => r.status === 'pending');

  return {
    totalCustomers,
    corporateCount,
    totalLtv,
    totalSpend12M,
    highChurnCount,
    mediumChurnCount,
    lowChurnCount,
    tierDistribution,
    atRiskVipCustomers,
    marketingOptInRatePercent,
    pendingDsrCount,
    overdueDsrCount,
    creditEntitled: true,
    totalCreditLimit,
    totalCreditUsed,
    creditUtilizationPercent,
    totalOverdueAmount,
    agingBuckets,
    pendingCreditRequests,
  };
};
