import type {
  CallAiAnalysis,
  CallQaCriterionResult,
  CallSentiment,
  CallTranscriptTurn,
  HospitalSiteId,
} from '../types';
import {
  DEFAULT_HOSPITAL_QA_RUBRIC,
  callAiAnalysisSchema,
  finalizeCallAiAnalysis,
  getHospitalSiteLabel,
} from '../domain/telephony/callQaEngine';

export interface AnalyzeVoiceCallInput {
  transcript: CallTranscriptTurn[];
  siteId?: HospitalSiteId;
  department?: string;
  callerName?: string;
}

const buildClientFallbackAnalysis = (input: AnalyzeVoiceCallInput): CallAiAnalysis => {
  const callerText = input.transcript
    .filter((t) => t.speaker === 'caller')
    .map((t) => t.text)
    .join(' ');
  const agentText = input.transcript
    .filter((t) => t.speaker === 'agent')
    .map((t) => t.text)
    .join(' ');
  const allText = `${callerText} ${agentText}`;

  const isAngry = /ร้องเรียน|โกรธ|แย่มาก|ช้ามาก|รอนานมาก|ไม่พอใจ|ผู้จัดการ|หัวหน้า/.test(callerText);
  const isNegative = /กังวล|เครียด|แพง|รอคิว|เลื่อนนัด/.test(callerText);
  const isPositive = /ขอบคุณ|ดีมาก|สะดวก|เรียบร้อย/.test(callerText);
  const sentiment: CallSentiment = isAngry
    ? 'angry'
    : isNegative
    ? 'negative'
    : isPositive
    ? 'positive'
    : 'neutral';

  const hasGreeting = /สวัสดี|ยินดีให้บริการ|โรงพยาบาล/.test(agentText);
  const hasIdentity = /hn|วันเกิด|ชื่อ-สกุล|ชื่อนามสกุล|เลขประจำตัว|ขอทราบชื่อ/.test(
    agentText.toLowerCase()
  );
  const hasInfo = /แพทย์|นพ\.|พญ\.|คลินิก|แผนก|บาท|ประกัน|สิทธิ|เวลา/.test(agentText);
  const hasEmpathy =
    /ขออภัย|ยินดี|ดูแล|ช่วย|เข้าใจ|ครับ|ค่ะ/.test(agentText) &&
    !/รอไปก่อน|ไม่ทราบ|ช่วยไม่ได้/.test(agentText);
  const hasClosing = /ทวนนัด|ยืนยันนัด|ติดตาม|ติดต่อกลับ|sms|เรียบร้อย/.test(agentText);

  const checks: Record<string, { passed: boolean; evidence: string }> = {
    greeting: {
      passed: hasGreeting,
      evidence: hasGreeting
        ? 'เจ้าหน้าที่ทักทายและระบุชื่อหน่วยงานชัดเจน'
        : 'ไม่พบคำทักทายตามมาตรฐานต้นสาย',
    },
    identity_verification: {
      passed: hasIdentity,
      evidence: hasIdentity
        ? 'มีการสอบถามเพื่อยืนยันตัวตนผู้ป่วย (HN/ชื่อ/วันเกิด)'
        : 'ไม่พบการยืนยันตัวตนผู้ป่วย (HN/วันเกิด) ก่อนแจ้งข้อมูล',
    },
    information_accuracy: {
      passed: hasInfo,
      evidence: hasInfo
        ? 'ให้ข้อมูลแพทย์ แผนก หรือสิทธิการรักษาได้ตรงประเด็น'
        : 'ข้อมูลที่แจ้งยังไม่ครบถ้วนหรือชัดเจน',
    },
    empathy_and_tone: {
      passed: hasEmpathy,
      evidence: hasEmpathy
        ? 'ใช้น้ำเสียงสุภาพและแสดงความเข้าใจผู้ป่วย'
        : 'ขาดการแสดงความใส่ใจหรือคำขออภัยในสถานการณ์ตึงเครียด',
    },
    closing_and_followup: {
      passed: hasClosing,
      evidence: hasClosing
        ? 'มีการทวนรายละเอียดและแจ้งขั้นตอนติดตามชัดเจน'
        : 'ไม่มีการทวนนัดหมายหรือแจ้งขั้นตอนถัดไปก่อนวางสาย',
    },
  };

  const qaCriteria: CallQaCriterionResult[] = DEFAULT_HOSPITAL_QA_RUBRIC.map((def) => ({
    ...def,
    passed: checks[def.key].passed,
    evidence: checks[def.key].evidence,
  }));

  const doctorMatch = allText.match(/(นพ\.|พญ\.)\s*[^\s,]+(?:\s+[^\s,]+)?/);
  const dateMatch = allText.match(
    /(พรุ่งนี้|วัน[ก-ฮ]+|วันที่\s*\d+[^\s,]*)\s*(เวลา\s*\d{1,2}[:.]\d{2}\s*น\.?)?/
  );
  const appointmentNeeded = /นัด|จองคิว|ตรวจ/.test(allText);
  const coverageMatch = allText.match(
    /(ประกันสังคม|ประกันสุขภาพ|ประกันชีวิต|AIA|Bupa|ชำระเอง|สิทธิ์องค์กร)/i
  );

  const followUpItems: string[] = [];
  if (appointmentNeeded) followUpItems.push('ส่ง SMS ยืนยันนัดหมายและเอกสารที่ต้องเตรียมก่อนวันตรวจ');
  if (isAngry) followUpItems.push('แจ้ง HOD / Supervisor โทรติดตามดูแลผู้ป่วยภายใน 1 ชั่วโมง');
  if (!hasIdentity) followUpItems.push('ตรวจสอบยืนยันเลข HN ผู้ป่วยในระบบ HIS ก่อนบันทึกนัด');
  if (followUpItems.length === 0) followUpItems.push('บันทึก Call Notes เข้าประวัติ Customer 360 แล้ว');

  const caller = input.callerName || 'ผู้ป่วย';
  const summary = appointmentNeeded
    ? `${caller} ติดต่อ${input.department || 'แผนกบริการผู้ป่วย'} เพื่อ${
        isAngry ? 'ร้องเรียนและ' : ''
      }นัดหมายแพทย์${doctorMatch ? ` (${doctorMatch[0]})` : ''}${
        dateMatch ? ` ช่วง ${dateMatch[0]}` : ''
      }`
    : `${caller} ติดต่อ${input.department || 'แผนกบริการผู้ป่วย'} เพื่อ${
        isAngry ? 'แจ้งข้อร้องเรียนเกี่ยวกับการให้บริการ' : 'สอบถามข้อมูลการรักษาและสิทธิการเบิกจ่าย'
      }`;

  return finalizeCallAiAnalysis({
    summary,
    sentiment,
    checklist: {
      appointmentNeeded,
      appointmentDateTime: dateMatch ? dateMatch[0].trim() : undefined,
      doctorName: doctorMatch ? doctorMatch[0].trim() : undefined,
      department: input.department,
      insuranceOrCoverage: coverageMatch ? coverageMatch[0] : undefined,
      followUpItems,
    },
    qaCriteria,
    analyzedAt: new Date().toISOString(),
    source: 'local',
  });
};

export const requestVoiceCallAnalysis = async (
  input: AnalyzeVoiceCallInput
): Promise<CallAiAnalysis> => {
  try {
    const res = await fetch('/api/voice-ai/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        transcript: input.transcript,
        department: input.department,
        callerName: input.callerName,
        siteLabel: getHospitalSiteLabel(input.siteId),
      }),
    });

    if (res.ok) {
      const json: unknown = await res.json();
      const parsed = callAiAnalysisSchema.safeParse(json);
      if (parsed.success) {
        return parsed.data;
      }
    }
  } catch {
    // Graceful fallback in offline / pure Vite dev mode
  }

  return buildClientFallbackAnalysis(input);
};
