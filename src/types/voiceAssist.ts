import type { HospitalSiteId } from './voiceAi';

export type LiveEmotionType = 'angry' | 'stressed' | 'anxious' | 'neutral' | 'positive';

export interface LiveSentimentSignal {
  emotion: LiveEmotionType;
  label: string;
  confidence: number;
  matchedTriggers: string[];
  shouldAlertSupervisor: boolean;
  alertReason?: string;
  detectedAt: string;
}

export interface SupervisorEscalationAlert {
  id: string;
  callLogId: string;
  callerPhone: string;
  callerName?: string;
  agentName: string;
  siteId: HospitalSiteId;
  emotion: LiveEmotionType;
  reason: string;
  latestUtterance: string;
  createdAt: string;
  acknowledged: boolean;
  acknowledgedBy?: string;
}

export interface HospitalDoctorEntry {
  id: string;
  name: string;
  specialty: string;
  department: string;
  siteId: HospitalSiteId;
  schedule: string;
  transferExt: string;
  coordinatorName: string;
  keywords: string[];
}

export interface InsuranceCoverageGuide {
  id: string;
  name: string;
  eligibilitySummary: string;
  requiredDocuments: string[];
  serviceSteps: string[];
  keywords: string[];
}

export interface VoiceAssistReplyOption {
  label: string;
  text: string;
}

export interface LiveAssistResult {
  sentiment: LiveSentimentSignal;
  suggestedReplies: VoiceAssistReplyOption[];
  matchedDoctors: HospitalDoctorEntry[];
  matchedCoverage: InsuranceCoverageGuide[];
  source: 'gemini' | 'local';
}

export interface CallTransferResult {
  success: boolean;
  targetName: string;
  targetExt: string;
  transferredAt: string;
  mode: '3cx' | 'simulated';
}
