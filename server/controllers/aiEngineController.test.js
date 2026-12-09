import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../db.js', () => ({ query: vi.fn(async () => ({ rows: [] })) }));

import { aiGateway } from '../services/aiGateway.js';
import { updateBotSettings } from '../services/botSettingsStore.js';
import {
  getAiStatus,
  postTestChat,
  postAutoReply,
  postKnowledgeIngest,
  getKnowledgeDocuments,
  deleteKnowledgeDocument,
  postKnowledgeSearch,
} from './aiEngineController.js';

const mockRes = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn() });
const okReply = { ok: true, data: { replyText: 'สวัสดีค่ะ', fastPath: false, provider: 'gemini', latencyMs: 50 } };

describe('aiEngineController', () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    await updateBotSettings({
      companyProfile: { companyName: 'ACME' },
      knowledgeItems: [{ title: 'เวลาทำการ', content: 'จ-ศ 9:00-18:00', isActive: true }],
    });
  });

  it('GET /status returns gateway status plus masked key source (never the raw key)', async () => {
    vi.spyOn(aiGateway, 'getStatus').mockResolvedValueOnce({ provider: 'gemini', configured: true });
    await updateBotSettings({ geminiApiKey: 'AIzaSySecret7777' });
    const res = mockRes();
    await getAiStatus({}, res);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      provider: 'gemini',
      configured: true,
      keySource: 'bot_settings',
      keyHint: '••••7777',
    });
  });

  it('POST /test-chat rejects empty messages with 400', async () => {
    const res = mockRes();
    await postTestChat({ body: { message: '  ' } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('POST /test-chat ignores client-supplied baseUrl/apiKey and grounds with bot settings', async () => {
    const spy = vi.spyOn(aiGateway, 'respond').mockResolvedValueOnce(okReply);
    const res = mockRes();
    await postTestChat({ body: { packId: 'general', message: 'สวัสดี', baseUrl: 'http://evil', apiKey: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(200);
    const payload = spy.mock.calls[0][0];
    expect(payload).not.toHaveProperty('baseUrl');
    expect(payload).not.toHaveProperty('apiKey');
    expect(payload.companyProfile).toEqual({ companyName: 'ACME' });
    expect(payload.knowledgeItems[0].title).toBe('เวลาทำการ');
  });

  it('POST /test-chat returns 503 with the reason when the gateway fails', async () => {
    vi.spyOn(aiGateway, 'respond').mockResolvedValueOnce({ ok: false, reason: 'GEMINI_TIMEOUT' });
    const res = mockRes();
    await postTestChat({ body: { message: 'สวัสดี' } }, res);
    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith({ ok: false, reason: 'GEMINI_TIMEOUT' });
  });

  it('POST /auto-reply merges canned responses into KM and returns replyText', async () => {
    const spy = vi.spyOn(aiGateway, 'respond').mockResolvedValueOnce(okReply);
    const res = mockRes();
    await postAutoReply(
      {
        body: {
          message: 'ทำไมเงียบ',
          history: [{ role: 'user', text: 'สวัสดี' }],
          customer: { name: 'สมชาย', tier: 'Gold' },
          cannedResponses: [{ title: 'ขออภัย', content: 'ขออภัยในความล่าช้าค่ะ' }],
        },
      },
      res
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ ok: true, replyText: 'สวัสดีค่ะ' });
    const payload = spy.mock.calls[0][0];
    expect(payload.customerContext).toEqual({ name: 'สมชาย', tier: 'Gold' });
    expect(payload.knowledgeItems.map((k) => k.title)).toEqual(['เวลาทำการ', 'ขออภัย']);
  });

  it('POST /auto-reply returns 400 for invalid history roles', async () => {
    const res = mockRes();
    await postAutoReply({ body: { message: 'hi', history: [{ role: 'system', text: 'x' }] } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('knowledge endpoints map gateway results to HTTP status codes', async () => {
    vi.spyOn(aiGateway.knowledge, 'ingest').mockResolvedValueOnce({ ok: true, data: { id: 'doc_1', chunkCount: 1 } });
    let res = mockRes();
    await postKnowledgeIngest({ body: { packId: 'general', title: 't', content: '0123456789', baseUrl: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(aiGateway.knowledge.ingest.mock.calls[0][0]).not.toHaveProperty('baseUrl');

    vi.spyOn(aiGateway.knowledge, 'list').mockResolvedValueOnce({ ok: true, data: [] });
    res = mockRes();
    await getKnowledgeDocuments({ query: { packId: 'general' } }, res);
    expect(res.json).toHaveBeenCalledWith({ ok: true, documents: [] });

    vi.spyOn(aiGateway.knowledge, 'remove').mockResolvedValueOnce({ ok: false, reason: 'DOCUMENT_NOT_FOUND' });
    res = mockRes();
    await deleteKnowledgeDocument({ params: { id: 'missing' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);

    vi.spyOn(aiGateway.knowledge, 'search').mockResolvedValueOnce({ ok: false, reason: 'INVALID_REQUEST' });
    res = mockRes();
    await postKnowledgeSearch({ body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });
});
