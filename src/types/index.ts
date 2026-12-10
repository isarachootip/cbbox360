import type {
  ConsentFilterPreset,
  ConsentPolicyTemplate,
  ConsentSource,
  CustomerConsentFlags,
  DsrRequest,
  DsrRequestType,
  DsrStatus,
  ResolvedCustomerConsent,
} from './consent';
export type { CompanyProfile, KnowledgeCategory, KnowledgeItem } from './knowledge';
export type {
  ConsentFilterPreset,
  ConsentPolicyTemplate,
  ConsentSource,
  CustomerConsentFlags,
  DsrRequest,
  DsrRequestType,
  DsrStatus,
  ResolvedCustomerConsent,
};
export type {
  CallDirection,
  CallLogStatus,
  PhoneMatchField,
  CtiScreenPopQuery,
  CustomerPhoneMatch,
  CallLogRecord,
  PbxClickToCallConfig,
  OutboundCallPayload,
} from './telephony';
export type {
  HospitalSiteId,
  CallSentiment,
  CallQaRiskLevel,
  CallQaCriterionKey,
  CallTranscriptTurn,
  CallChecklist,
  CallQaCriterionResult,
  CallHodReview,
  CallAiAnalysis,
  HospitalCallPreset,
  CallQaDashboardStats,
} from './voiceAi';
export type {
  LiveEmotionType,
  LiveSentimentSignal,
  SupervisorEscalationAlert,
  HospitalDoctorEntry,
  InsuranceCoverageGuide,
  VoiceAssistReplyOption,
  LiveAssistResult,
  CallTransferResult,
} from './voiceAssist';
export type {
  ChatbotIntent,
  ChatbotAppointmentStatus,
  ChatbotAppointmentRecord,
  ChatbotSessionContext,
  ChatbotMessageTurn,
  ChatbotReplyPayload,
} from './chatbotBooking';
export type {
  VoicebotLanguage,
  VoicebotIntent,
  VoicebotActionType,
  HisPatientSummary,
  VoicebotRoutingDecision,
  VoicebotCallSessionLog,
} from './voicebot';
export type TierType = 'MEMBER' | 'SILVER' | 'GOLD' | 'PLATINUM';
export type CreditGrade = 'A' | 'B' | 'C' | 'D';
export type ChannelType = 'LINE' | 'Facebook' | '3CX' | 'Web form' | 'Sales rep' | 'Email';

export type CustomerType = 'INDIVIDUAL' | 'CORPORATE';

export interface PersonNameParts {
  prefix?: string; // e.g. "คุณ", "นาย", "นาง", "นางสาว", "นพ.", "ช่าง"
  firstName?: string; // e.g. "สมชาย"
  lastName?: string; // e.g. "ใจดี"
  nickname?: string; // e.g. "ชาย"
}

export interface ContactPerson extends PersonNameParts {
  id: string;
  name: string; // Computed full display name, e.g. "คุณกิตติศักดิ์ พงษ์ศิริ"
  roleOrTitle: string; // e.g. "ผู้จัดการฝ่ายจัดซื้อ", "เจ้าหน้าที่บัญชีและการเงิน"
  phone: string;
  email?: string;
  lineId?: string;
  isPrimary: boolean;
  notes?: string;
}

export type AddressType = 'BILLING' | 'SHIPPING' | 'OFFICE' | 'WAREHOUSE' | 'BRANCH' | 'OTHER';

