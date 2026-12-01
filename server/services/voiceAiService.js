import { callGeminiStructured } from './aiAssistantService.js';

const RUBRIC = [
  { key: 'greeting', label: 'การทักทายและแนะนำตัวตามมาตรฐาน', weight: 15, critical: false },
  { key: 'identity_verification', label: 'การยืนยันตัวตนผู้ป่วย (HN / ชื่อ-สกุล / วันเกิด)', weight: 25, critical: true },
  { key: 'information_accuracy', label: 'ความถูกต้องของข้อมูลแพทย์/แผนก/ค่ารักษา', weight: 30, critical: true },
  { key: 'empathy_and_tone', label: 'น้ำเสียงสุภาพและแสดงความใส่ใจผู้ป่วย', weight: 20, critical: false },
  { key: 'closing_and_followup', label: 'การทวนนัดหมายและแจ้งขั้นตอนติดตาม', weight: 10, critical: false },
];

const scoreAndAssessRisk = (criteria, sentiment) => {
  const totalWeight = criteria.reduce((s, c) => s + c.weight, 0) || 100;
  const earned = criteria.reduce((s, c) => s + (c.passed ? c.weight : 0), 0);
  const qaScore = Math.round((earned / totalWeight) * 100);

  const riskReasons = [];
  if (sentiment === 'angry') riskReasons.push('ผู้โทรแสดงอารมณ์โกรธหรือไม่พอใจรุนแรง');
  else if (sentiment === 'negative') riskReasons.push('ผู้โทรมีความกังวลหรือความไม่พอใจระหว่างสนทนา');

  const failedCriticals = criteria.filter((c) => c.critical && !c.passed);
  for (const crit of failedCriticals) {
    riskReasons.push(`ไม่ผ่านเกณฑ์สำคัญ: ${crit.label}`);
  }
  if (qaScore < 65) {
    riskReasons.push(`คะแนนคุณภาพสายต่ำกว่าเกณฑ์มาตรฐาน (${qaScore}/100)`);
  }

  let riskLevel = 'low';
  if (sentiment === 'angry' || failedCriticals.length > 0 || qaScore < 65) riskLevel = 'high';
  else if (sentiment === 'negative' || qaScore < 85) riskLevel = 'medium';

  return { qaScore, riskLevel, riskReasons };
};

