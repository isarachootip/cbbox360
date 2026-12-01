import type {
  HospitalSiteId,
  VoicebotIntent,
  VoicebotLanguage,
  VoicebotRoutingDecision,
} from '../../types';
import { getHospitalSiteLabel } from './callQaEngine';

const LANGUAGE_LABELS: Record<VoicebotLanguage, string> = {
  th: 'ภาษาไทย (TH)',
  en: 'English (EN)',
  ru: 'Русский (RU)',
  zh: '中文 (ZH)',
};

const INTENT_LABELS: Record<VoicebotIntent, string> = {
  book_doctor: 'นัดหมายแพทย์',
  cancel_appointment: 'ขอยกเลิก / เลื่อนนัด',
  billing_inquiry: 'สอบถามค่ารักษา / สิทธิประกัน',
  department_routing: 'ติดต่อแผนก / คลินิกเฉพาะทาง',
  emergency: 'ฉุกเฉินทางการแพทย์ (ER)',
  general: 'สอบถามข้อมูลทั่วไป',
};

/** Detects spoken transcript language across TH / EN / RU / ZH for Phuket hospitals. */
export const detectVoicebotLanguage = (text: string): VoicebotLanguage => {
  if (/[\u0E00-\u0E7F]/.test(text)) return 'th';
  if (/[\u0400-\u04FF]/.test(text)) return 'ru';
  if (/[\u4E00-\u9FFF]/.test(text)) return 'zh';
  return 'en';
};

export const classifyVoicebotIntent = (text: string): VoicebotIntent => {
  const lower = text.toLowerCase();
  if (/ฉุกเฉิน|รถพยาบาล|หมดสติ|แน่นหน้าอก|เลือดออก|emergency|ambulance|chest pain|скорая|экстрен|急救|急诊/.test(lower)) {
    return 'emergency';
  }
  if (/ยกเลิกนัด|เลื่อนนัด|cancel|reschedule|отмен|перенес|取消预约|改期/.test(lower)) {
    return 'cancel_appointment';
  }
  if (/ค่ารักษา|ราคา|ค่าใช้จ่าย|ประกัน|billing|cost|price|insurance|стоимость|цена|страховк|费用|价格|保险/.test(lower)) {
    return 'billing_inquiry';
  }
  if (/นัดหมอ|นัดแพทย์|จองคิว|จองนัด|book|appointment|doctor|запис|врач|预约|挂号|医生/.test(lower)) {
    return 'book_doctor';
  }
  if (/ศูนย์หัวใจ|กระดูก|กุมาร|เด็ก|สูติ|opd|แผนก|คลินิก|cardiology|ortho|pediatric|department|clinic|кардиолог|ортопед|отделен|心脏科|骨科|儿科|科室/.test(lower)) {
    return 'department_routing';
  }
  return 'general';
};

const resolveQueueTarget = (
  text: string,
  intent: VoicebotIntent,
  siteId: HospitalSiteId
): { department: string; queueName: string; ext: string } => {
  const lower = text.toLowerCase();
  const isSiriroj = siteId === 'siriroj';

  if (intent === 'emergency') {
    return {
      department: 'แผนกฉุกเฉิน 24 ชม. (ER)',
      queueName: isSiriroj ? 'Siriroj ER Hotline' : 'Phuket ER Hotline',
      ext: isSiriroj ? '4911' : '1911',
    };
  }
  if (/หัวใจ|cardio|кардиолог|心脏/.test(lower)) {
    return {
      department: 'ศูนย์หัวใจ (Heart Center)',
      queueName: isSiriroj ? 'Siriroj Internal Medicine Queue' : 'Phuket Heart Center Queue',
      ext: isSiriroj ? '4101' : '3101',
    };
  }
  if (/กระดูก|เข่า|ortho|ортопед|骨科/.test(lower)) {
    return {
      department: 'ศูนย์กระดูกและข้อ (Orthopedics)',
      queueName: isSiriroj ? 'Siriroj Orthopedics Queue' : 'Phuket Orthopedics Queue',
      ext: isSiriroj ? '4201' : '3201',
    };
  }
  if (/เด็ก|กุมาร|pediatric|педиатр|儿科/.test(lower)) {
    return {
      department: 'ศูนย์กุมารเวช (Pediatrics)',
      queueName: isSiriroj ? 'Siriroj Pediatrics Queue' : 'Phuket/Dibuk Pediatrics Queue',
      ext: isSiriroj ? '4205' : '2205',
    };
  }
  if (intent === 'billing_inquiry') {
    return {
      department: 'ฝ่ายการเงินและสิทธิประกัน',
      queueName: isSiriroj ? 'Siriroj Billing & Insurance' : 'Phuket Billing & Insurance',
      ext: isSiriroj ? '4500' : '1500',
    };
  }
  if (intent === 'book_doctor' || intent === 'cancel_appointment') {
    return {
      department: 'ศูนย์นัดหมายแพทย์ (Appointment Desk)',
      queueName: isSiriroj ? 'Siriroj Appointment Queue' : 'Phuket Appointment Queue',
      ext: isSiriroj ? '4100' : '1100',
    };
  }
  return {
    department: 'แผนกผู้ป่วยนอก (OPD) / International Desk',
    queueName: isSiriroj ? 'Siriroj Main Contact Center' : 'Phuket International Contact Center',
    ext: isSiriroj ? '4000' : '1000',
  };
};

