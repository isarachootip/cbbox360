import type { Deal, DealStage } from '../../types';
import type {
  ChannelMetric,
  FunnelStageMetric,
  OwnerPerformanceRow,
  SalesMetrics,
} from '../../types/dashboard';

const FUNNEL_STAGES: readonly DealStage[] = [
  'Lead',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Closed Won',
];

const STALLED_STAGE_DAYS = 10;

const isOpenStage = (stage: DealStage): boolean =>
  stage !== 'Closed Won' && stage !== 'Closed Lost';

const safePercent = (part: number, total: number): number =>
  total > 0 ? Math.round((part / total) * 100) : 0;

export const computeSalesMetrics = (deals: Deal[]): SalesMetrics => {
  const closedWon = deals.filter((d) => d.stage === 'Closed Won');
  const closedLost = deals.filter((d) => d.stage === 'Closed Lost');
  const openDeals = deals.filter((d) => isOpenStage(d.stage));

  const closedWonValue = closedWon.reduce((sum, d) => sum + d.value, 0);
  const openPipelineValue = openDeals.reduce((sum, d) => sum + d.value, 0);
  const weightedPipelineValue = openDeals.reduce(
    (sum, d) => sum + Math.round((d.value * d.probability) / 100),
    0
  );

  const decidedCount = closedWon.length + closedLost.length;
  const winRatePercent = safePercent(closedWon.length, decidedCount);
  const avgWonDealValue =
    closedWon.length > 0 ? Math.round(closedWonValue / closedWon.length) : 0;

  const funnelTotalValue = deals
    .filter((d) => d.stage !== 'Closed Lost')
    .reduce((sum, d) => sum + d.value, 0);

  const funnel: FunnelStageMetric[] = FUNNEL_STAGES.map((stage) => {
    const stageDeals = deals.filter((d) => d.stage === stage);
    const value = stageDeals.reduce((sum, d) => sum + d.value, 0);
    const weightedValue = stageDeals.reduce(
      (sum, d) => sum + Math.round((d.value * d.probability) / 100),
      0
    );
    return {
      stage,
      count: stageDeals.length,
      value,
      weightedValue,
      sharePercent: safePercent(value, funnelTotalValue),
    };
  });

  const channelMap = new Map<string, { count: number; value: number }>();
  deals
    .filter((d) => d.stage !== 'Closed Lost')
    .forEach((d) => {
      const current = channelMap.get(d.source) ?? { count: 0, value: 0 };
      channelMap.set(d.source, {
        count: current.count + 1,
        value: current.value + d.value,
      });
    });

  const byChannel: ChannelMetric[] = Array.from(channelMap.entries())
    .map(([channel, stats]) => ({
      channel,
      count: stats.count,
      value: stats.value,
      sharePercent: safePercent(stats.value, funnelTotalValue),
    }))
    .sort((a, b) => b.value - a.value);

  const ownerMap = new Map<
    string,
    {
      ownerInitials: string;
      wonValue: number;
      wonCount: number;
      lostCount: number;
      openValue: number;
      openCount: number;
    }
  >();

  deals.forEach((d) => {
    const cur = ownerMap.get(d.ownerName) ?? {
      ownerInitials: d.ownerInitials,
      wonValue: 0,
      wonCount: 0,
      lostCount: 0,
      openValue: 0,
      openCount: 0,
    };
    if (d.stage === 'Closed Won') {
      cur.wonValue += d.value;
      cur.wonCount += 1;
    } else if (d.stage === 'Closed Lost') {
      cur.lostCount += 1;
    } else {
      cur.openValue += d.value;
      cur.openCount += 1;
    }
    ownerMap.set(d.ownerName, cur);
  });

  const owners: OwnerPerformanceRow[] = Array.from(ownerMap.entries())
    .map(([ownerName, s]) => ({
      ownerName,
      ownerInitials: s.ownerInitials,
      wonValue: s.wonValue,
      wonCount: s.wonCount,
      openValue: s.openValue,
      openCount: s.openCount,
      winRatePercent: safePercent(s.wonCount, s.wonCount + s.lostCount),
    }))
    .sort((a, b) => b.wonValue + b.openValue - (a.wonValue + a.openValue));

  const stalledDeals = openDeals
    .filter((d) => d.daysInStage >= STALLED_STAGE_DAYS)
    .sort((a, b) => b.value - a.value);

  return {
    closedWonValue,
    closedWonCount: closedWon.length,
    openPipelineValue,
    weightedPipelineValue,
    openDealCount: openDeals.length,
    winRatePercent,
    avgWonDealValue,
    funnel,
    byChannel,
    owners,
    stalledDeals,
  };
};
