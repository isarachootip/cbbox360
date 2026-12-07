import express from 'express';
import cors from 'cors';
import {
  chatRespondRequestSchema,
  ragIngestRequestSchema,
  ragSearchRequestSchema,
} from './schemas.js';
import { createTenantAuthMiddleware, createTenantKeyRegistry } from './tenantAuth.js';
import { createUsageMeter } from './usageMeter.js';
import { listBusinessPacks } from './packs/registry.js';
import { createProviderRegistry } from './providers/providerRegistry.js';
import { createChatOrchestrator } from './chatOrchestrator.js';
import { createRagService } from './rag/ragService.js';

export const createAiHubApp = (options = {}) => {
  const app = express();
  const usageMeter = options.usageMeter || createUsageMeter();
  const keyRegistry = options.keyRegistry || createTenantKeyRegistry(options.tenantKeys);
  const providerRegistry = options.providerRegistry || createProviderRegistry(options.providers);
  const ragService = options.ragService || createRagService(options.rag);
  const orchestrator = createChatOrchestrator({ providerRegistry, usageMeter, ragService });
  const requireTenantKey = createTenantAuthMiddleware({ keyRegistry, usageMeter });

  app.use(cors());
  app.use(express.json({ limit: '4mb' }));

  app.get('/health', (_req, res) => {
    const providerStatus = providerRegistry.getStatus();
    res.status(200).json({
      status: 'ok',
      service: 'cb360-ai-hub',
      version: '1.1.0',
      ...providerStatus,
      rag: ragService.getStatus(),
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

  app.post('/v1/knowledge/ingest', requireTenantKey, async (req, res) => {
    const parsed = ragIngestRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'INVALID_REQUEST',
        details: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      });
    }
    const allowed = req.aiTenant.allowedPacks || [];
    if (allowed.length > 0 && !allowed.includes(parsed.data.packId)) {
      return res.status(403).json({ error: `PACK_NOT_ALLOWED: ${parsed.data.packId}` });
    }
    try {
      const document = await ragService.ingestDocument({
        tenantId: req.aiTenant.tenantId,
        ...parsed.data,
      });
      return res.status(201).json({ success: true, document });
    } catch (err) {
      return res.status(err.statusCode || 500).json({ error: err.message });
    }
  });

  app.get('/v1/knowledge/documents', requireTenantKey, async (req, res) => {
    const packId = typeof req.query?.packId === 'string' ? req.query.packId : undefined;
    const documents = await ragService.listDocuments({
      tenantId: req.aiTenant.tenantId,
      packId,
    });
    return res.status(200).json({ tenantId: req.aiTenant.tenantId, documents });
  });

  app.delete('/v1/knowledge/documents/:id', requireTenantKey, async (req, res) => {
    const deleted = await ragService.deleteDocument({
      tenantId: req.aiTenant.tenantId,
      documentId: req.params.id,
    });
    if (!deleted) return res.status(404).json({ error: 'DOCUMENT_NOT_FOUND' });
    return res.status(200).json({ success: true, deletedId: req.params.id });
  });

  app.post('/v1/knowledge/search', requireTenantKey, async (req, res) => {
    const parsed = ragSearchRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'INVALID_REQUEST' });
    }
    const result = await ragService.retrieveContext({
      tenantId: req.aiTenant.tenantId,
      ...parsed.data,
    });
    return res.status(200).json(result);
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
      const result = await orchestrator.execute({ tenant: req.aiTenant, payload: parsed.data });
      return res.status(200).json(result);
    } catch (err) {
      return res.status(err.statusCode || 500).json({ error: err.message || 'AI_HUB_ERROR' });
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

  return { app, usageMeter, providerRegistry, keyRegistry, ragService };
};
