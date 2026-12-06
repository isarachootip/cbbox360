/**
 * Multi-tenant API Key authentication & per-tenant quota guard for ai-hub.
 * Supports AI_HUB_API_KEYS_JSON env var plus built-in sandbox keys for local development.
 */

const DEFAULT_DEV_KEYS = [
  {
    apiKey: 'aihub_dev_cb360_hospital',
    tenantId: 'cb360-hospital',
    name: 'CB360 Hospital Tenant',
    allowedPacks: ['hospital', 'insurance', 'b2b_wholesale', 'fnb_steakboss'],
    monthlyTokenLimit: 5_000_000,
    requestsPerMinute: 120,
  },
  {
    apiKey: 'aihub_dev_steakboss_fnb',
    tenantId: 'steakboss-fnb',
    name: 'Steakboss F&B Tenant',
    allowedPacks: ['fnb_steakboss'],
    monthlyTokenLimit: 2_000_000,
    requestsPerMinute: 120,
  },
  {
    apiKey: 'aihub_dev_default',
    tenantId: 'cb360-default',
    name: 'CB360 Default Workspace',
    allowedPacks: ['hospital', 'fnb_steakboss', 'insurance', 'b2b_wholesale'],
    monthlyTokenLimit: 5_000_000,
    requestsPerMinute: 120,
  },
];

export const createTenantKeyRegistry = (customKeys) => {
  let keys = Array.isArray(customKeys) ? customKeys : null;
  if (!keys) {
    const raw = (process.env.AI_HUB_API_KEYS_JSON || '').trim();
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          keys = parsed;
        }
      } catch {
        // Fallback to default dev keys when env JSON is invalid
      }
    }
  }
  const activeKeys = keys || DEFAULT_DEV_KEYS;
  const byKey = new Map(activeKeys.map((entry) => [entry.apiKey, entry]));

  return {
    lookup(apiKey) {
      if (!apiKey || typeof apiKey !== 'string') return null;
      return byKey.get(apiKey.trim()) || null;
    },
    listTenants() {
      return activeKeys.map(({ tenantId, name, allowedPacks, monthlyTokenLimit }) => ({
        tenantId,
        name,
        allowedPacks,
        monthlyTokenLimit,
      }));
    },
  };
};

export const createTenantAuthMiddleware = ({ keyRegistry, usageMeter }) => {
  const minuteWindow = new Map();

  return (req, res, next) => {
    const rawKey =
      req.headers['x-ai-hub-key'] ||
      (typeof req.headers.authorization === 'string' &&
      req.headers.authorization.startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : '');

    const tenant = keyRegistry.lookup(String(rawKey || ''));
    if (!tenant) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Invalid or missing X-AI-Hub-Key header',
      });
    }

    // Per-minute rate limit check
    const now = Date.now();
    const bucket = minuteWindow.get(tenant.tenantId) || { count: 0, resetAt: now + 60_000 };
    if (now > bucket.resetAt) {
      bucket.count = 0;
      bucket.resetAt = now + 60_000;
    }
    bucket.count += 1;
    minuteWindow.set(tenant.tenantId, bucket);

    const rpmLimit = tenant.requestsPerMinute || 120;
    if (bucket.count > rpmLimit) {
      return res.status(429).json({
        error: 'RATE_LIMITED',
        message: `Rate limit exceeded (${rpmLimit} req/min) for tenant ${tenant.tenantId}`,
      });
    }

    // Monthly token quota check
    const currentUsage = usageMeter.getUsageSummary(tenant.tenantId);
    if (
      typeof tenant.monthlyTokenLimit === 'number' &&
      tenant.monthlyTokenLimit >= 0 &&
      currentUsage.totalTokens >= tenant.monthlyTokenLimit
    ) {
      return res.status(429).json({
        error: 'QUOTA_EXCEEDED',
        message: `Monthly token quota (${tenant.monthlyTokenLimit}) exceeded for tenant ${tenant.tenantId}`,
      });
    }

    req.aiTenant = tenant;
    return next();
  };
};
