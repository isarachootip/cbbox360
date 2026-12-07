/**
 * In-memory Usage & Token Metering Ledger for the AI engine.
 * Tracks per-tenant requests, fast-path hit ratio, LLM tokens, and average latency.
 */

export const createUsageMeter = () => {
  const records = [];

  const recordUsage = (entry) => {
    const item = {
      id: `usg_${Date.now()}_${records.length + 1}`,
      tenantId: entry.tenantId,
      packId: entry.packId,
      provider: entry.provider,
      model: entry.model,
      fastPath: Boolean(entry.fastPath),
      promptTokens: Number(entry.promptTokens || 0),
      completionTokens: Number(entry.completionTokens || 0),
      totalTokens: Number(entry.totalTokens || 0),
      latencyMs: Number(entry.latencyMs || 0),
      status: entry.status || 'ok',
      timestamp: new Date().toISOString(),
    };
    records.unshift(item);
    if (records.length > 5000) {
      records.length = 5000;
    }
    return item;
  };

  const getUsageSummary = (tenantId) => {
    const scoped = tenantId ? records.filter((r) => r.tenantId === tenantId) : records;
    const totalRequests = scoped.length;
    const fastPathHits = scoped.filter((r) => r.fastPath).length;
    const promptTokens = scoped.reduce((sum, r) => sum + r.promptTokens, 0);
    const completionTokens = scoped.reduce((sum, r) => sum + r.completionTokens, 0);
    const totalTokens = scoped.reduce((sum, r) => sum + r.totalTokens, 0);
    const avgLatencyMs =
      totalRequests > 0
        ? Math.round(scoped.reduce((sum, r) => sum + r.latencyMs, 0) / totalRequests)
        : 0;

    return {
      tenantId: tenantId || 'all',
      totalRequests,
      fastPathHits,
      fastPathRatePercent:
        totalRequests > 0 ? Math.round((fastPathHits / totalRequests) * 100) : 0,
      promptTokens,
      completionTokens,
      totalTokens,
      avgLatencyMs,
      recentRecords: scoped.slice(0, 20),
    };
  };

  return {
    recordUsage,
    getUsageSummary,
  };
};
