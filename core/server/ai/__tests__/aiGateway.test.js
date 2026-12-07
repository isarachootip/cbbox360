import { describe, it, expect, vi, beforeAll } from 'vitest';
import { createAiGateway } from '../aiGateway.js';
import { createRagService } from '../rag/ragService.js';
import { createEmbeddingAdapter } from '../rag/embeddingAdapter.js';
import { createUsageMeter } from '../usageMeter.js';
import { runWithTenantContext } from '../../tenancy/tenantContext.js';
import { registerIndustryAiPacks } from '../../../../modules/ai-packs/index.js';

beforeAll(() => registerIndustryAiPacks());

const fakeGemini = (overrides = {}) => ({
  isConfigured: () => true,
  getMode: () => 'online',
  model: 'gemini-test',
  embedModel: 'embed-test',
  generate: vi.fn(async ({ systemPrompt }) => ({
    text: 'คำตอบจาก Gemini',
    model: 'gemini-test',
    usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15, systemPrompt },
  })),
  embed: vi.fn(),
  ...overrides,
});

const buildGateway = (gemini = fakeGemini()) => {
  const ragService = createRagService({ embeddingAdapter: createEmbeddingAdapter() });
  const usageMeter = createUsageMeter();
  return { gateway: createAiGateway({ geminiClient: gemini, ragService, usageMeter }), gemini, ragService };
};

const asTenant = (tenantId, fn) => runWithTenantContext({ tenantId }, fn);

describe('aiGateway.respond', () => {
  it('serves pack fast-path replies without calling Gemini (0 tokens)', async () => {
    const { gateway, gemini } = buildGateway();
    const res = await asTenant('t-fnb', () =>
      gateway.respond({ packId: 'fnb_steakboss', message: 'มีเมนูแนะนำอะไรอร่อยบ้างครับ' })
    );
    expect(res.ok).toBe(true);
    expect(res.data.fastPath).toBe(true);
    expect(res.data.usage.totalTokens).toBe(0);
    expect(gemini.generate).not.toHaveBeenCalled();
  });

  it('defaults to the general pack and grounds the prompt with company profile and off-hours context', async () => {
    const { gateway, gemini } = buildGateway();
    const res = await asTenant('t-default', () =>
      gateway.respond({
        message: 'อยากทราบรายละเอียดเพิ่มเติมครับ',
        customerContext: { name: 'สมชาย' },
        companyProfile: { companyName: 'ACME Logistics', phone: '02-111-2222' },
        isOffHours: true,
      })
    );
    expect(res.ok).toBe(true);
    expect(res.data.packId).toBe('general');
    expect(res.data.provider).toBe('gemini');
    const { systemPrompt, messages } = gemini.generate.mock.calls[0][0];
    expect(systemPrompt).toContain('ACME Logistics');
    expect(systemPrompt).toContain('02-111-2222');
    expect(systemPrompt).toContain('นอกเวลาทำการ');
    expect(systemPrompt).toContain('สมชาย');
    expect(messages[messages.length - 1]).toEqual({ role: 'user', text: 'อยากทราบรายละเอียดเพิ่มเติมครับ' });
  });

  it('injects tenant-scoped RAG hits and citations into the LLM prompt', async () => {
    const { gateway, gemini } = buildGateway();
    await asTenant('t-hospital', () =>
      gateway.knowledge.ingest({
        packId: 'hospital',
        title: 'แพ็กเกจ Executive Heart Checkup 2026',
        content: 'แพ็กเกจตรวจสุขภาพหัวใจ Executive Heart Checkup ราคา 9,900 บาท รวม EKG และ Echo',
      })
    );
    const res = await asTenant('t-hospital', () =>
      gateway.respond({ packId: 'hospital', message: 'Executive Heart Checkup ราคาเท่าไร' })
    );
    expect(res.ok).toBe(true);
    expect(res.data.ragHits).toBeGreaterThanOrEqual(1);
    expect(res.data.citations[0].title).toBe('แพ็กเกจ Executive Heart Checkup 2026');
    expect(gemini.generate.mock.calls[0][0].systemPrompt).toContain('9,900');
  });

  it('never leaks knowledge documents across tenants', async () => {
    const { gateway } = buildGateway();
    await asTenant('t-hospital', () =>
      gateway.knowledge.ingest({
        packId: 'hospital',
        title: 'Executive Heart Checkup',
        content: 'Executive Heart Checkup ราคา 9,900 บาท สำหรับผู้บริหาร',
      })
    );
    const cross = await asTenant('t-other', () =>
      gateway.knowledge.search({ packId: 'hospital', query: 'Executive Heart Checkup 9,900' })
    );
    expect(cross.ok).toBe(true);
    expect(cross.data.hits).toHaveLength(0);
    const otherDocs = await asTenant('t-other', () => gateway.knowledge.list({}));
    expect(otherDocs.data).toHaveLength(0);
  });

  it('returns ok:false with the Gemini error instead of throwing', async () => {
    const failing = fakeGemini({ generate: vi.fn(async () => { throw new Error('GEMINI_HTTP_500: boom'); }) });
    const { gateway } = buildGateway(failing);
    const res = await asTenant('t-default', () => gateway.respond({ message: 'สอบถามข้อมูลหน่อยครับ' }));
    expect(res.ok).toBe(false);
    expect(res.reason).toContain('GEMINI_HTTP_500');
  });

  it('rejects unknown packs and empty messages with ok:false', async () => {
    const { gateway } = buildGateway();
    expect((await gateway.respond({ packId: 'nope', message: 'hi' })).reason).toContain('UNKNOWN_PACK');
    expect((await gateway.respond({ message: '   ' })).reason).toBe('INVALID_REQUEST');
  });

  it('tolerates noisy internal input (empty history turns, oversized KM)', async () => {
    const { gateway, gemini } = buildGateway();
    const res = await gateway.respond({
      message: 'ช่วยตรวจสอบให้หน่อยครับ',
      history: [
        { role: 'assistant', text: 'ข้อความต้อนรับ' },
        { role: 'user', text: '' },
        { role: 'user', text: 'ก่อนหน้า' },
        { role: 'assistant', text: 'สวัสดีค่ะ' },
      ],
      knowledgeItems: [{ title: 'ยาว', content: 'ก'.repeat(5000) }],
    });
    expect(res.ok).toBe(true);
    const { messages } = gemini.generate.mock.calls[0][0];
    expect(messages.map((m) => m.text)).toEqual(['ก่อนหน้า', 'สวัสดีค่ะ', 'ช่วยตรวจสอบให้หน่อยครับ']);
  });
});

