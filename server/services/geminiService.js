/**
 * Gemini AI Smart Auto-Reply Service
 * Generates context-aware, empathetic customer service replies grounded with Company Profile & KM
 */
import { formatServerKnowledge } from '../utils/promptBuilder.js';

export const getActiveGeminiModel = () => (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();

const buildGeminiEndpoint = (model, apiKey) => {
  const cleanKey = String(apiKey || '').trim();
  if (cleanKey.startsWith('AQ.')) {
    return {
      url: `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(model)}:generateContent`,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cleanKey },
    };
  }
  return {
    url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
    headers: { 'Content-Type': 'application/json' },
  };
};

/**
 * Builds grounding prompt for Gemini model
 */
export const buildGeminiPrompt = ({
  prompt,
  recentMessages = [],
  customerName = 'คุณลูกค้า',
  isOffHours = false,
  companyName = 'CusBox360',
  companyProfile = null,
  knowledgeItems = [],
}) => {
  const resolvedCompanyName = companyProfile?.companyName || companyName || 'CusBox360';
  const hoursText = companyProfile?.businessHoursText || 'จ.-ศ. 08:30 - 18:00 น.';
  const knowledgeSection = formatServerKnowledge(companyProfile, knowledgeItems);

  const historyText = recentMessages
    .slice(-8)
    .map((m) => `${m.sender === 'customer' ? customerName : 'แอดมิน/บอท'}: ${m.text || ''}`)
    .join('\n');

  return `คุณคือผู้ช่วยบริการลูกค้าอัจฉริยะ (AI Customer Care Assistant) ของบริษัท "${resolvedCompanyName}"
บุคลิก: สุภาพ อ่อนน้อม ใส่ใจ เป็นมืออาชีพ ตอบด้วยภาษาไทยที่นุ่มนวล (ใช้ คะ/ค่ะ)
ชื่อลูกค้าที่กำลังคุยด้วย: ${customerName}

ข้อมูลบริษัทและคลังความรู้ (Knowledge Base สำหรับใช้อ้างอิงตอบลูกค้า):
${knowledgeSection || `- ชื่อบริษัท: ${resolvedCompanyName}\n- เวลาทำการ: ${hoursText}`}

บริบทเวลาทำการ:
${
  isOffHours
    ? `- [สำคัญ] ขณะนี้เป็น "นอกเวลาทำการ" (เวลาทำการปกติ: ${hoursText}) หากลูกค้าถามข้อมูลบริษัท ธุรกิจ เบอร์โทร อีเมล หรือข้อสงสัยทั่วไปที่มีในคลังความรู้ สามารถตอบได้ทันที พร้อมแจ้งอย่างสุภาพว่าขณะนี้นอกเวลาทำการ และทีมงานเจ้าหน้าที่จะเข้ามาประสานงานต่อในเวลาทำการ`
    : '- ขณะนี้อยู่ในเวลาทำการตามปกติ'
}

ประวัติการสนทนาล่าสุด:
${historyText || '(ไม่มีประวัติก่อนหน้า)'}

ข้อความล่าสุดจากลูกค้า: "${prompt}"

คำแนะนำในการตอบ:
1. หากลูกค้าถามว่า "บริษัทชื่ออะไร", "ทำธุรกิจอะไร", "ขอเบอร์โทร", "ขออีเมล" หรือช่องทางติดต่อ: ให้ตอบจากข้อมูลบริษัทและคลังความรู้ด้านบนอย่างครบถ้วนและชัดเจน
2. หากลูกค้าถามว่า "ทำไมเงียบ", "มีใครอยู่ไหม", หรือรอนาน: ขออภัยในความล่าช้าด้วยความจริงใจ ให้ความมั่นใจว่าระบบและทีมงานได้รับข้อความแล้ว และยินดีดูแลทันที
3. ตอบกระชับ ชัดเจน ไม่เกิน 2-4 ประโยค ไม่ใช้คำตอบแบบหุ่นยนต์แข็งทื่อ
4. ไม่ให้สัญญาหรือตกลงเรื่องเงินหรือการเคลมที่อยู่นอกเหนืออำนาจ
5. ส่งเฉพาะข้อความที่จะส่งตอบลูกค้าใน LINE เท่านั้น (ไม่ต้องใส่คำนำ เช่น "คำตอบ:")`;
};

/**
 * Generates an AI response using Gemini Flash API
 */
export const generateGeminiReply = async ({
  prompt,
  recentMessages = [],
  customerName = 'คุณลูกค้า',
  isOffHours = false,
  companyName = 'CusBox360',
  companyProfile = null,
  knowledgeItems = [],
  apiKey = process.env.GEMINI_API_KEY,
}) => {
  if (!apiKey || !prompt?.trim()) {
    return null;
  }

  const promptContent = buildGeminiPrompt({
    prompt,
    recentMessages,
    customerName,
    isOffHours,
    companyName,
    companyProfile,
    knowledgeItems,
  });

  const primaryModel = getActiveGeminiModel();
  const candidateModels = primaryModel === 'gemini-2.0-flash'
    ? [primaryModel]
    : [primaryModel, 'gemini-2.0-flash'];

  for (const modelName of candidateModels) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7500); // 7.5s max

    try {
      const endpoint = buildGeminiEndpoint(modelName, apiKey);
      const response = await fetch(endpoint.url, {
        method: 'POST',
        headers: endpoint.headers,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: promptContent }] }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 250,
          },
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        console.warn(`[Gemini API Error (${modelName})]: HTTP ${response.status} - ${errText.slice(0, 150)}`);
        if (response.status === 404) continue; // Try fallback model if retired/unavailable
        return null;
      }

      const data = await response.json();
      const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!candidateText) return null;

      return { replyText: candidateText, isAi: true };
    } catch (err) {
      clearTimeout(timeoutId);
      console.warn(`[Gemini Fetch Error (${modelName})]: ${err.message}`);
      return null;
    }
  }
  return null;
};
