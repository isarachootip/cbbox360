import type {
  HospitalSiteId,
  LiveAssistResult,
  LiveEmotionType,
  LiveSentimentSignal,
  VoiceAssistReplyOption,
} from '../../types';
import { HOSPITAL_DOCTORS, INSURANCE_COVERAGE_GUIDES } from '../../data/hospitalDirectory';

const ANGRY_PATTERNS = [
  'ร้องเรียน',
  'โกรธ',
  'แย่มาก',
  'ช้ามาก',
  'รอนานมาก',
  'ไม่พอใจ',
  'หัวหน้า',
  'ผู้จัดการ',
  'ฟ้อง',
  'ห่วย',
  'เสียเวลา',
];

const STRESSED_PATTERNS = [
  'เจ็บมาก',
  'ปวดมาก',
  'แน่นหน้าอก',
  'ฉุกเฉิน',
  'ด่วนมาก',
  'เครียด',
  'ทนไม่ไหว',
  'เลือดออก',
];

const ANXIOUS_PATTERNS = [
  'กังวล',
  'กลัว',
  'ไม่แน่ใจ',
  'แพงไหม',
  'เกินวงเงิน',
  'รอนานไหม',
  'กังวลใจ',
];

const POSITIVE_PATTERNS = ['ขอบคุณ', 'ดีมาก', 'สะดวก', 'เรียบร้อย', 'ประทับใจ', 'น่ารักมาก'];

const findMatches = (text: string, patterns: readonly string[]): string[] => {
  const lower = text.toLowerCase();
  return patterns.filter((p) => lower.includes(p.toLowerCase()));
};

/** Detects real-time caller emotion & whether Supervisor/HOD must be alerted immediately. */
export const analyzeLiveUtteranceSentiment = (text: string): LiveSentimentSignal => {
  const clean = text.trim();
  const angryHits = findMatches(clean, ANGRY_PATTERNS);
  const stressedHits = findMatches(clean, STRESSED_PATTERNS);
  const anxiousHits = findMatches(clean, ANXIOUS_PATTERNS);
  const positiveHits = findMatches(clean, POSITIVE_PATTERNS);
  const detectedAt = new Date().toISOString();

  if (angryHits.length > 0) {
    return {
      emotion: 'angry',
      label: 'โกรธ / เสี่ยงร้องเรียน',
      confidence: Math.min(98, 78 + angryHits.length * 6),
      matchedTriggers: angryHits,
      shouldAlertSupervisor: true,
      alertReason: `ตรวจพบสัญญาณความโกรธ/ร้องเรียน (${angryHits.slice(0, 3).join(', ')})`,
      detectedAt,
    };
  }

  if (stressedHits.length > 0) {
    return {
      emotion: 'stressed',
      label: 'เครียด / เร่งด่วน',
      confidence: Math.min(95, 74 + stressedHits.length * 6),
      matchedTriggers: stressedHits,
      shouldAlertSupervisor: true,
      alertReason: `ตรวจพบภาวะเครียดหรืออาการเร่งด่วน (${stressedHits.slice(0, 3).join(', ')})`,
      detectedAt,
    };
  }

  if (anxiousHits.length > 0) {
    return {
      emotion: 'anxious',
      label: 'กังวลใจ',
      confidence: Math.min(90, 70 + anxiousHits.length * 5),
      matchedTriggers: anxiousHits,
      shouldAlertSupervisor: false,
      detectedAt,
    };
  }

  if (positiveHits.length > 0) {
    return {
      emotion: 'positive',
      label: 'พึงพอใจ',
      confidence: 86,
      matchedTriggers: positiveHits,
      shouldAlertSupervisor: false,
      detectedAt,
    };
  }

  return {
    emotion: 'neutral',
    label: 'ปกติ',
    confidence: 80,
    matchedTriggers: [],
    shouldAlertSupervisor: false,
    detectedAt,
  };
};

