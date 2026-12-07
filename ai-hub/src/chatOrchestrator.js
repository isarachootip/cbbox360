import { getBusinessPack } from './packs/registry.js';
import { matchFastPath } from './fastPathEngine.js';

const buildSystemPrompt = ({
  pack,
  customerContext,
  knowledgeItems = [],
  ragHits = [],
  tools = [],
}) => {
  const sections = [pack.systemPrompt];

  if (customerContext?.name || customerContext?.tier || customerContext?.siteId) {
    sections.push(
      `บริบทลูกค้า: ชื่อ=${customerContext.name || 'ไม่ระบุ'}, ระดับ=${
        customerContext.tier || '-'
      }, สาขา=${customerContext.siteId || '-'}`
    );
  }

  if (ragHits.length > 0) {
    const ragBlock = ragHits
      .map((hit, idx) => `[เอกสาร ${idx + 1}: ${hit.title}] ${hit.content}`)
      .join('\n\n');
    sections.push(
      `ข้อมูลอ้างอิงที่ค้นพบจากคลังเอกสาร RAG (ให้ยึดข้อมูลนี้เป็นหลักในการตอบ ห้ามแต่งข้อมูล):\n${ragBlock}`
    );
  }

  const activeKm = knowledgeItems.filter((k) => k && k.isActive !== false).slice(0, 12);
  if (activeKm.length > 0) {
    const kmBlock = activeKm.map((k) => `- ${k.title}: ${k.content}`).join('\n');
    sections.push(`ฐานความรู้ของธุรกิจ (Knowledge Base):\n${kmBlock}`);
  }

  const mergedTools = [...(pack.defaultTools || []), ...tools];
  if (mergedTools.length > 0) {
    const toolLines = mergedTools.map((t) => `- ${t.name}: ${t.description}`).join('\n');
    sections.push(`เครื่องมือที่รองรับ:\n${toolLines}`);
  }

  return sections.join('\n\n');
};

export const createChatOrchestrator = ({ providerRegistry, usageMeter, ragService }) => {
  const execute = async ({ tenant, payload, onChunk }) => {
    const startMs = Date.now();
    const traceId = `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const pack = getBusinessPack(payload.packId);
    if (!pack) {
      const err = new Error(`UNKNOWN_PACK: ${payload.packId}`);
      err.statusCode = 400;
      throw err;
    }

    if (
      Array.isArray(tenant.allowedPacks) &&
      tenant.allowedPacks.length > 0 &&
      !tenant.allowedPacks.includes(pack.id)
    ) {
      const err = new Error(`PACK_NOT_ALLOWED: ${pack.id}`);
      err.statusCode = 403;
      throw err;
    }

    // Tier 1: Fast-Path (<50ms, 0 LLM tokens)
    const fast = matchFastPath({
      message: payload.message,
      pack,
      knowledgeItems: payload.knowledgeItems,
      customerName: payload.customerContext?.name,
    });

    if (fast.matched) {
      const latencyMs = Math.max(1, Date.now() - startMs);
      if (typeof onChunk === 'function') {
        onChunk(fast.replyText);
      }
      const usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
      usageMeter.recordUsage({
        tenantId: tenant.tenantId,
        packId: pack.id,
        provider: 'fast_path',
        model: 'rule-km-fastpath-v1',
        fastPath: true,
        ...usage,
        latencyMs,
      });
      return {
        replyText: fast.replyText,
        fastPath: true,
        intent: fast.intent,
        packId: pack.id,
        provider: 'fast_path',
        model: 'rule-km-fastpath-v1',
        latencyMs,
        usage,
        suggestedToolCall: fast.suggestedToolCall,
        traceId,
      };
    }

    // Tier 1.5: Hybrid RAG Retrieval (Vector + Keyword, strictly scoped by tenantId + packId)
    let ragHits = [];
    let citations = [];
    if (ragService && payload.useRag !== false) {
      const retrieved = await ragService.retrieveContext({
        tenantId: tenant.tenantId,
        packId: pack.id,
        query: payload.message,
        topK: payload.ragTopK || 4,
      });
      ragHits = retrieved.hits;
      citations = retrieved.citations;
    }

    // Tier 2: LLM Provider Adapter (Online Gemini or On-Premise vLLM/Ollama)
    const adapter = providerRegistry.resolveAdapter(payload.providerOverride);
    const systemPrompt = buildSystemPrompt({
      pack,
      customerContext: payload.customerContext,
      knowledgeItems: payload.knowledgeItems,
      ragHits,
      tools: payload.tools,
    });
    const messages = [
      ...(payload.history || []),
      { role: 'user', text: payload.message },
    ];

    let llmResult;
    try {
      const callArgs = {
        systemPrompt,
        messages,
        temperature: payload.temperature ?? 0.4,
        maxTokens: payload.maxTokens ?? 512,
        packName: pack.name,
        customerName: payload.customerContext?.name,
        ragHits,
        onChunk,
      };
      llmResult =
        typeof onChunk === 'function'
          ? await adapter.stream(callArgs)
          : await adapter.generate(callArgs);
    } catch {
      const fallback = providerRegistry.resolveAdapter('deterministic');
      llmResult =
        typeof onChunk === 'function'
          ? await fallback.stream({
              systemPrompt,
              messages,
              packName: pack.name,
              customerName: payload.customerContext?.name,
              ragHits,
              onChunk,
            })
          : await fallback.generate({
              systemPrompt,
              messages,
              packName: pack.name,
              customerName: payload.customerContext?.name,
              ragHits,
            });
    }

    const latencyMs = Math.max(1, Date.now() - startMs);
    usageMeter.recordUsage({
      tenantId: tenant.tenantId,
      packId: pack.id,
      provider: llmResult.provider,
      model: llmResult.model,
      fastPath: false,
      ...llmResult.usage,
      latencyMs,
    });

    return {
      replyText: llmResult.text,
      fastPath: false,
      packId: pack.id,
      provider: llmResult.provider,
      model: llmResult.model,
      latencyMs,
      usage: llmResult.usage,
      ragHits: ragHits.length,
      citations,
      traceId,
    };
  };

  return { execute };
};