export const buildLocalVoiceAnalysis = ({ transcript = [], department = '', callerName = 'ผู้ป่วย' }) => {
  const callerText = transcript.filter((t) => t.speaker === 'caller').map((t) => t.text).join(' ');
  const agentText = transcript.filter((t) => t.speaker === 'agent').map((t) => t.text).join(' ');
  const allText = `${callerText} ${agentText}`;

  const isAngry = /ร้องเรียน|โกรธ|แย่มาก|ช้ามาก|รอนานมาก|ไม่พอใจ|ผู้จัดการ|หัวหน้า/.test(callerText);
  const isNegative = /กังวล|เครียด|แพง|รอคิว|เลื่อนนัด/.test(callerText);
  const isPositive = /ขอบคุณ|ดีมาก|สะดวก|เรียบร้อย/.test(callerText);
  const sentiment = isAngry ? 'angry' : isNegative ? 'negative' : isPositive ? 'positive' : 'neutral';

  const hasGreeting = /สวัสดี|ยินดีให้บริการ|โรงพยาบาล/.test(agentText);
  const hasIdentity = /hn|วันเกิด|ชื่อ-สกุล|ชื่อนามสกุล|เลขประจำตัว|บัตรประชาชน|ขอทราบชื่อ/.test(agentText.toLowerCase());
  const hasInfo = /แพทย์|นพ\.|พญ\.|คลินิก|แผนก|บาท|ประกัน|สิทธิ|เวลา/.test(agentText);
  const hasEmpathy = /ขออภัย|ยินดี|ดูแล|ช่วย|เข้าใจ|ครับ|ค่ะ/.test(agentText) && !/รอไปก่อน|ไม่ทราบ|ช่วยไม่ได้/.test(agentText);
  const hasClosing = /ทวนนัด|ยืนยันนัด|ติดตาม|ติดต่อกลับ|sms|ส่งข้อมูล|เรียบร้อย/.test(agentText);

  const qaCriteria = [
    { ...RUBRIC[0], passed: hasGreeting, evidence: hasGreeting ? 'เจ้าหน้าที่ทักทายและระบุชื่อหน่วยงานชัดเจน' : 'ไม่พบคำทักทายตามมาตรฐานต้นสาย' },
    { ...RUBRIC[1], passed: hasIdentity, evidence: hasIdentity ? 'มีการสอบถามเพื่อยืนยันตัวตนผู้ป่วย (HN/ชื่อ/วันเกิด)' : 'ไม่พบการยืนยันตัวตนผู้ป่วย (HN/วันเกิด) ก่อนแจ้งข้อมูล' },
    { ...RUBRIC[2], passed: hasInfo, evidence: hasInfo ? 'ให้ข้อมูลแพทย์ แผนก หรือสิทธิการรักษาได้ตรงประเด็น' : 'ข้อมูลที่แจ้งยังไม่ครบถ้วนหรือชัดเจน' },
    { ...RUBRIC[3], passed: hasEmpathy, evidence: hasEmpathy ? 'ใช้น้ำเสียงสุภาพและแสดงความเข้าใจผู้ป่วย' : 'ขาดการแสดงความใส่ใจหรือคำขออภัยในสถานการณ์ตึงเครียด' },
    { ...RUBRIC[4], passed: hasClosing, evidence: hasClosing ? 'มีการทวนรายละเอียดและแจ้งขั้นตอนติดตามชัดเจน' : 'ไม่มีการทวนนัดหมายหรือแจ้งขั้นตอนถัดไปก่อนวางสาย' },
  ];

  const doctorMatch = allText.match(/(นพ\.|พญ\.)\s*[^\s,]+(?:\s+[^\s,]+)?/);
  const dateMatch = allText.match(/(พรุ่งนี้|วัน[ก-ฮ]+|วันที่\s*\d+[^\s,]*)\s*(เวลา\s*\d{1,2}[:.]\d{2}\s*น\.?)?/);
  const appointmentNeeded = /นัด|จองคิว|ตรวจ/.test(allText);
  const coverageMatch = allText.match(/(ประกันสังคม|ประกันสุขภาพ|ประกันชีวิต|AIA|Bupa|ชำระเอง|สิทธิ์องค์กร)/i);

  const followUpItems = [];
  if (appointmentNeeded) followUpItems.push('ส่ง SMS ยืนยันนัดหมายและเตรียมเอกสารก่อนวันตรวจ');
  if (isAngry) followUpItems.push('แจ้ง HOD/Supervisor โทรติดตามดูแลผู้ป่วยภายใน 1 ชั่วโมง');
  if (!hasIdentity) followUpItems.push('ตรวจสอบยืนยันเลข HN ผู้ป่วยในระบบ HIS ก่อนบันทึกนัด');
  if (followUpItems.length === 0) followUpItems.push('บันทึกประวัติการติดต่อเข้า Customer 360 เรียบร้อย');

  const summary = appointmentNeeded
    ? `${callerName} ติดต่อ${department || 'แผนกบริการผู้ป่วย'} เพื่อ${isAngry ? 'ร้องเรียนและ' : ''}สอบถาม/นัดหมายแพทย์${doctorMatch ? ` (${doctorMatch[0]})` : ''}${dateMatch ? ` ช่วง ${dateMatch[0]}` : ''}`
    : `${callerName} ติดต่อ${department || 'แผนกบริการผู้ป่วย'} เพื่อ${isAngry ? 'แจ้งข้อร้องเรียนเกี่ยวกับการให้บริการ' : 'สอบถามข้อมูลการรักษาและสิทธิการเบิกจ่าย'}`;

  const { qaScore, riskLevel, riskReasons } = scoreAndAssessRisk(qaCriteria, sentiment);

  return {
    summary,
    sentiment,
    checklist: {
      appointmentNeeded,
      appointmentDateTime: dateMatch ? dateMatch[0].trim() : undefined,
      doctorName: doctorMatch ? doctorMatch[0].trim() : undefined,
      department: department || undefined,
      insuranceOrCoverage: coverageMatch ? coverageMatch[0] : undefined,
      followUpItems,
    },
    qaScore,
    qaCriteria,
    riskLevel,
    riskReasons,
    analyzedAt: new Date().toISOString(),
    source: 'local',
  };
};