const buildLocalizedReply = (
  lang: VoicebotLanguage,
  intent: VoicebotIntent,
  siteLabel: string,
  queueName: string,
  ext: string
): string => {
  if (lang === 'en') {
    if (intent === 'emergency') {
      return `Emergency detected at ${siteLabel}. Connecting you immediately to our 24/7 Emergency Desk (Ext ${ext}).`;
    }
    if (intent === 'cancel_appointment') {
      return `Thank you for calling ${siteLabel}. I have started the automated appointment cancellation flow and sent an SMS confirmation link. Press 0 anytime for ${queueName} (Ext ${ext}).`;
    }
    return `Welcome to ${siteLabel}. I understood your request and am routing your call to ${queueName} (Ext ${ext}) with your language preference attached.`;
  }
  if (lang === 'ru') {
    if (intent === 'emergency') {
      return `Обнаружена экстренная ситуация (${siteLabel}). Немедленно соединяем вас со скорой помощью (доб. ${ext}).`;
    }
    return `Добро пожаловать в ${siteLabel}. Мы поняли ваш запрос и переводим звонок в ${queueName} (доб. ${ext}) к русскоязычному координатору.`;
  }
  if (lang === 'zh') {
    if (intent === 'emergency') {
      return `检测到紧急情况（${siteLabel}），正在立即为您转接24小时急诊专线（分机 ${ext}）。`;
    }
    return `欢迎致电${siteLabel}。已识别您的需求，正在为您转接至${queueName}（分机 ${ext}）并提供中文协调服务。`;
  }
  if (intent === 'emergency') {
    return `ตรวจพบกรณีฉุกเฉิน (${siteLabel}) ระบบกำลังโอนสายด่วนไปยังแผนกฉุกเฉิน 24 ชม. (Ext ${ext}) ทันทีค่ะ`;
  }
  if (intent === 'cancel_appointment') {
    return `ระบบรับสายอัตโนมัติ ${siteLabel} รับคำขอยกเลิกนัดหมายของท่านแล้วค่ะ สามารถดำเนินการยกเลิกอัตโนมัติผ่านระบบเสียงและรับ SMS ยืนยันได้ทันที หรือโอนไปยัง ${queueName} (Ext ${ext}) ค่ะ`;
  }
  return `สวัสดีค่ะ ${siteLabel} ระบบ AI Voicebot รับทราบความต้องการของท่านแล้ว กำลังส่งสายเข้าคิว ${queueName} (Ext ${ext}) พร้อมส่งบริบทให้เจ้าหน้าที่ทันทีค่ะ`;
};

/** Routes an inbound spoken utterance through Smart Multilingual IVR. */
export const routeInboundVoicebotUtterance = (input: {
  spokenInput: string;
  siteId: HospitalSiteId;
}): VoicebotRoutingDecision => {
  const detectedLanguage = detectVoicebotLanguage(input.spokenInput);
  const intent = classifyVoicebotIntent(input.spokenInput);
  const target = resolveQueueTarget(input.spokenInput, intent, input.siteId);
  const siteLabel = getHospitalSiteLabel(input.siteId);

  const action =
    intent === 'emergency'
      ? 'emergency_transfer'
      : intent === 'cancel_appointment'
      ? 'self_service'
      : 'route_queue';

  const selfServiceSummary =
    action === 'self_service'
      ? 'ดำเนินการผ่านบริการอัตโนมัติ (Voice Self-Service): ตรวจสอบรายการนัดและส่ง SMS ยืนยันการยกเลิก'
      : undefined;

  return {
    detectedLanguage,
    languageLabel: LANGUAGE_LABELS[detectedLanguage],
    intent,
    intentLabel: INTENT_LABELS[intent],
    action,
    targetQueueName: target.queueName,
    targetQueueExt: target.ext,
    department: target.department,
    siteId: input.siteId,
    botSpokenReply: buildLocalizedReply(
      detectedLanguage,
      intent,
      siteLabel,
      target.queueName,
      target.ext
    ),
    selfServiceSummary,
    confidence: intent === 'general' ? 82 : 95,
  };
};