/** Matches hospital doctors, coverage rules, and suggested replies for live Agent Assist. */
export const buildLocalLiveAssist = (
  utteranceText: string,
  siteId?: HospitalSiteId
): LiveAssistResult => {
  const sentiment = analyzeLiveUtteranceSentiment(utteranceText);
  const lower = utteranceText.toLowerCase();

  const scopedDoctors = siteId
    ? HOSPITAL_DOCTORS.filter((d) => d.siteId === siteId)
    : HOSPITAL_DOCTORS;

  const matchedDoctors = scopedDoctors.filter(
    (doc) =>
      doc.keywords.some((kw) => lower.includes(kw.toLowerCase())) ||
      lower.includes(doc.department.toLowerCase()) ||
      lower.includes(doc.name.toLowerCase())
  );

  const matchedCoverage = INSURANCE_COVERAGE_GUIDES.filter((cov) =>
    cov.keywords.some((kw) => lower.includes(kw.toLowerCase()))
  );

  const suggestedReplies = buildSuggestedReplies(sentiment.emotion, matchedDoctors[0]?.name, matchedCoverage[0]?.name);

  return {
    sentiment,
    suggestedReplies,
    matchedDoctors: matchedDoctors.length > 0 ? matchedDoctors : scopedDoctors.slice(0, 2),
    matchedCoverage,
    source: 'local',
  };
};

const buildSuggestedReplies = (
  emotion: LiveEmotionType,
  doctorName?: string,
  coverageName?: string
): VoiceAssistReplyOption[] => {
  if (emotion === 'angry') {
    return [
      {
        label: 'ขออภัยและรับเรื่องด่วน',
        text: 'ต้องขออภัยในความไม่สะดวกที่เกิดขึ้นเป็นอย่างสูงค่ะ ดิฉันขออนุญาตประสานหัวหน้าแผนก (HOD) เข้าดูแลและตรวจสอบเรื่องนี้ให้ท่านทันทีนะคะ',
      },
      {
        label: 'ขอข้อมูลยืนยัน HN เพื่อติดตามทันที',
        text: 'เพื่อให้การประสานงานรวดเร็วที่สุด ขออนุญาตขอทราบชื่อ-สกุล และวันเดือนปีเกิด หรือเลข HN เพื่อเร่งติดตามผลให้ทันทีเลยค่ะ',
      },
    ];
  }

  if (emotion === 'stressed') {
    return [
      {
        label: 'ประเมินอาการเร่งด่วน / โอนสายพยาบาล',
        text: 'เข้าใจความกังวลของคุณลูกค้าเลยค่ะ หากมีอาการรุนแรงขออนุญาตโอนสายให้พยาบาลประสานงานประเมินอาการเร่งด่วนทันทีนะคะ',
      },
      {
        label: 'แนะนำแผนกฉุกเฉิน 24 ชม.',
        text: 'แผนกฉุกเฉินของเราเปิดให้บริการตลอด 24 ชั่วโมงค่ะ หากต้องการรถพยาบาลหรือคำแนะนำเบื้องต้น ดิฉันพร้อมประสานงานให้ทันทีค่ะ',
      },
    ];
  }

  const replies: VoiceAssistReplyOption[] = [];
  if (doctorName) {
    replies.push({
      label: `แนะนำตารางตรวจ ${doctorName}`,
      text: `ยินดีดูแลการนัดหมายกับ ${doctorName} ค่ะ ขออนุญาตขอทราบชื่อ-สกุล วันเดือนปีเกิด และวัน-เวลาที่สะดวกเพื่อจองคิวในระบบให้นะคะ`,
    });
  }
  if (coverageName) {
    replies.push({
      label: 'แนะนำขั้นตอนตรวจสิทธิการรักษา',
      text: `สำหรับ${coverageName} สามารถยื่นบัตรประชาชนและบัตรสิทธิเพื่อตรวจสอบวงเงินเบื้องต้นได้ค่ะ ดิฉันยินดีเช็กเงื่อนไขให้ก่อนวันนัดหมายนะคะ`,
    });
  }
  if (replies.length === 0) {
    replies.push(
      {
        label: 'ยืนยันตัวตนผู้ป่วย (HN)',
        text: 'ยินดีให้บริการค่ะ ขออนุญาตขอทราบชื่อ-สกุล และวันเดือนปีเกิด หรือเลข HN เพื่อตรวจสอบประวัติและดูแลท่านได้อย่างถูกต้องนะคะ',
      },
      {
        label: 'สอบถามแผนก/อาการเพื่อโอนสาย',
        text: 'ไม่ทราบว่าต้องการนัดหมายแพทย์เฉพาะทางแผนกใด หรือสอบถามข้อมูลค่ารักษาและสิทธิการรักษาด้านใดคะ ดิฉันยินดีตรวจสอบให้ทันทีค่ะ',
      }
    );
  }
  return replies;
};