export interface CustomerAddress {
  id: string;
  type: AddressType;
  title: string; // e.g. "สำนักงานใหญ่ สาทร", "คลังสินค้าบางพลี (ประตู 3)"
  receiverName?: string;
  receiverPhone?: string;
  addressLine1: string; // เลขที่ ซอย ถนน อาคาร
  subdistrict: string;  // ตำบล / แขวง
  district: string;     // อำเภอ / เขต
  province: string;     // จังหวัด
  postalCode: string;   // รหัสไปรษณีย์
  taxId?: string;       // สำหรับใบกำกับภาษี
  branchCode?: string;  // เช่น "00000" (สำนักงานใหญ่) หรือ "00001"
  latitude?: number;
  longitude?: number;
  googlePlaceId?: string;
  formattedAddress?: string;
  mapUrl?: string;
  isDefaultBilling?: boolean;
  isDefaultShipping?: boolean;
  deliveryNotes?: string; // ข้อจำกัดจัดส่ง เช่น "เข้าได้เฉพาะรถ 4 ล้อ, เปิดรับ 08:30 - 16:30 น."
}

export interface Customer extends PersonNameParts {
  id: string; // e.g. "C00123"
  name: string; // e.g. "สมชาย ใจดี" หรือ "บจก. นำชัยการพิมพ์"
  customerType?: CustomerType; // 'INDIVIDUAL' | 'CORPORATE'
  companyName?: string;
  taxId?: string;
  branchCode?: string;
  contacts?: ContactPerson[];
  addresses?: CustomerAddress[];
  avatar?: string;
  initials: string;
  tier: TierType;
  creditGrade: CreditGrade;
  segments: string[]; // ['Champions', 'Good Payer', 'LINE Active']
  lifetimeValue: number; // 1284500
  spend12Months: number; // 186400
  orders12Months: number; // 27
  lastOrderDaysAgo: number; // 12
  lastOrderCode: string; // "SO-10482"
  lastOrderAmount: number; // 8950
  tierValidUntil: string; // "30 มิ.ย. 2027"
  tierProgressPercent: number; // 124
  tierTargetSpend: number; // 150000
  phone: string; // "081-xxx-5678"
  fullPhone: string; // "081-892-5678"
  email: string; // "somchai@example.com"
  channels: {
    line: boolean;
    facebook: boolean;
    email?: boolean;
    sms?: boolean;
  };
  birthday: string; // "14 ก.พ."
  customerSince: string; // "มี.ค. 2021"
  consent: CustomerConsentFlags;
  creditLimit: number; // 300000
  creditUsed: number; // 126000 (42%)
  creditOverdue: number; // 0
  churnRisk: 'ต่ำ' | 'ปานกลาง' | 'สูง';
  nextBestAction: {
    description: string;
    actionLabel: string;
  };
}

export interface CreateCustomerInput extends PersonNameParts {
  name: string;
  phone: string;
  email: string;
  tier: TierType;
  creditGrade: CreditGrade;
  creditLimit?: number;
  customerType?: CustomerType;
  companyName?: string;
  taxId?: string;
  branchCode?: string;
  contacts?: ContactPerson[];
  addresses?: CustomerAddress[];
}

export interface UpdateCustomerInput extends PersonNameParts {
  customerType?: CustomerType;
  companyName?: string;
  taxId?: string;
  branchCode?: string;
  phone?: string;
  fullPhone?: string;
  email?: string;
  birthday?: string;
}

export type TimelineEventType = 'Order' | 'แชท' | 'โทร' | 'Ticket' | 'Deal' | 'Tier' | 'Task';

export interface TimelineEvent {
  id: string;
  customerId: string;
  type: TimelineEventType;
  iconCode: 'LN' | 'OR' | 'TL' | 'DL' | 'TK' | 'T↑' | 'T↓' | 'TS';
  title: string;
  time: string; // "วันนี้ 10:42", "14 ก.ย.", etc.
  detail: string;
  meta: string[]; // ["CSAT 5/5", "Sentiment บวก", "6 รายการ", etc.]
  linkText: string; // "เปิดใน Inbox", "เปิดใน Sales & Service", "เปิดใน Voice", etc.
  linkRoute: string;
  colorScheme: 'green' | 'blue' | 'purple' | 'amber' | 'teal';
}

export interface Deal {
  id: string;
  customerId: string;
  customerName: string;
  title: string;
  value: number;
  stage: DealStage;
  probability: number;
  ownerName: string;
  ownerInitials: string;
  source: ChannelType;
  daysInStage: number;
  lostReason?: string;
  createdDate: string;
}

