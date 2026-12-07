/**
 * connectors/ai-hub/manifest.js — Pluggable Connector for Standalone AI Hub Service.
 * Includes Timeout Guard (8s) + Circuit Breaker (3 failures -> 30s open cooldown)
 * so host apps (CB360) degrade gracefully to local Rule/KM Bot without stalling chat.
 */

const createCircuitBreaker = ({ failureThreshold = 3, cooldownMs = 30_000 } = {}) => {
  let consecutiveFailures = 0;
  let openUntilMs = 0;

  return {
    canRequest(now = Date.now()) {
      return now >= openUntilMs;
    },
    recordSuccess() {
      consecutiveFailures = 0;
      openUntilMs = 0;
    },
    recordFailure(now = Date.now()) {
      consecutiveFailures += 1;
      if (consecutiveFailures >= failureThreshold) {
        openUntilMs = now + cooldownMs;
      }
    },
    reset() {
      consecutiveFailures = 0;
      openUntilMs = 0;
    },
    getState(now = Date.now()) {
      const isOpen = now < openUntilMs;
      return {
        state: isOpen ? 'open' : 'closed',
        consecutiveFailures,
        openRemainingMs: isOpen ? openUntilMs - now : 0,
      };
    },
  };
};

export const createAiHubConnector = ({
  fetchFn = fetch,
  timeoutMs = 8000,
  failureThreshold = 3,
  cooldownMs = 30_000,
} = {}) => {
  const breaker = createCircuitBreaker({ failureThreshold, cooldownMs });

  const resolveConfig = (config = {}) => ({
    baseUrl: String(config.baseUrl || process.env.AI_HUB_URL || '').trim().replace(/\/+$/, ''),
    apiKey: String(config.apiKey || process.env.AI_HUB_API_KEY || 'aihub_dev_default').trim(),
    packId: String(config.packId || process.env.AI_HUB_PACK_ID || 'hospital').trim(),
    timeoutMs: Number(config.timeoutMs || timeoutMs),
  });

  const timedFetch = async (url, init, reqTimeoutMs) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), reqTimeoutMs);
    try {
      return await fetchFn(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };

  return {
    id: 'ai-hub',
    name: 'AI Hub Service (Multi-Business Plugin)',
    category: 'ai',
    requiredEntitlement: 'connector:ai-hub',

    getCircuitState: () => breaker.getState(),
    resetCircuit: () => breaker.reset(),

    async testConnection(config = {}) {
      const cfg = resolveConfig(config);
      if (!cfg.baseUrl) {
        return {
          ok: false,
          mode: 'unconfigured',
          message: 'AI_HUB_URL is not configured (running CB360 built-in AI fallback)',
          circuit: breaker.getState(),
        };
      }
      const start = Date.now();
      try {
        const res = await timedFetch(`${cfg.baseUrl}/health`, { method: 'GET' }, cfg.timeoutMs);
        if (!res.ok) {
          return {
            ok: false,
            latencyMs: Date.now() - start,
            message: `AI Hub returned HTTP ${res.status}`,
            circuit: breaker.getState(),
          };
        }
        const data = await res.json();
        breaker.recordSuccess();
        return {
          ok: true,
          latencyMs: Date.now() - start,
          message: `Connected to ${data.service} (${data.activeProvider} / ${data.deploymentMode})`,
          health: data,
          circuit: breaker.getState(),
        };
      } catch (err) {
        return {
          ok: false,
          latencyMs: Date.now() - start,
          message: err.message || 'Connection failed',
          circuit: breaker.getState(),
        };
      }
    },

    async chatRespond(payload, config = {}) {
      const cfg = resolveConfig(config);
      if (!cfg.baseUrl) {
        return { ok: false, skipped: true, reason: 'AI_HUB_UNCONFIGURED' };
      }
      if (!breaker.canRequest()) {
        return { ok: false, skipped: true, reason: 'CIRCUIT_OPEN', circuit: breaker.getState() };
      }

      try {
        const res = await timedFetch(
          `${cfg.baseUrl}/v1/chat/respond`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-AI-Hub-Key': cfg.apiKey,
            },
            body: JSON.stringify({
              packId: payload.packId || cfg.packId,
              message: payload.message,
              history: payload.history || [],
              customerContext: payload.customerContext,
              knowledgeItems: payload.knowledgeItems || [],
              tools: payload.tools || [],
              providerOverride: payload.providerOverride,
            }),
          },
          cfg.timeoutMs
        );

        if (!res.ok) {
          if (res.status >= 500) breaker.recordFailure();
          return { ok: false, reason: `HTTP_${res.status}`, circuit: breaker.getState() };
        }

        const data = await res.json();
        breaker.recordSuccess();
        return { ok: true, data };
      } catch (err) {
        breaker.recordFailure();
        return {
          ok: false,
          reason: err.name === 'AbortError' ? 'TIMEOUT' : err.message || 'NETWORK_ERROR',
          circuit: breaker.getState(),
        };
      }
    },

    async getUsage(config = {}) {
      const cfg = resolveConfig(config);
      if (!cfg.baseUrl) return null;
      try {
        const res = await timedFetch(
          `${cfg.baseUrl}/v1/usage`,
          { method: 'GET', headers: { 'X-AI-Hub-Key': cfg.apiKey } },
          cfg.timeoutMs
        );
        return res.ok ? await res.json() : null;
      } catch {
        return null;
      }
    },

    async ingestKnowledge(payload, config = {}) {
      const cfg = resolveConfig(config);
      if (!cfg.baseUrl) return { ok: false, reason: 'AI_HUB_UNCONFIGURED' };
      try {
        const res = await timedFetch(
          `${cfg.baseUrl}/v1/knowledge/ingest`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-AI-Hub-Key': cfg.apiKey },
            body: JSON.stringify(payload),
          },
          cfg.timeoutMs
        );
        const data = await res.json().catch(() => ({}));
        return res.ok ? { ok: true, data } : { ok: false, reason: data.error || `HTTP_${res.status}` };
      } catch (err) {
        return { ok: false, reason: err.message || 'NETWORK_ERROR' };
      }
    },

    async listKnowledge(packId, config = {}) {
      const cfg = resolveConfig(config);
      if (!cfg.baseUrl) return { ok: false, documents: [] };
      try {
        const qs = packId ? `?packId=${encodeURIComponent(packId)}` : '';
        const res = await timedFetch(
          `${cfg.baseUrl}/v1/knowledge/documents${qs}`,
          { method: 'GET', headers: { 'X-AI-Hub-Key': cfg.apiKey } },
          cfg.timeoutMs
        );
        const data = await res.json().catch(() => ({}));
        return res.ok ? { ok: true, documents: data.documents || [] } : { ok: false, documents: [] };
      } catch {
        return { ok: false, documents: [] };
      }
    },

    async deleteKnowledge(documentId, config = {}) {
      const cfg = resolveConfig(config);
      if (!cfg.baseUrl) return { ok: false, reason: 'AI_HUB_UNCONFIGURED' };
      try {
        const res = await timedFetch(
          `${cfg.baseUrl}/v1/knowledge/documents/${encodeURIComponent(documentId)}`,
          { method: 'DELETE', headers: { 'X-AI-Hub-Key': cfg.apiKey } },
          cfg.timeoutMs
        );
        return { ok: res.ok };
      } catch (err) {
        return { ok: false, reason: err.message || 'NETWORK_ERROR' };
      }
    },

    async searchKnowledge(payload, config = {}) {
      const cfg = resolveConfig(config);
      if (!cfg.baseUrl) return { ok: false, hits: [], citations: [] };
      try {
        const res = await timedFetch(
          `${cfg.baseUrl}/v1/knowledge/search`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-AI-Hub-Key': cfg.apiKey },
            body: JSON.stringify(payload),
          },
          cfg.timeoutMs
        );
        const data = await res.json().catch(() => ({}));
        return res.ok ? { ok: true, ...data } : { ok: false, hits: [], citations: [] };
      } catch {
        return { ok: false, hits: [], citations: [] };
      }
    },
  };
};

export const aiHubConnectorManifest = createAiHubConnector();
