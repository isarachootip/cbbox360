import type { HospitalSiteId } from './voiceAi';

export type VoicebotLanguage = 'th' | 'en' | 'ru' | 'zh';

export type VoicebotIntent =
  | 'book_doctor'
  | 'cancel_appointment'
  | 'billing_inquiry'
  | 'department_routing'
  | 'emergency'
  | 'general';

export type VoicebotActionType = 'self_service' | 'route_queue' | 'emergency_transfer';

export interface HisPatientSummary {
  hn: string;
  fullName: string;
  phone?: string;
  siteId?: HospitalSiteId;
  bloodType?: string;
  drugAllergies?: string[];
  preferredDepartment?: string;
  preferredDoctor?: string;
}

export interface VoicebotRoutingDecision {
  detectedLanguage: VoicebotLanguage;
  languageLabel: string;
  intent: VoicebotIntent;
  intentLabel: string;
  action: VoicebotActionType;
  targetQueueName: string;
  targetQueueExt: string;
  department: string;
  siteId: HospitalSiteId;
  botSpokenReply: string;
  selfServiceSummary?: string;
  confidence: number;
}

export interface VoicebotCallSessionLog {
  id: string;
  timestamp: string;
  callerPhone: string;
  siteId: HospitalSiteId;
  spokenInput: string;
  decision: VoicebotRoutingDecision;
  hisPatient?: HisPatientSummary | null;
  handedOffToAgent: boolean;
}
