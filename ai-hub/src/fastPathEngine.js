/**
 * Fast-Path Matching Engine (<50ms, 0 LLM tokens).
 * Checks tenant knowledgeItems and domain pack fast-path rules before calling an LLM.
 */

const matchTenantKnowledge = (message, knowledgeItems = []) => {
  const clean = message.trim().toLowerCase();
  if (!clean || !Array.isArray(knowledgeItems) || knowledgeItems.length === 0) return null;

  let best = null;
  let bestScore = 0;

  for (const item of knowledgeItems) {
    if (!item || item.isActive === false) continue;
    let score = 0;
    if (item.title && clean.includes(item.title.toLowerCase())) score += 6;
    for (const tag of item.tags || []) {
      const cleanTag = String(tag).trim().toLowerCase();
      if (cleanTag && clean.includes(cleanTag)) score += 4;
    }
    const tokens = String(item.title || '')
      .toLowerCase()
      .split(/[\s,/()&-]+/)
      .filter((t) => t.length >= 3);
    for (const tok of tokens) {
      if (clean.includes(tok)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return bestScore >= 4 ? best : null;
};

export const matchFastPath = ({ message, pack, knowledgeItems = [], customerName }) => {
  const lower = message.trim().toLowerCase();

  // 1. Check tenant-provided grounded knowledge base first
  const kmHit = matchTenantKnowledge(message, knowledgeItems);
  if (kmHit) {
    const greeting = customerName ? `คุณ${customerName} ` : '';
    return {
      matched: true,
      intent: `km:${kmHit.title}`,
      replyText: `${greeting}${kmHit.content}`,
    };
  }

  // 2. Check domain pack fast-path rules
  for (const rule of pack.fastPathRules || []) {
    const hit = (rule.keywords || []).some((kw) => lower.includes(String(kw).toLowerCase()));
    if (hit) {
      return {
        matched: true,
        intent: rule.intent,
        replyText: rule.replyText,
        suggestedToolCall: rule.suggestedToolCall,
      };
    }
  }

  return { matched: false };
};
