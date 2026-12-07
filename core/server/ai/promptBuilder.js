/**
 * promptBuilder.js — Builds the grounded system prompt for the LLM tier.
 * Sections: pack persona → company profile → business hours → customer → RAG → KM → tools → reply rules.
 */

const COMPANY_FIELDS = [
  ['companyName', 'ชื่อบริษัท'],
  ['businessType', 'ประเภทธุรกิจ'],
  ['description', 'รายละเอียด'],
  ['phone', 'เบอร์โทร'],
  ['email', 'อีเมล'],
  ['address', 'ที่อยู่'],
  ['businessHoursText', 'เวลาทำการ'],
];

const REPLY_RULES = [
  'คำแนะนำในการตอบ:',
  '1. ตอบกระชับ ชัดเจน ไม่เกิน 2-4 ประโยค ไม่ใช้คำตอบแบบหุ่นยนต์แข็งทื่อ',
  '2. ห้ามแต่งข้อมูล หากไม่แน่ใจให้แจ้งว่าจะส่งเรื่องให้เจ้าหน้าที่ดูแล',
  '3. ไม่ให้สัญญาหรือตกลงเรื่องเงินหรือการเคลมที่อยู่นอกเหนืออำนาจ',
  '4. ส่งเฉพาะข้อความที่จะตอบลูกค้าเท่านั้น (ไม่ต้องใส่คำนำ เช่น "คำตอบ:")',
].join('\n');

const buildCompanySection = (companyProfile) => {
  if (!companyProfile) return null;
  const lines = COMPANY_FIELDS.filter(([key]) => companyProfile[key]).map(
    ([key, label]) => `- ${label}: ${companyProfile[key]}`
  );
  return lines.length > 0 ? `ข้อมูลบริษัท:\n${lines.join('\n')}` : null;
};

const buildHoursSection = (isOffHours, companyProfile) => {
  if (!isOffHours) return null;
  const hours = companyProfile?.businessHoursText || 'ตามเวลาทำการปกติ';
  return `[สำคัญ] ขณะนี้เป็น "นอกเวลาทำการ" (เวลาทำการ: ${hours}) ตอบคำถามทั่วไปจากคลังความรู้ได้ทันที พร้อมแจ้งอย่างสุภาพว่าเจ้าหน้าที่จะติดต่อกลับในเวลาทำการ`;
};

const buildCustomerSection = (customerContext) => {
  if (!customerContext?.name && !customerContext?.tier && !customerContext?.siteId) return null;
  return `บริบทลูกค้า: ชื่อ=${customerContext.name || 'ไม่ระบุ'}, ระดับ=${customerContext.tier || '-'}, สาขา=${
    customerContext.siteId || '-'
  }`;
};

const buildRagSection = (ragHits) => {
  if (ragHits.length === 0) return null;
  const block = ragHits.map((hit, idx) => `[เอกสาร ${idx + 1}: ${hit.title}] ${hit.content}`).join('\n\n');
  return `ข้อมูลอ้างอิงที่ค้นพบจากคลังเอกสาร RAG (ให้ยึดข้อมูลนี้เป็นหลักในการตอบ ห้ามแต่งข้อมูล):\n${block}`;
};

const buildKmSection = (knowledgeItems) => {
  const active = knowledgeItems.filter((k) => k && k.isActive !== false).slice(0, 12);
  if (active.length === 0) return null;
  return `ฐานความรู้ของธุรกิจ (Knowledge Base):\n${active.map((k) => `- ${k.title}: ${k.content}`).join('\n')}`;
};

const buildToolsSection = (tools) => {
  if (tools.length === 0) return null;
  return `เครื่องมือที่รองรับ:\n${tools.map((t) => `- ${t.name}: ${t.description}`).join('\n')}`;
};

export const buildSystemPrompt = ({
  pack,
  customerContext,
  companyProfile,
  isOffHours = false,
  knowledgeItems = [],
  ragHits = [],
  tools = [],
}) =>
  [
    pack.systemPrompt,
    buildCompanySection(companyProfile),
    buildHoursSection(isOffHours, companyProfile),
    buildCustomerSection(customerContext),
    buildRagSection(ragHits),
    buildKmSection(knowledgeItems),
    buildToolsSection([...(pack.defaultTools || []), ...tools]),
    REPLY_RULES,
  ]
    .filter(Boolean)
    .join('\n\n');
