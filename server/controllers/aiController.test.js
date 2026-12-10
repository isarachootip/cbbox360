import { describe, it, expect, vi, beforeEach } from 'vitest';

// DB unavailable -> exercises in-memory fallbacks for conversations, summaries and usage logs.
vi.mock('../../db.js', () => ({ query: vi.fn(async () => { throw new Error('DB_DOWN'); }) }));

import { aiGateway } from '../services/aiGateway.js';
import { updateBotSettings } from '../services/botSettingsStore.js';
import { postSuggestReply, postAiSummary, patchAiUsageLog, getAiUsageMetrics } from './aiController.js';

const mockRes = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn() });
const messages = [{ id: 'm1', sender: 'customer', text: 'พัสดุถึงเมื่อไรครับ' }];

const VALID_SUGGEST = JSON.stringify({
  replies: [{ label: 'ตอบสถานะ', text: 'สวัสดีค่ะ พัสดุจะถึงพรุ่งนี้ค่ะ' }],
  used_canned: [],
  missing_info: [],
  needs_human_check: false,
  escalate: false,
});

const VALID_SUMMARY = JSON.stringify({
  summary: 'ลูกค้าติดตามพัสดุ',
  intent: 'order_status',
  sentiment: 'neutral',
  urgency: 'medium',
  done: [],
  pending: ['ยืนยันวันส่ง'],
  next_step: 'แจ้งลูกค้า',
  suggest_ticket: { create: false, type: '', title: '' },
  suggest_lead: { create: false, title: '', est_value: null },
  labels: ['จัดส่ง'],
});

describe('aiController', () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    await updateBotSettings({ aiSuggestReplyEnabled: true, aiSummaryEnabled: true });
  });

  it('suggest-reply: 400 without conversationId, 403 when feature disabled', async () => {
    let res = mockRes();
    await postSuggestReply({ body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(400);

    await updateBotSettings({ aiSuggestReplyEnabled: false });
    res = mockRes();
    await postSuggestReply({ body: { conversationId: 'c1' } }, res);
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('suggest-reply: uses AI when configured and returns a logId', async () => {
    vi.spyOn(aiGateway, 'isConfigured').mockReturnValue(true);
    vi.spyOn(aiGateway, 'respondJson').mockResolvedValue({ ok: true, text: VALID_SUGGEST });
    const res = mockRes();
    await postSuggestReply({ body: { conversationId: 'c1', messages, agentName: 'สมหญิง' } }, res);
    expect(res.status).toHaveBeenCalledWith(200);
    const body = res.json.mock.calls[0][0];
    expect(body.replies[0].text).toContain('พรุ่งนี้');
    expect(body.logId).toMatch(/^ailog-/);
  });

  it('suggest-reply: falls back to local suggestions when AI is not configured', async () => {
    vi.spyOn(aiGateway, 'isConfigured').mockReturnValue(false);
    const res = mockRes();
    await postSuggestReply({ body: { conversationId: 'c1', messages } }, res);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(Array.isArray(res.json.mock.calls[0][0].replies)).toBe(true);
  });

  it('suggest-reply: 502 when AI output stays invalid after retry', async () => {
    vi.spyOn(aiGateway, 'isConfigured').mockReturnValue(true);
    vi.spyOn(aiGateway, 'respondJson').mockResolvedValue({ ok: true, text: 'not json' });
    const res = mockRes();
    await postSuggestReply({ body: { conversationId: 'c1', messages } }, res);
    expect(res.status).toHaveBeenCalledWith(502);
  });

  it('summary: uses AI when configured, then serves the cached result for the same message count', async () => {
    vi.spyOn(aiGateway, 'isConfigured').mockReturnValue(true);
    const spy = vi.spyOn(aiGateway, 'respondJson').mockResolvedValue({ ok: true, text: VALID_SUMMARY });

    const first = mockRes();
    await postAiSummary({ body: { conversationId: 'c-sum', messages } }, first);
    expect(first.status).toHaveBeenCalledWith(200);
    expect(first.json.mock.calls[0][0]).toMatchObject({ summary: 'ลูกค้าติดตามพัสดุ', cached: false, messageCount: 1 });

    const second = mockRes();
    await postAiSummary({ body: { conversationId: 'c-sum', messages } }, second);
    expect(second.json.mock.calls[0][0]).toMatchObject({ cached: true, messageCount: 1 });
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('summary: 403 when disabled; local fallback when AI is not configured', async () => {
    await updateBotSettings({ aiSummaryEnabled: false });
    let res = mockRes();
    await postAiSummary({ body: { conversationId: 'c2' } }, res);
    expect(res.status).toHaveBeenCalledWith(403);

    await updateBotSettings({ aiSummaryEnabled: true });
    vi.spyOn(aiGateway, 'isConfigured').mockReturnValue(false);
    res = mockRes();
    await postAiSummary({ body: { conversationId: 'c3', messages, forceRefresh: true } }, res);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json.mock.calls[0][0].cached).toBe(false);
  });

  it('usage logs: patch updates the in-memory log and metrics lists it', async () => {
    vi.spyOn(aiGateway, 'isConfigured').mockReturnValue(false);
    const created = mockRes();
    await postSuggestReply({ body: { conversationId: 'c-log', messages } }, created);
    const { logId } = created.json.mock.calls[0][0];

    const patched = mockRes();
    await patchAiUsageLog({ params: { id: logId }, body: { wasEdited: true, finalSentText: 'ok' } }, patched);
    expect(patched.json).toHaveBeenCalledWith({ status: 'ok', id: logId });

    const metrics = mockRes();
    await getAiUsageMetrics({}, metrics);
    const log = metrics.json.mock.calls[0][0].logs.find((l) => l.id === logId);
    expect(log).toMatchObject({ feature: 'suggest_reply', wasEdited: true, finalSentText: 'ok' });
  });
});
