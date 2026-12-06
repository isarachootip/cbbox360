import express from 'express';
import cors from 'cors';
import { chatRespondRequestSchema } from './schemas.js';
import { createTenantAuthMiddleware, createTenantKeyRegistry } from './tenantAuth.js';
import { createUsageMeter } from './usageMeter.js';
import { listBusinessPacks } from './packs/registry.js';
import { createProviderRegistry } from './providers/providerRegistry.js';
import { createChatOrchestrator } from './chatOrchestrator.js';

export const createAiHubApp = (options = {}) => {
  const app = express();
  const usageMeter = options.usageMeter || createUsageMeter();
  const keyRegistry = options.keyRegistry || createTenantKeyRegistry(options.tenantKeys);
  const providerRegistry = options.providerRegistry || createProviderRegistry(options.providers);
  const orchestrator = createChatOrchestrator({ providerRegistry, usageMeter });
  const requireTenantKey = createTenantAuthMiddleware({ keyRegistry, usageMeter });

  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.get('/health', (_req, res) => {
    const providerStatus = providerRegistry.getStatus();
    res.status(200).json({
      status: 'ok',
      service: 'cb360-ai-hub',
      version: '1.0.0',
      ...providerStatus,
      packs: listBusinessPacks(),
      time: new Date().toISOString(),
    });
  });

  app.get('/v1/packs', requireTenantKey, (req, res) => {
    const allowed = req.aiTenant.allowedPacks || [];
    const packs = listBusinessPacks().filter(
      (p) => allowed.length === 0 || allowed.includes(p.id)
    );
    res.status(200).json({ tenantId: req.aiTenant.tenantId, packs });
  });

  app.get('/v1/usage', requireTenantKey, (req, res) => {
    res.status(200).json(usageMeter.getUsageSummary(req.aiTenant.tenantId));
  });

  app.post('/v1/chat/respond', requireTenantKey, async (req, res) => {
    const parsed = chatRespondRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'INVALID_REQUEST',
        details: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      });
    }

    try {
      const result = await orchestrator.execute({
        tenant: req.aiTenant,
        payload: parsed.data,
      });
      return res.status(200).json(result);
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        error: err.message || 'AI_HUB_ERROR',
      });
    }
  });

  app.post('/v1/chat/stream', requireTenantKey, async (req, res) => {
    const parsed = chatRespondRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'INVALID_REQUEST',
        details: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      });
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      const result = await orchestrator.execute({
        tenant: req.aiTenant,
        payload: parsed.data,
        onChunk: (chunk) => {
          res.write(`event: delta\ndata: ${JSON.stringify({ text: chunk })}\n\n`);
        },
      });
      res.write(`event: done\ndata: ${JSON.stringify(result)}\n\n`);
      return res.end();
    } catch (err) {
      res.write(`event: error\ndata: ${JSON.stringify({ error: err.message })}\n\n`);
      return res.end();
    }
  });

  return { app, usageMeter, providerRegistry, keyRegistry };
};