describe('aiGateway.respondJson', () => {
  it('calls Gemini in JSON mode and returns the raw text', async () => {
    const gemini = fakeGemini({
      generate: vi.fn(async () => ({ text: '{"a":1}', model: 'm', usage: { promptTokens: 1, completionTokens: 1, totalTokens: 2 } })),
    });
    const { gateway } = buildGateway(gemini);
    const res = await gateway.respondJson({ systemInstruction: 'sys', userMessage: 'u' });
    expect(res).toEqual({ ok: true, text: '{"a":1}' });
    expect(gemini.generate.mock.calls[0][0].json).toBe(true);
  });

  it('returns ok:false when Gemini is not configured', async () => {
    const gemini = fakeGemini({
      isConfigured: () => false,
      generate: vi.fn(async () => { throw new Error('GEMINI_API_KEY_NOT_CONFIGURED'); }),
    });
    const { gateway } = buildGateway(gemini);
    expect(gateway.isConfigured()).toBe(false);
    const res = await gateway.respondJson({ systemInstruction: 'sys', userMessage: 'u' });
    expect(res).toEqual({ ok: false, reason: 'GEMINI_API_KEY_NOT_CONFIGURED' });
  });
});

describe('aiGateway.getStatus', () => {
  it('reports provider, rag storage mode, packs and per-tenant usage', async () => {
    const { gateway } = buildGateway();
    await asTenant('t-fnb', () => gateway.respond({ packId: 'fnb_steakboss', message: 'เมนูแนะนำ' }));
    const status = await asTenant('t-fnb', () => gateway.getStatus());
    expect(status).toMatchObject({ provider: 'gemini', configured: true, model: 'gemini-test' });
    expect(status.rag.storageMode).toBe('in_memory');
    expect(status.packs.map((p) => p.id)).toContain('general');
    expect(status.usage.totalRequests).toBe(1);
  });
});