export type DealStage = 
  | 'Lead'
  | 'Qualified'
  | 'Proposal'
  | 'Negotiation'
  | 'Closed Won'
  | 'Closed Lost';

export interface SegmentRule {
  id: string;
  field: string;
  operator: string;
  value: string;
}

export interface Segment {
  id: string;
  name: string;
  group: 'RFM' | 'Lifecycle' | 'Service' | 'Credit' | 'สร้างเอง';
  type: 'Dynamic' | 'Static';
  memberCount: number;
  trend: string; // "+4%", "-3%"
  description?: string;
  rules?: SegmentRule[];
  tierBreakdown?: {
    gold: number;
    platinum: number;
    silver?: number;
    member?: number;
    totalSpend12M?: string;
  };
  webhookEnabled?: boolean;
}

export interface TierInfo {
  tier: TierType;
  sharePercent: number;
  memberCount: number;
  spendingRule: string;
  marketingBenefits: string;
  serviceBenefits: string;
}

export interface TierChangeLog {
  id: string;
  customerId: string;
  customerName: string;
  fromTier: TierType;
  toTier: TierType;
  direction: 'up' | 'down';
  reason: string;
  date: string;
}

export type TicketStatus = 'Open' | 'In Progress' | 'Pending' | 'Waiting' | 'Resolved' | 'Closed';
export type TicketPriority = 'Critical' | 'High' | 'Normal' | 'Low';
export type ServiceMode = 'Remote' | 'On-site' | 'In-Center';

export interface Ticket {
  id: string; // "TK-2310" or "CS-4001"
  customerId: string;
  customerName: string;
  customerTier: TierType;
  title: string;
  description?: string;
  category: string;
  systemName?: string;
  serviceMode?: ServiceMode;
  assetSerial?: string;
  siteLocation?: string;
  reporterName?: string;
  reporterPhone?: string;
  rootCause?: string;
  resolutionSummary?: string;
  priority?: TicketPriority;
  channel: ChannelType;
  status: TicketStatus;
  slaHoursLeft: number;
  slaFormatted: string; // "3 ชม.", "เกิน 25 นาที", "1 วัน"
  slaStatus: 'normal' | 'warning' | 'danger';
  assignee: string;
  createdAt: string;
  conversationId?: string;
  externalTicketId?: string;
  externalSystem?: string;
  externalUrl?: string;
  orderRef?: string;
  orderAmount?: number;
  slaTargetNote?: string;
  activityLogs: {
    time: string;
    author: string;
    text: string;
    type?: 'system' | 'workflow' | 'agent';
  }[];
}

export interface TaskDetails {
  id: string;
  title: string;
  assignee: string;
  dueDate: string;
  priority: 'ปกติ' | 'ด่วน' | 'ด่วนที่สุด';
  status: 'Pending' | 'In Progress' | 'Completed';
  createdAt: string;
  note?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'customer' | 'agent' | 'system' | 'note';
  authorName?: string;
  text: string;
  time: string;
  isPrivateNote?: boolean;
  trackingNumber?: string;
  task?: TaskDetails;
  deliveryStatus?: 'delivered' | 'failed' | 'sending';
  failureReason?: string;
  botSource?: 'human' | 'bot_gemini' | 'bot_rule';
}

export interface Conversation {
  id: string;
  customerId: string;
  customerName: string;
  customerAvatar?: string;
  customerTier: TierType;
  channel: 'LINE' | 'Facebook';
  channelAccount: string; // "cb360 Official"
  time: string;
  lastMessagePreview: string;
  label?: string; // "จัดส่ง", "ใบเสนอราคา", "เคลม", "เครดิต", "ทั่วไป"
  unreadCount?: number;
  status: 'Open' | 'Pending' | 'Snoozed' | 'Resolved';
  assignedTo: string; // "วิภา ส."
  team: string; // "Customer Care"
  messages: ChatMessage[];
  tabGroup: 'Mine' | 'Unassigned' | 'All';
  isBotActive?: boolean;
  lineUserId?: string;
}

