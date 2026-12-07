import { describe, it, expect, vi } from 'vitest';
import { chunkText } from '../rag/textChunker.js';
import { createEmbeddingAdapter } from '../rag/embeddingAdapter.js';

describe('RAG text chunking and embeddings', () => {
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

  it('uses the offline trigram hash embedding when Gemini is not configured', async () => {
    const adapter = createEmbeddingAdapter();
    expect(adapter.provider).toBe('local_hash');
    const vec = await adapter.embed('ตรวจสุขภาพหัวใจ');
    expect(vec).toHaveLength(128);
  });

  it('uses Gemini embeddings (normalized) when the client is configured', async () => {
    const geminiClient = {
      isConfigured: () => true,
      embedModel: 'gemini-embedding-001',
      embed: vi.fn(async () => [3, 4]),
    };
    const adapter = createEmbeddingAdapter({ geminiClient });
    expect(adapter.provider).toBe('gemini');
    expect(adapter.model).toBe('gemini-embedding-001');
    const vec = await adapter.embed('ตรวจสุขภาพหัวใจ');
    expect(vec[0]).toBeCloseTo(0.6, 4);
    expect(vec[1]).toBeCloseTo(0.8, 4);
  });

  it('falls back to the hash embedding when Gemini embedding fails', async () => {
    const geminiClient = {
      isConfigured: () => true,
      embedModel: 'gemini-embedding-001',
      embed: vi.fn(async () => {
        throw new Error('GEMINI_EMBED_HTTP_500');
      }),
    };
    const vec = await createEmbeddingAdapter({ geminiClient }).embed('ตรวจสุขภาพหัวใจ');
    expect(vec).toHaveLength(128);
  });
});
