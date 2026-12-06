import { Router } from 'express';
import { aiHubConnectorManifest } from '../../connectors/ai-hub/manifest.js';

const router = Router();

router.get('/status', async (req, res) => {
  const baseUrl =
    typeof req.query?.baseUrl === 'string' && req.query.baseUrl.trim()
      ? req.query.baseUrl.trim()
      : undefined;
  const apiKey =
    typeof req.query?.apiKey === 'string' && req.query.apiKey.trim()
      ? req.query.apiKey.trim()
      : undefined;

  const conn = await aiHubConnectorManifest.testConnection({ baseUrl, apiKey });
  const usage = conn.ok ? await aiHubConnectorManifest.getUsage({ baseUrl, apiKey }) : null;

  return res.status(200).json({
    connected: conn.ok,
    message: conn.message,
    latencyMs: conn.latencyMs ?? null,
    health: conn.health ?? null,
    circuit: conn.circuit ?? aiHubConnectorManifest.getCircuitState(),
    usage,
  });
});

router.post('/test-chat', async (req, res) => {
  const { packId, message, baseUrl, apiKey, customerName } = req.body || {};
  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'message is required' });
  }

  const result = await aiHubConnectorManifest.chatRespond(
    {
      packId: typeof packId === 'string' ? packId : 'hospital',
      message: message.trim(),
      customerContext: { name: typeof customerName === 'string' ? customerName : 'ลูกค้าทดสอบ' },
    },
    {
      baseUrl: typeof baseUrl === 'string' ? baseUrl : undefined,
      apiKey: typeof apiKey === 'string' ? apiKey : undefined,
    }
  );

  if (!result.ok) {
    return res.status(503).json({
      ok: false,
      reason: result.reason || 'AI_HUB_UNAVAILABLE',
      circuit: result.circuit || aiHubConnectorManifest.getCircuitState(),
    });
  }

  return res.status(200).json({ ok: true, data: result.data });
});

export default router;
