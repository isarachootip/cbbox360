import type { CallLogRecord, Conversation, Ticket } from '../../types';
import type {
  AgentWorkloadRow,
  ChannelMetric,
  ServiceMetrics,
  StatusBreakdownRow,
} from '../../types/dashboard';

const CLOSED_TICKET_STATUSES = new Set<Ticket['status']>(['Resolved', 'Closed']);

const safePercent = (part: number, total: number): number =>
  total > 0 ? Math.round((part / total) * 100) : 0;

const isBotContained = (conv: Conversation): boolean =>
  conv.messages.some(
    (m) => m.botSource === 'bot_gemini' || m.botSource === 'bot_rule'
  );

export const computeServiceMetrics = (
  tickets: Ticket[],
  conversations: Conversation[],
  callLogs: CallLogRecord[]
): ServiceMetrics => {
  const totalCases = tickets.length;
  const resolvedCases = tickets.filter((t) => CLOSED_TICKET_STATUSES.has(t.status)).length;
  const openCases = totalCases - resolvedCases;
  const overdueTicketList = tickets.filter(
    (t) => t.slaStatus === 'danger' && !CLOSED_TICKET_STATUSES.has(t.status)
  );
  const overdueCases = tickets.filter((t) => t.slaStatus === 'danger').length;
  const warningCases = tickets.filter((t) => t.slaStatus === 'warning').length;

  const slaCompliancePercent =
    totalCases > 0 ? safePercent(totalCases - overdueCases, totalCases) : 100;

  const statusOrder: Ticket['status'][] = [
    'Open',
    'In Progress',
    'Pending',
    'Waiting',
    'Resolved',
    'Closed',
  ];
  const statusBreakdown: StatusBreakdownRow[] = statusOrder
    .map((status) => {
      const count = tickets.filter((t) => t.status === status).length;
      return { status, count, sharePercent: safePercent(count, totalCases) };
    })
    .filter((row) => row.count > 0);

  const priorityOrder = ['Critical', 'High', 'Normal', 'Low'] as const;
  const priorityBreakdown: StatusBreakdownRow[] = priorityOrder
    .map((priority) => {
      const count = tickets.filter((t) => (t.priority ?? 'Normal') === priority).length;
      return { status: priority, count, sharePercent: safePercent(count, totalCases) };
    })
    .filter((row) => row.count > 0);

  const inboxTotal = conversations.length;
  const inboxOpen = conversations.filter((c) => c.status === 'Open').length;
  const inboxPending = conversations.filter((c) => c.status === 'Pending').length;
  const inboxUnreadTotal = conversations.reduce((sum, c) => sum + (c.unreadCount ?? 0), 0);
  const botContainedConversations = conversations.filter(isBotContained).length;
  const botContainmentRatePercent = safePercent(botContainedConversations, inboxTotal);

  const channelCounts = new Map<string, number>();
  const bumpChannel = (ch: string) => channelCounts.set(ch, (channelCounts.get(ch) ?? 0) + 1);
  tickets.forEach((t) => bumpChannel(t.channel));
  conversations.forEach((c) => bumpChannel(c.channel));
  if (callLogs.length > 0) {
    channelCounts.set('3CX', (channelCounts.get('3CX') ?? 0) + callLogs.length);
  }

  const totalTouchpoints = Array.from(channelCounts.values()).reduce((a, b) => a + b, 0);
  const channelMix: ChannelMetric[] = Array.from(channelCounts.entries())
    .map(([channel, count]) => ({
      channel,
      count,
      value: count,
      sharePercent: safePercent(count, totalTouchpoints),
    }))
    .sort((a, b) => b.count - a.count);

  const voiceTotalCalls = callLogs.length;
  const voiceInbound = callLogs.filter((c) => c.direction === 'inbound').length;
  const voiceOutbound = callLogs.filter((c) => c.direction === 'outbound').length;
  const voiceMissed = callLogs.filter((c) => c.status === 'Missed').length;
  const voiceActive = callLogs.filter((c) => c.status === 'Active').length;

  const agentMap = new Map<string, AgentWorkloadRow>();
  const ensureAgent = (name: string): AgentWorkloadRow => {
    const clean = name.trim() || 'ยังไม่มอบหมาย';
    const existing = agentMap.get(clean);
    if (existing) return existing;
    const row: AgentWorkloadRow = {
      agentName: clean,
      openCases: 0,
      overdueCases: 0,
      activeChats: 0,
      completedCalls: 0,
    };
    agentMap.set(clean, row);
    return row;
  };

  tickets.forEach((t) => {
    if (CLOSED_TICKET_STATUSES.has(t.status)) return;
    const row = ensureAgent(t.assignee);
    row.openCases += 1;
    if (t.slaStatus === 'danger') row.overdueCases += 1;
  });

  conversations.forEach((c) => {
    if (c.status === 'Resolved') return;
    const row = ensureAgent(c.assignedTo);
    row.activeChats += 1;
  });

  callLogs.forEach((call) => {
    if (call.status !== 'Completed') return;
    const row = ensureAgent(call.agentName);
    row.completedCalls += 1;
  });

  const agentWorkloads = Array.from(agentMap.values())
    .sort(
      (a, b) =>
        b.overdueCases * 3 +
        b.openCases +
        b.activeChats -
        (a.overdueCases * 3 + a.openCases + a.activeChats)
    )
    .slice(0, 6);

  return {
    totalCases,
    openCases,
    overdueCases,
    warningCases,
    resolvedCases,
    slaCompliancePercent,
    statusBreakdown,
    priorityBreakdown,
    inboxTotal,
    inboxOpen,
    inboxPending,
    inboxUnreadTotal,
    botContainedConversations,
    botContainmentRatePercent,
    channelMix,
    voiceTotalCalls,
    voiceInbound,
    voiceOutbound,
    voiceMissed,
    voiceActive,
    agentWorkloads,
    overdueTicketList,
  };
};
