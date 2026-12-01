import { callGeminiStructured } from './aiAssistantService.js';

const validateLiveAssistJson = (rawText) => {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || !Array.isArray(parsed.suggestedReplies)) {
      return { valid: false, error: 'Missing suggestedReplies array' };
    }
    return { valid: true, data: parsed };
  } catch (err) {
    return { valid: false, error: err.message };
  }
};

export const generateLiveAssistSuggestions = async ({
  utterance,
  siteLabel = 'Bangkok Hospital Phuket + Dibuk',
  callerName = 'ผู้ป่วย',
  recentTurns = [],
}) => {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return null; // Client falls back to deterministic local assist
  }

  const history = recentTurns
    .slice(-6)
    .map((t) => `${t.speaker === 'agent' ? 'เจ้าหน้าที่' : 'ผู้โทร'}: ${t.text}`)
    .join('\n');

  const systemInstruction = [
    'คุณคือ AI Agent Assist สำหรับเจ้าหน้าที่ Contact Center โรงพยาบาล',
    'วิเคราะห์คำพูดล่าสุดของผู้โทรและตอบเป็น JSON เท่านั้น:',
    '{ "emotion": "angry"|"stressed"|"anxious"|"neutral"|"positive",',
    '  "shouldAlertSupervisor": boolean, "alertReason": string,',
    '  "suggestedReplies": [{ "label": string, "text": string }] }',
    'ให้แนะนำคำตอบภาษาไทยสุภาพ กระชับ 2 ตัวเลือกที่ใช้พูดกับผู้ป่วยได้ทันที',
  ].join('\n');

  const userMessage = `สาขา: ${siteLabel}\nผู้โทร: ${callerName}\nบทสนทนาก่อนหน้า:\n${history || '-'}\n\nคำพูดล่าสุดของผู้โทร: ${utterance}`;

  const result = await callGeminiStructured({
    systemInstruction,
    userMessage,
    apiKey,
    validatorFn: validateLiveAssistJson,
  });

  if (!result.ok) return null;
  return { ...result.data, source: 'gemini' };
};

export const executeCallTransfer = async ({ callId, targetName, targetExt }) => {
  const threeCxApiUrl = (process.env.THREECX_CALL_CONTROL_URL || '').trim();
  const mode = threeCxApiUrl ? '3cx' : 'simulated';

  return {
    success: true,
    callId: callId || null,
    targetName,
    targetExt,
    transferredAt: new Date().toISOString(),
    mode,
  };
};
