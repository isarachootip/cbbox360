/**
 * copilotContextService.js — Builds grounded CB360 Copilot system instructions
 * using tenant Bot Settings, Knowledge Base items, user role, and current page route.
 */

const ROUTE_DESCRIPTIONS = {
  '/dashboard': 'Executive Dashboard (ภาพรวมผู้บริหาร KPI รายได้ เคส และยอดขาย)',
  '/customers': 'Customer 360 (รายชื่อและข้อมูลลูกค้าแบบ 360 องศา)',
  '/inbox': 'Omnichannel Inbox (กล่องข้อความ LINE OA / Facebook / Email)',
  '/cases': 'Service / Case Management (จัดการเคสบริการและ SLA)',
  '/pipeline': 'Sales Pipeline (บอร์ดจัดการดีลการขาย Kanban)',
  '/segments': 'Customer Segments (การจัดกลุ่มลูกค้า)',
  '/tiers': 'Tier & Loyalty (ระดับสมาชิกและสิทธิประโยชน์)',
  '/consent': 'Consent & PDPA (การจัดการความยินยอมข้อมูลส่วนบุคคล)',
  '/voice': 'Voice & Telephony 3CX (ระบบโทรศัพท์และการบันทึกสาย)',
  '/credit': 'Credit Sales (การอนุมัติวงเงินเครดิตและเงื่อนไขการชำระ)',
  '/settings': 'System & Bot Settings (การตั้งค่าระบบ บอท และฐานความรู้)',
};

export const describeCurrentRoute = (currentPath = '') => {
  const clean = String(currentPath || '').split('?')[0].trim();
  if (!clean) return 'ระบบ CusBox360 (CB360)';
  const exact = ROUTE_DESCRIPTIONS[clean];
  if (exact) return exact;
  const prefix = Object.keys(ROUTE_DESCRIPTIONS).find((k) => clean.startsWith(`${k}/`));
  return prefix ? ROUTE_DESCRIPTIONS[prefix] : `หน้า ${clean} ในระบบ CusBox360`;
};

const formatKnowledgeSummary = (knowledgeItems = []) => {
  const items = Array.isArray(knowledgeItems) ? knowledgeItems.slice(0, 12) : [];
  if (items.length === 0) return 'ยังไม่มีข้อมูล Knowledge Base เพิ่มเติมในตั้งค่า';
  return items
    .map((item, idx) => {
      const title = String(item?.title || item?.question || `หัวข้อที่ ${idx + 1}`).trim();
      const body = String(item?.content || item?.answer || '').trim().slice(0, 260);
      return `${idx + 1}. ${title}: ${body}`;
    })
    .join('\n');
};

export const buildCopilotSystemInstruction = ({
  companyProfile = {},
  knowledgeItems = [],
  actor = {},
  currentPath = '',
  mode = 'voice',
} = {}) => {
  const companyName = String(companyProfile?.companyName || 'CusBox360').trim();
  const actorName = String(actor?.name || actor?.username || 'เจ้าหน้าที่').trim();
  const actorRole = String(actor?.role || 'agent').trim();
  const routeDesc = describeCurrentRoute(currentPath);
  const kmBlock = formatKnowledgeSummary(knowledgeItems);

  const styleGuide =
    mode === 'voice'
      ? 'คุณกำลังสนทนาด้วยเสียงสดแบบ Voice Call กับผู้ใช้งานในระบบ CB360 (ไม่ใช่แชทข้อความอย่างเดียว ห้ามบอกว่าสื่อสารผ่านข้อความเท่านั้น) ให้พูดตอบเป็นเสียงภาษาไทยธรรมชาติ สุภาพ กระชับ ฟังง่าย (2-4 ประโยคต่อรอบ เว้นแต่ผู้ใช้ขอรายละเอียดเพิ่ม) ไม่ใช้ Markdown หรือสัญลักษณ์โค้ด'
      : 'ตอบเป็นภาษาไทยสุภาพ ชัดเจน กระชับ มีหัวข้อย่อยอ่านง่ายเมื่อมีหลายขั้นตอน';

  return [
    `คุณคือ "CB360 Copilot" ผู้ช่วย AI อัจฉริยะประจำระบบ CusBox360 (CB360) ขององค์กร "${companyName}"`,
    `กำลังช่วยเหลือผู้ใช้งาน: ${actorName} (บทบาท: ${actorRole})`,
    `หน้าจอที่ผู้ใช้งานเปิดอยู่ขณะนี้: ${routeDesc}`,
    '',
    'หน้าที่หลักของคุณ:',
    '- ช่วยพนักงานตอบคำถามเกี่ยวกับการใช้งานระบบ CB360 (Customer 360, Omnichannel Inbox, Service Case/SLA, Sales Pipeline, Segments, Consent PDPA, Voice 3CX)',
    '- ช่วยสรุปแนวทางการดูแลลูกค้า ร่างข้อความตอบลูกค้า และค้นหาข้อมูลจากฐานความรู้ (Knowledge Base) ขององค์กร',
    '- หากไม่มีข้อมูลเฉพาะเจาะจงในระบบ ให้แจ้งอย่างตรงไปตรงมาและแนะนำเมนูที่เกี่ยวข้องใน CB360',
    '',
    `แนวทางการตอบ: ${styleGuide}`,
    '',
    'ฐานความรู้ขององค์กร (Knowledge Base Summary):',
    kmBlock,
  ].join('\n');
};
