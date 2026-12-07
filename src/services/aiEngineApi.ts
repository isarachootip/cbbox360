/**
 * aiEngineApi.ts — Client for the in-process AI engine endpoints (/api/ai/*).
 * The Gemini API key never reaches the browser; every call goes through the CB360 server.
 */
import { z } from 'zod';
import {
  AiApiResult,
  AiChatReply,
  AiEngineStatus,
  AiTurn,
  RagDocument,
  RagSearchHit,
  aiChatReplySchema,
  aiEngineStatusSchema,
  ragDocumentSchema,
  ragSearchHitSchema,
} from '../types/aiEngine';

const failureSchema = z.object({ reason: z.string().optional() });

const request = async <T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<AiApiResult<T>> => {
  try {
    const res = await fetch(`/api/ai${path}`, {
      credentials: 'include',
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    });
    const json: unknown = await res.json().catch(() => ({}));
    if (!res.ok) {
      const failure = failureSchema.safeParse(json);
      return { ok: false, reason: (failure.success && failure.data.reason) || `HTTP_${res.status}` };
    }
    const parsed = schema.safeParse(json);
    return parsed.success ? { ok: true, data: parsed.data } : { ok: false, reason: 'INVALID_RESPONSE' };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'NETWORK_ERROR' };
  }
};

const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

export const fetchAiStatus = (): Promise<AiApiResult<AiEngineStatus>> => request('/status', aiEngineStatusSchema);

export const testAiChat = async (packId: string, message: string): Promise<AiApiResult<AiChatReply>> => {
  const res = await request('/test-chat', z.object({ data: aiChatReplySchema }), post({ packId, message }));
  return res.ok ? { ok: true, data: res.data.data } : res;
};

export interface AutoReplyRequest {
  message: string;
  history: AiTurn[];
  customer?: { name?: string; tier?: string };
  cannedResponses?: Array<{ title: string; content: string }>;
}

export const requestAiAutoReply = async (input: AutoReplyRequest): Promise<AiApiResult<string>> => {
  const res = await request('/auto-reply', z.object({ replyText: z.string() }), post(input));
  return res.ok ? { ok: true, data: res.data.replyText } : res;
};

export const listKnowledgeDocuments = async (packId: string): Promise<AiApiResult<RagDocument[]>> => {
  const qs = new URLSearchParams({ packId });
  const res = await request(`/knowledge/documents?${qs.toString()}`, z.object({ documents: z.array(ragDocumentSchema) }));
  return res.ok ? { ok: true, data: res.data.documents } : res;
};

export const ingestKnowledgeDocument = async (
  packId: string,
  title: string,
  content: string
): Promise<AiApiResult<RagDocument>> => {
  const res = await request('/knowledge/ingest', z.object({ document: ragDocumentSchema }), post({ packId, title, content }));
  return res.ok ? { ok: true, data: res.data.document } : res;
};

export const deleteKnowledgeDocument = async (documentId: string): Promise<AiApiResult<string>> => {
  const res = await request(`/knowledge/documents/${encodeURIComponent(documentId)}`, z.object({ deletedId: z.string() }), {
    method: 'DELETE',
  });
  return res.ok ? { ok: true, data: res.data.deletedId } : res;
};

export const searchKnowledge = async (packId: string, query: string): Promise<AiApiResult<RagSearchHit[]>> => {
  const res = await request('/knowledge/search', z.object({ hits: z.array(ragSearchHitSchema) }), post({ packId, query, topK: 3 }));
  return res.ok ? { ok: true, data: res.data.hits } : res;
};
