import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { chunkText } from '../rag/textChunker.js';
import { createEmbeddingAdapter } from '../rag/embeddingAdapter.js';
import { createAiHubApp } from '../app.js';

describe('ai-hub multi-tenant hybrid RAG engine', () => {
  let server;
  let baseUrl;

  beforeAll(async () => {
    const { app } = createAiHubApp({
      tenantKeys: [
        {
          apiKey: 'rag_key_hospital',
          tenantId: 'tenant-hospital',
          name: 'Bangkok Hospital',
          allowedPacks: ['hospital'],
          monthlyTokenLimit: 100_000,
          requestsPerMinute: 120,
        },
        {
          apiKey: 'rag_key_steakboss',
          tenantId: 'tenant-steakboss',
          name: 'Steakboss',
          allowedPacks: ['fnb_steakboss'],
          monthlyTokenLimit: 100_000,
          requestsPerMinute: 120,
        },
      ],
      providers: { defaultProvider: 'deterministic' },
    });

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('chunks long documents with configurable overlap without losing content', () => {
    const longText = Array.from(
      { length: 12 },
      (_, i) => `ย่อหน้า ${i + 1}: แพ็กเกจตรวจสุขภาพหัวใจโรงพยาบาลกรุงเทพภูเก็ต ครอบคลุมการตรวจ EKG และ Echo`
    ).join('\n\n');

    const chunks = chunkText(longText, { chunkSize: 220, overlap: 50 });
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks[0]).toContain('ย่อหน้า 1');
    expect(chunks[chunks.length - 1]).toContain('ย่อหน้า 12');
  });

  it('supports On-Premise Ollama/vLLM openai_compatible embedding adapter', async () => {
    const mockFetch = async () => ({
      ok: true,
      json: async () => ({
        data: [{ embedding: [0.6, 0.8, 0, 0] }],
      }),
    });

    const adapter = createEmbeddingAdapter({
      provider: 'openai_compatible',
      localBaseUrl: 'http://onprem-ollama.local:11434',
      localModel: 'bge-m3',
      fetchFn: mockFetch,
    });

    expect(adapter.provider).toBe('openai_compatible');
    expect(adapter.model).toBe('bge-m3');
    const vec = await adapter.embed('ตรวจสุขภาพหัวใจ');
    expect(vec).toHaveLength(4);
    expect(vec[0]).toBeCloseTo(0.6, 4);
  });

  it('ingests Thai documents, retrieves Top-K chunks, and enforces strict multi-tenant isolation', async () => {
    // 1. Hospital tenant ingests confidential checkup package
    const ingestHosp = await fetch(`${baseUrl}/v1/knowledge/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-AI-Hub-Key': 'rag_key_hospital' },
      body: JSON.stringify({
        packId: 'hospital',
        title: 'แพ็กเกจ Executive Heart Checkup 2026',
        content:
          'แพ็กเกจตรวจสุขภาพหัวใจ Executive Heart Checkup ราคา 9,900 บาท รวมตรวจคลื่นไฟฟ้าหัวใจ EKG และอัลตราซาวด์หัวใจ Echo โดย นพ.กิตติพงศ์ วงศ์เวช',
      }),
    });
    expect(ingestHosp.status).toBe(201);
    const hospDoc = (await ingestHosp.json()).document;
    expect(hospDoc.chunkCount).toBe(1);

    // 2. Steakboss tenant ingests wagyu steak guide
    const ingestFnb = await fetch(`${baseUrl}/v1/knowledge/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-AI-Hub-Key': 'rag_key_steakboss' },
      body: JSON.stringify({
        packId: 'fnb_steakboss',
        title: 'สูตรเนื้อวากิว MB6+ Steakboss',
        content:
          'เนื้อวากิวออสเตรเลีย MB6+ ริบอาย 300 กรัม ราคา 1,290 บาท แนะนำสุก Medium Rare สำหรับผู้แพ้นมวัวเปลี่ยนมันบดเป็นสลัดร็อกเก็ตได้ฟรี',
      }),
    });
    expect(ingestFnb.status).toBe(201);

    // 3. Hospital chat query retrieves Executive Heart Checkup with citations
    const chatRes = await fetch(`${baseUrl}/v1/chat/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-AI-Hub-Key': 'rag_key_hospital' },
      body: JSON.stringify({
        packId: 'hospital',
        message: 'Executive Heart Checkup ราคาเท่าไร ตรวจอะไรบ้าง',
      }),
    });
    expect(chatRes.status).toBe(200);
    const chatData = await chatRes.json();
    expect(chatData.ragHits).toBeGreaterThanOrEqual(1);
    expect(chatData.citations[0].title).toBe('แพ็กเกจ Executive Heart Checkup 2026');
    expect(chatData.replyText).toContain('9,900');

    // 4. Isolation check: Steakboss searching for hospital package gets 0 hits
    const crossSearch = await fetch(`${baseUrl}/v1/knowledge/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-AI-Hub-Key': 'rag_key_steakboss' },
      body: JSON.stringify({
        packId: 'fnb_steakboss',
        query: 'Executive Heart Checkup 9,900',
      }),
    });
    const crossData = await crossSearch.json();
    expect(crossData.hits.some((h) => h.title.includes('Executive Heart'))).toBe(false);

    // 5. Delete document removes it from future search
    const delRes = await fetch(`${baseUrl}/v1/knowledge/documents/${hospDoc.id}`, {
      method: 'DELETE',
      headers: { 'X-AI-Hub-Key': 'rag_key_hospital' },
    });
    expect(delRes.status).toBe(200);

    const afterDel = await fetch(`${baseUrl}/v1/knowledge/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-AI-Hub-Key': 'rag_key_hospital' },
      body: JSON.stringify({ packId: 'hospital', query: 'Executive Heart Checkup' }),
    });
    expect((await afterDel.json()).hits).toHaveLength(0);
  });
});