export interface CreditAccount {
  id: string;
  customerId: string;
  customerName: string;
  grade: CreditGrade;
  limit: number;
  used: number;
  usedPercent: number;
  overdueAmount: number;
  aging: 'ปกติ' | '1–30 วัน' | '31–60 วัน' | '61–90 วัน' | '90+ วัน';
  nextAction: string;
}

export interface CreditLimitRequest {
  id: string;
  customerId: string;
  customerName: string;
  currentLimit: number;
  requestedLimit: number;
  sourceNote: string;
  onTimePaymentRate: number; // 98
  tier: TierType;
  grade: CreditGrade;
  status: 'pending' | 'approved' | 'rejected';
}

export type UserRole = 'sysadmin' | 'admin' | 'SF_1' | 'SF_2' | 'SF_3' | 'supervisor' | 'doctor' | 'nurse';
export type AgentSkill = 'telephone' | 'line_chat_shop';

export interface UserAccount {
  id: string;
  username: string; // sysadmin, admin, SF_1, SF_2, SF_3, supervisor
  password: string; // "1234"
  name: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  department: string;
  skills?: AgentSkill[];
  extension?: string;
  status: 'active' | 'inactive';
  initials: string;
  avatarBg?: string;
  createdAt: string;
  lastLogin?: string;
  permissions?: string[];
  mustChangePassword?: boolean;
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string;
  twoFactorEnrolledAt?: string;
}

export interface UserProfile {
  name: string;
  initials: string;
  role: string;
  avatarBg?: string;
}

export type ConnectorCategory = 'social' | 'voice' | 'email' | 'web' | 'industry';
export type ConnectorStatus = 'connected' | 'disconnected' | 'error';

export interface ConnectorConfig {
  id: string;
  name: string;
  iconName: string;
  category: ConnectorCategory;
  accountName: string;
  accountId: string;
  status: ConnectorStatus;
  statusText: string;
  lastSync: string;
  messagesCountToday: number;
  description: string;
  webhookUrl: string;
  verifyToken?: string;
  appId?: string;
  appSecret?: string;
  accessToken?: string;
  basicId?: string;
  liffId?: string;
  lineLoginChannelId?: string;
  lineLoginChannelSecret?: string;
  richMenuId?: string;
  testUserId?: string;
  features: {
    key: string;
    label: string;
    enabled: boolean;
  }[];
}

export type MenuSection = 'CDP' | 'ACTIVITY' | 'ADMINISTRATION';

export interface MenuItemConfig {
  id: string;
  name: string;
  path: string;
  activeMatch?: string;
  icon: string;
  section: MenuSection;
  order: number;
  badge?: string;
  description?: string;
  isSystem?: boolean;
  allowedRoles: UserRole[];
}

export type CannedResponseCategory = 'greeting' | 'question' | 'answer';