const validateGeminiVoiceJson = (rawText) => {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed.summary !== 'string' || !Array.isArray(parsed.qaCriteria)) {
      return { valid: false, error: 'Missing summary or qaCriteria array' };
    }
    return { valid: true, data: parsed };
  } catch (err) {
    return { valid: false, error: err.message };
  }
};

export const analyzeVoiceTranscript = async ({ transcript, department, callerName, siteLabel }) => {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return buildLocalVoiceAnalysis({ transcript, department, callerName });
  }

  const formatted = transcript
    .map((t) => `${t.speaker === 'caller' ? 'ผู้โทร' : 'เจ้าหน้าที่'}: ${t.text}`)
    .join('\n');

  const systemInstruction = [
    'คุณคือผู้เชี่ยวชาญ AI Call QA และ Call Summarizer ของ Contact Center โรงพยาบาล',
    'วิเคราะห์บทสนทนาและตอบกลับเป็น JSON เท่านั้น ตามโครงสร้าง:',
    '{ "summary": string, "sentiment": "positive"|"neutral"|"negative"|"angry",',
    '  "checklist": { "appointmentNeeded": boolean, "appointmentDateTime": string, "doctorName": string, "department": string, "insuranceOrCoverage": string, "followUpItems": string[] },',
    '  "qaCriteria": [{ "key": "greeting"|"identity_verification"|"information_accuracy"|"empathy_and_tone"|"closing_and_followup", "passed": boolean, "evidence": string }] }',
  ].join('\n');

  const userMessage = `สาขา: ${siteLabel || 'Bangkok Hospital'}\nแผนก: ${department || '-'}\nผู้โทร: ${callerName || 'ผู้ป่วย'}\n\nบทสนทนา:\n${formatted}`;

  const result = await callGeminiStructured({
    systemInstruction,
    userMessage,
    apiKey,
    validatorFn: validateGeminiVoiceJson,
  });

  if (!result.ok) {
    return buildLocalVoiceAnalysis({ transcript, department, callerName });
  }

  const raw = result.data;
  const qaCriteria = RUBRIC.map((def) => {
    const found = raw.qaCriteria.find((c) => c.key === def.key);
    return {
      ...def,
      passed: Boolean(found?.passed),
      evidence: typeof found?.evidence === 'string' && found.evidence ? found.evidence : 'ประเมินจากบทสนทนาโดย AI',
    };
  });

  const sentiment = ['positive', 'neutral', 'negative', 'angry'].includes(raw.sentiment)
    ? raw.sentiment
    : 'neutral';
  const { qaScore, riskLevel, riskReasons } = scoreAndAssessRisk(qaCriteria, sentiment);

  return {
    summary: raw.summary,
    sentiment,
    checklist: {
      appointmentNeeded: Boolean(raw.checklist?.appointmentNeeded),
      appointmentDateTime: raw.checklist?.appointmentDateTime || undefined,
      doctorName: raw.checklist?.doctorName || undefined,
      department: raw.checklist?.department || department || undefined,
      insuranceOrCoverage: raw.checklist?.insuranceOrCoverage || undefined,
      followUpItems: Array.isArray(raw.checklist?.followUpItems) ? raw.checklist.followUpItems : [],
    },
    qaScore,
    qaCriteria,
    riskLevel,
    riskReasons,
    analyzedAt: new Date().toISOString(),
    source: 'gemini',
  };
};
