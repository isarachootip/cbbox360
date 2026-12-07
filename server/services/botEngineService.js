import { query } from '../../db.js';
import { findServerRelevantKm } from './aiAssistantService.js';
import { isWithinBusinessHours } from '../utils/timeHelpers.js';
import { aiGateway } from './aiGateway.js';
import { getBotSettings } from './botSettingsStore.js';

// Re-exported for backward compatibility: settings state now lives in botSettingsStore.
export { initBotSettingsFromDb, getBotSettings, updateBotSettings } from './botSettingsStore.js';

const AI_HISTORY_TURNS = 10;

/** Maps chat messages to AI turns, dropping the trailing copy of the current customer message. */
const toAiHistory = (recentMessages = [], currentText = '') => {
  const turns = (recentMessages || []).slice(-AI_HISTORY_TURNS).map((m) => ({
    role: m.sender === 'customer' ? 'user' : 'assistant',
    text: String(m.text || ''),
  }));
  const last = turns[turns.length - 1];
  if (last && last.role === 'user' && last.text.trim() === String(currentText).trim()) turns.pop();
  return turns;
};

/**
 * Matches bot reply with prioritized fallback pipeline:
 * 1. Human Handoff -> 2. Keyword Rules -> 3. Welcome Message -> 4. AI Gateway -> 4.5 KM -> 5. Fail-Safe Fallback
 */
export const matchBotReply = async (
  text,
  isNewConv = false,
  customerName = 'คุณลูกค้า',
  recentMessages = [],
  now = new Date()
) => {
  const botSettings = getBotSettings();
  if (!botSettings || !botSettings.isEnabled) return null;

  const cleanText = (text || '').trim().toLowerCase();
  const isOffHours = !isWithinBusinessHours(now, botSettings.businessHours);

  // 1. Human handoff check
  if (botSettings.humanHandoffEnabled) {
    const isHandoff = botSettings.humanHandoffKeywords.some((k) =>
      cleanText.includes(k.trim().toLowerCase())
    );
    if (isHandoff) {
      return {
        replyText: botSettings.handoffMessage,
        type: 'handoff',
        isHandoff: true,
      };
    }
  }

  // 2. Keyword rules check
  const activeRules = (botSettings.rules || [])
    .filter((r) => r.isActive)
    .sort((a, b) => (a.priority || 99) - (b.priority || 99));

  for (const rule of activeRules) {
    for (const kw of rule.keywords || []) {
      const cleanKw = kw.trim().toLowerCase();
      if (!cleanKw) continue;
      const hit = rule.matchType === 'exact' ? cleanText === cleanKw : cleanText.includes(cleanKw);
      if (hit) {
        let reply = rule.customReplyText;
        if (!reply && rule.cannedResponseId) {
          try {
            const crRes = await query('SELECT content FROM canned_responses WHERE id = $1 LIMIT 1', [
              rule.cannedResponseId,
            ]);
            if (crRes.rows.length > 0) {
              reply = crRes.rows[0].content;
            }
          } catch (e) {
            console.error(e);
          }
        }
        if (reply) {
          const profile = botSettings.companyProfile || {};
          reply = reply
            .replace(/{customer_name}/g, customerName || 'คุณลูกค้า')
            .replace(/{company_name}/g, profile.companyName || botSettings.companyName || 'CusBox360')
            .replace(/{company_phone}/g, profile.phone || '')
            .replace(/{company_email}/g, profile.email || '')
            .replace(/{company_address}/g, profile.address || '');
          return { replyText: reply, type: 'rule', ruleName: rule.name, matchedKeyword: kw };
        }
      }
    }
  }

  // 3. Welcome message on new conversation
  if (isNewConv && botSettings.welcomeMessageEnabled) {
    let welcomeText = null;
    if (botSettings.welcomeCannedResponseId) {
      try {
        const crRes = await query('SELECT content FROM canned_responses WHERE id = $1 LIMIT 1', [
          botSettings.welcomeCannedResponseId,
        ]);
        if (crRes.rows.length > 0) {
          welcomeText = crRes.rows[0].content.replace(/{customer_name}/g, customerName || 'คุณลูกค้า');
        }
      } catch (e) {
        console.error(e);
      }
    }
    if (welcomeText) {
      return { replyText: welcomeText, type: 'welcome' };
    }
  }

  // 4. AI Gateway (fast-path KM → RAG → Gemini). Any failure falls through to KM / fallback below.
  if (aiGateway.isConfigured()) {
    const aiRes = await aiGateway.respond({
      message: text,
      history: toAiHistory(recentMessages, text),
      customerContext: { name: customerName },
      companyProfile: botSettings.companyProfile || { companyName: botSettings.companyName },
      isOffHours,
      knowledgeItems: botSettings.knowledgeItems || [],
    });

    if (aiRes.ok && aiRes.data?.replyText) {
      return {
        replyText: aiRes.data.replyText,
        type: aiRes.data.fastPath ? 'ai_fastpath' : 'ai',
        isAi: true,
        isOffHours,
        provider: aiRes.data.provider,
        latencyMs: aiRes.data.latencyMs,
      };
    }
    console.warn('[AI Reply Fallback]:', aiRes.reason || 'EMPTY_REPLY');
  }

  // 4.5 KM & Company Profile Grounded Fallback
  const matchedKm = findServerRelevantKm(text, botSettings.knowledgeItems);
  if (matchedKm) {
    return {
      replyText: matchedKm.content,
      type: 'km',
      ruleName: `KM: ${matchedKm.title}`,
      isAi: true,
    };
  }
  if (
    botSettings.companyProfile &&
    /บริษัทชื่อ|ชื่อบริษัท|ชื่ออะไร|ทำธุรกิจ|ธุรกิจอะไร|ขายอะไร|บริการอะไร|ติดต่อ|เบอร์โทร|อีเมล|email|ที่อยู่/.test(
      cleanText
    )
  ) {
    const p = botSettings.companyProfile;
    return {
      replyText: `สวัสดีค่ะคุณ${customerName} เราคือ ${p.companyName} ดำเนินธุรกิจ${p.businessType} (${p.description}) ติดต่อได้ที่โทร ${p.phone}, อีเมล ${p.email} หรือที่อยู่ ${p.address} เวลาทำการ ${p.businessHoursText} ค่ะ`,
      type: 'km',
      ruleName: 'KM: Company Profile',
      isAi: true,
    };
  }

  // 5. Fail-Safe Fallback: Never leave the conversation silent
  if (isOffHours && botSettings.offHoursMessageEnabled && botSettings.offHoursText) {
    return {
      replyText: botSettings.offHoursText,
      type: 'off_hours',
      isOffHours: true,
    };
  }

  const defaultFallback =
    botSettings.fallbackMessage ||
    'ขออภัยในความล่าช้าค่ะคุณลูกค้า 🙏 เจ้าหน้าที่ฝ่ายบริการลูกค้าได้รับข้อความแล้วและกำลังเร่งเข้ามาดูแลให้นะคะ';

  return {
    replyText: defaultFallback.replace(/{customer_name}/g, customerName || 'คุณลูกค้า'),
    type: 'fallback',
    isOffHours,
  };
};
