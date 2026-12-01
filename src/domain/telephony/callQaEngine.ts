import { z } from 'zod';
import type {
  CallAiAnalysis,
  CallLogRecord,
  CallQaCriterionKey,
  CallQaCriterionResult,
  CallQaDashboardStats,
  CallQaRiskLevel,
  CallSentiment,
  HospitalSiteId,
} from '../../types';

export const HOSPITAL_SITES: ReadonlyArray<{ id: HospitalSiteId; label: string }> = [
  { id: 'phuket_dibuk', label: 'Bangkok Hospital Phuket + Dibuk' },
  { id: 'siriroj', label: 'Bangkok Hospital Siriroj' },
];

export const getHospitalSiteLabel = (siteId?: HospitalSiteId): string => {
  const found = HOSPITAL_SITES.find((s) => s.id === siteId);
  return found ? found.label : 'Bangkok Hospital Phuket + Dibuk';
};

export interface QaRubricDefinition {
  key: CallQaCriterionKey;
  label: string;
  weight: number;
  critical?: boolean;
}

export const DEFAULT_HOSPITAL_QA_RUBRIC: readonly QaRubricDefinition[] = [
  { key: 'greeting', label: 'การทักทายและแนะนำตัวตามมาตรฐาน', weight: 15 },
  { key: 'identity_verification', label: 'การยืนยันตัวตนผู้ป่วย (HN / ชื่อ-สกุล / วันเกิด)', weight: 25, critical: true },
  { key: 'information_accuracy', label: 'ความถูกต้องของข้อมูลแพทย์/แผนก/ค่ารักษา', weight: 30, critical: true },
  { key: 'empathy_and_tone', label: 'น้ำเสียงสุภาพและแสดงความใส่ใจผู้ป่วย', weight: 20 },
  { key: 'closing_and_followup', label: 'การทวนนัดหมายและแจ้งขั้นตอนติดตาม', weight: 10 },
];

export const callTranscriptTurnSchema = z.object({
  speaker: z.enum(['caller', 'agent']),
  text: z.string(),
  timestamp: z.string().optional(),
});

export const callChecklistSchema = z.object({
  appointmentNeeded: z.boolean(),
  appointmentDateTime: z.string().optional(),
  doctorName: z.string().optional(),
  department: z.string().optional(),
  insuranceOrCoverage: z.string().optional(),
  followUpItems: z.array(z.string()),
});

export const callQaCriterionResultSchema = z.object({
  key: z.enum([
    'greeting',
    'identity_verification',
    'information_accuracy',
    'empathy_and_tone',
    'closing_and_followup',
  ]),
  label: z.string(),
  weight: z.number().min(0).max(100),
  passed: z.boolean(),
  critical: z.boolean().optional(),
  evidence: z.string(),
});

export const callHodReviewSchema = z.object({
  reviewed: z.boolean(),
  reviewerName: z.string().optional(),
  reviewedAt: z.string().optional(),
  note: z.string().optional(),
});

export const callAiAnalysisSchema = z.object({
  summary: z.string(),
  sentiment: z.enum(['positive', 'neutral', 'negative', 'angry']),
  checklist: callChecklistSchema,
  qaScore: z.number().min(0).max(100),
  qaCriteria: z.array(callQaCriterionResultSchema),
  riskLevel: z.enum(['low', 'medium', 'high']),
  riskReasons: z.array(z.string()),
  hodReview: callHodReviewSchema.optional(),
  analyzedAt: z.string(),
  source: z.enum(['gemini', 'local']),
});

/** Computes weighted QA score (0-100) from criterion pass/fail results. */
export const calculateQaScore = (criteria: readonly CallQaCriterionResult[]): number => {
  if (criteria.length === 0) return 0;
  const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0);
  if (totalWeight <= 0) return 0;
  const earned = criteria.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0);
  return Math.round((earned / totalWeight) * 100);
};

/** Evaluates risk level and human-readable risk reasons for HOD escalation. */
export const evaluateCallRisk = (
  qaScore: number,
  sentiment: CallSentiment,
  criteria: readonly CallQaCriterionResult[]
): { riskLevel: CallQaRiskLevel; riskReasons: string[] } => {
  const reasons: string[] = [];
  const failedCriticals = criteria.filter((c) => c.critical && !c.passed);

  if (sentiment === 'angry') {
    reasons.push('ผู้โทรแสดงอารมณ์โกรธหรือไม่พอใจรุนแรง');
  } else if (sentiment === 'negative') {
    reasons.push('ผู้โทรมีความกังวลหรือความไม่พอใจระหว่างสนทนา');
  }

  for (const crit of failedCriticals) {
    reasons.push(`ไม่ผ่านเกณฑ์สำคัญ: ${crit.label}`);
  }

  if (qaScore < 65) {
    reasons.push(`คะแนนคุณภาพสายต่ำกว่าเกณฑ์มาตรฐาน (${qaScore}/100)`);
  }

  if (sentiment === 'angry' || failedCriticals.length > 0 || qaScore < 65) {
    return { riskLevel: 'high', riskReasons: reasons };
  }
  if (sentiment === 'negative' || qaScore < 85) {
    return { riskLevel: 'medium', riskReasons: reasons };
  }
  return { riskLevel: 'low', riskReasons: reasons };
};

/** Normalizes raw criteria & sentiment into a consistent CallAiAnalysis score/risk block. */
export const finalizeCallAiAnalysis = (
  input: Omit<CallAiAnalysis, 'qaScore' | 'riskLevel' | 'riskReasons'>
): CallAiAnalysis => {
  const qaScore = calculateQaScore(input.qaCriteria);
  const { riskLevel, riskReasons } = evaluateCallRisk(qaScore, input.sentiment, input.qaCriteria);
  return {
    ...input,
    qaScore,
    riskLevel,
    riskReasons,
  };
};

/** Computes aggregate HOD QA Dashboard KPIs from a filtered list of call logs. */
export const computeCallQaDashboardStats = (
  logs: readonly CallLogRecord[]
): CallQaDashboardStats => {
  const eligible = logs.filter((l) => l.status !== 'Missed');
  const analyzed = eligible.filter((l) => Boolean(l.aiAnalysis));
  const totalScore = analyzed.reduce((sum, l) => sum + (l.aiAnalysis?.qaScore ?? 0), 0);
  const highRisk = analyzed.filter((l) => l.aiAnalysis?.riskLevel === 'high');
  const reviewed = highRisk.filter((l) => l.aiAnalysis?.hodReview?.reviewed);

  return {
    totalCalls: eligible.length,
    analyzedCalls: analyzed.length,
    coveragePercent: eligible.length > 0 ? Math.round((analyzed.length / eligible.length) * 100) : 0,
    averageQaScore: analyzed.length > 0 ? Math.round(totalScore / analyzed.length) : 0,
    highRiskCount: highRisk.length,
    pendingHodReviewCount: highRisk.length - reviewed.length,
    reviewedCount: reviewed.length,
  };
};