export interface CannedResponse {
  id: string;
  title: string;
  shortcut: string;
  category: CannedResponseCategory;
  content: string;
  tags?: string[];
  isActive: boolean;
  usageCount: number;
  businessScope?: BusinessScope;
  lastUsedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type BotTriggerType = 'keyword' | 'welcome' | 'off_hours' | 'fallback';

export interface BotAutoReplyRule {
  id: string;
  name: string;
  triggerType: BotTriggerType;
  keywords: string[];
  matchType: 'contains' | 'exact';
  businessScope?: BusinessScope;
  cannedResponseId?: string;
  customReplyText?: string;
  isActive: boolean;
  priority: number;
}

export interface BotSettings {
  isEnabled: boolean;
  botName: string;
  operatingMode: 'always' | 'off_hours_only' | 'keyword_only';
  welcomeMessageEnabled: boolean;
  welcomeCannedResponseId?: string;
  offHoursMessageEnabled: boolean;
  offHoursText?: string;
  businessHours: {
    start: string;
    end: string;
    workdays: number[];
  };
  humanHandoffEnabled: boolean;
  humanHandoffKeywords: string[];
  handoffMessage: string;
  fallbackMessage?: string;
  // NOTE: the Gemini API key is server-only (write-only via /api/bot-settings); never stored client-side.
  companyName?: string;
  companyProfile?: import('./knowledge').CompanyProfile;
  knowledgeItems?: import('./knowledge').KnowledgeItem[];
  aiSuggestReplyEnabled?: boolean;
  aiSummaryEnabled?: boolean;
  aiCopilotWidgetEnabled?: boolean;
  pauseBotOnAgentReply?: boolean;
  autoReplyTimeoutSeconds?: number;
  pbxConfig?: import('./telephony').PbxClickToCallConfig;
  rules: BotAutoReplyRule[];
}

export interface SuggestedReplyOption {
  label: string;
  text: string;
}

export interface SuggestedReplyResult {
  replies: SuggestedReplyOption[];
  used_canned: string[];
  missing_info: string[];
  needs_human_check: boolean;
  escalate: boolean;
  logId?: string;
}

export type AiSummaryIntent =
  | 'order_status'
  | 'purchase'
  | 'claim'
  | 'complaint'
  | 'billing'
  | 'credit'
  | 'pdpa_request'
  | 'general';

export type AiSummarySentiment = 'positive' | 'neutral' | 'negative' | 'angry';
export type AiSummaryUrgency = 'low' | 'medium' | 'high';

export interface AiSummaryResult {
  summary: string;
  intent: AiSummaryIntent;
  sentiment: AiSummarySentiment;
  urgency: AiSummaryUrgency;
  done: string[];
  pending: string[];
  next_step: string;
  suggest_ticket: {
    create: boolean;
    type: string;
    title: string;
  };
  suggest_lead: {
    create: boolean;
    title: string;
    est_value: number | null;
  };
  labels: string[];
  cached?: boolean;
  messageCount?: number;
  logId?: string;
}

export type AuditCategory = 'security' | 'access' | 'data' | 'system' | 'user';
export type AuditStatus = 'success' | 'warning' | 'failure';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userId: string;
  userRole?: string;
  action: string;
  category: AuditCategory;
  resource?: string;
  ipAddress: string;
  status: AuditStatus;
  details?: string;
}

export type BusinessTemplateId =
  | 'consumer_finance'
  | 'contact_center'
  | 'support_fix'
  | 'hospital'
  | 'logistics'
  | 'auto_service'
  | 'b2b_wholesale';

export type BusinessScope = 'common' | BusinessTemplateId;
export type DeploymentMode = 'demo' | 'production_locked';

export interface TemplateApplyOptions {
  mergeConnectors: boolean;
  mergeCannedResponses: boolean;
  mergeBotRules: boolean;
  enableRecommendedMenus: boolean;
  mergeKnowledgeBase?: boolean;
}

export interface BusinessTemplatePreset {
  id: BusinessTemplateId;
  name: string;
  thaiTitle: string;
  tagline: string;
  description: string;
  iconName: 'smartphone' | 'headset' | 'wrench' | 'hospital' | 'truck' | 'car' | 'building';
  accentColor: 'rose' | 'cyan' | 'emerald' | 'blue' | 'amber' | 'purple';
  recommendedMenus: string[];
  customVariables: { key: string; label: string; example: string }[];
  workflowHighlights: string[];
  connectors: ConnectorConfig[];
  cannedResponses: Omit<CannedResponse, 'usageCount' | 'createdAt' | 'updatedAt'>[];
  botRules: BotAutoReplyRule[];
  companyProfile: import('./knowledge').CompanyProfile;
  knowledgeItems: import('./knowledge').KnowledgeItem[];
  exportKnowledge?: boolean;
}
