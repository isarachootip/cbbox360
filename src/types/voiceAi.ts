export type HospitalSiteId = 'phuket_dibuk' | 'siriroj';

export type CallSentiment = 'positive' | 'neutral' | 'negative' | 'angry';

export type CallQaRiskLevel = 'low' | 'medium' | 'high';

export type CallQaCriterionKey =
  | 'greeting'
  | 'identity_verification'
  | 'information_accuracy'
  | 'empathy_and_tone'
  | 'closing_and_followup';

export interface CallTranscriptTurn {
  speaker: 'caller' | 'agent';
  text: string;
  timestamp?: string;
}

export interface CallChecklist {
  appointmentNeeded: boolean;
  appointmentDateTime?: string;
  doctorName?: string;
  department?: string;
  insuranceOrCoverage?: string;
  followUpItems: string[];
}

export interface CallQaCriterionResult {
  key: CallQaCriterionKey;
  label: string;
  weight: number;
  passed: boolean;
  critical?: boolean;
  evidence: string;
}

export interface CallHodReview {
  reviewed: boolean;
  reviewerName?: string;
  reviewedAt?: string;
  note?: string;
}

export interface CallAiAnalysis {
  summary: string;
  sentiment: CallSentiment;
  checklist: CallChecklist;
  qaScore: number;
  qaCriteria: CallQaCriterionResult[];
  riskLevel: CallQaRiskLevel;
  riskReasons: string[];
  hodReview?: CallHodReview;
  analyzedAt: string;
  source: 'gemini' | 'local';
}

export interface HospitalCallPreset {
  id: string;
  title: string;
  subtitle: string;
  siteId: HospitalSiteId;
  department: string;
  callerPhone: string;
  callerName: string;
  agentName: string;
  durationFormatted: string;
  transcript: CallTranscriptTurn[];
}

export interface CallQaDashboardStats {
  totalCalls: number;
  analyzedCalls: number;
  coveragePercent: number;
  averageQaScore: number;
  highRiskCount: number;
  pendingHodReviewCount: number;
  reviewedCount: number;
}
