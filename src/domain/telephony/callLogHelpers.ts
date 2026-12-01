import { z } from 'zod';
import type { CallLogRecord, CtiScreenPopQuery, CustomerPhoneMatch, TimelineEvent } from '../../types';
import { initialCallLogs } from '../../data/callLogs';
import { callAiAnalysisSchema, callTranscriptTurnSchema } from './callQaEngine';

export interface CreateOutboundCallInput {
  displayPhone: string;
  normalizedPhone: string;
  dialUrl: string;
  ext?: string;
  customerId?: string;
  customerName?: string;
  matchedContactName?: string;
}

const CALL_LOGS_STORAGE_KEY = 'cb360_call_logs_v1';

const callLogRecordSchema = z.object({
  id: z.string(),
  callId: z.string().optional(),
  phone: z.string(),
  normalizedPhone: z.string(),
  ext: z.string().optional(),
  direction: z.enum(['inbound', 'outbound']),
  status: z.enum(['Active', 'Completed', 'Missed']),
  customerId: z.string().optional(),
  customerName: z.string().optional(),
  matchedContactName: z.string().optional(),
  summary: z.string().optional(),
  durationFormatted: z.string(),
  timestamp: z.string(),
  agentName: z.string(),
  dialUrl: z.string().optional(),
  startedAtMs: z.number().optional(),
  siteId: z.enum(['phuket_dibuk', 'siriroj']).optional(),
  department: z.string().optional(),
  transcript: z.array(callTranscriptTurnSchema).optional(),
  aiAnalysis: callAiAnalysisSchema.optional(),
});

const callLogArraySchema = z.array(callLogRecordSchema);

export const formatElapsedDuration = (startedAtMs?: number, nowMs = Date.now()): string => {
  if (!startedAtMs || nowMs <= startedAtMs) {
    return '00:00';
  }
  const totalSeconds = Math.max(1, Math.floor((nowMs - startedAtMs) / 1000));
  const mins = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const secs = (totalSeconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
};

export const formatNowCallTimestamp = (): string => {
  const now = new Date();
  const hh = now.getHours().toString().padStart(2, '0');
  const mm = now.getMinutes().toString().padStart(2, '0');
  return `วันนี้ ${hh}:${mm}`;
};

const storageKeyForTenant = (tenantId = 'default'): string =>
  tenantId === 'default' ? CALL_LOGS_STORAGE_KEY : `${CALL_LOGS_STORAGE_KEY}__${tenantId}`;

export const parseCallLogRecords = (candidate: unknown): CallLogRecord[] => {
  const parsed = callLogArraySchema.safeParse(candidate);
  return parsed.success ? parsed.data : [];
};

export const loadStoredCallLogs = (
  tenantId = 'default',
  fallback: CallLogRecord[] = tenantId === 'default' ? initialCallLogs : []
): CallLogRecord[] => {
  try {
    const raw = sessionStorage.getItem(storageKeyForTenant(tenantId));
    if (!raw) return fallback;
    const parsed = callLogArraySchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : fallback;
  } catch {
    return fallback;
  }
};

export const saveStoredCallLogs = (logs: CallLogRecord[], tenantId = 'default'): void => {
  try {
    sessionStorage.setItem(storageKeyForTenant(tenantId), JSON.stringify(logs));
  } catch {
    // Ignore storage quota errors
  }
};

export const createScreenPopCallRecord = (
  query: CtiScreenPopQuery,
  agentName: string,
  match?: CustomerPhoneMatch
): CallLogRecord => ({
  id: `call-${Date.now()}`,
  callId: query.callId,
  phone: query.displayNumber || query.rawNumber,
  normalizedPhone: query.normalizedNumber,
  ext: query.ext,
  direction: query.direction,
  status: 'Active',
  customerId: match?.customer.id,
  customerName: match?.customer.name,
  matchedContactName: match?.matchedLabel,
  durationFormatted: 'กำลังสนทนา',
  timestamp: formatNowCallTimestamp(),
  agentName,
  startedAtMs: Date.now(),
});

export const createOutboundCallRecord = (
  input: CreateOutboundCallInput,
  agentName: string
): CallLogRecord => {
  const nowMs = Date.now();
  return {
    id: `call-${nowMs}`,
    callId: `out-${Math.floor(10000 + Math.random() * 90000)}`,
    phone: input.displayPhone,
    normalizedPhone: input.normalizedPhone,
    ext: input.ext || undefined,
    direction: 'outbound',
    status: 'Active',
    customerId: input.customerId,
    customerName: input.customerName,
    matchedContactName: input.matchedContactName,
    durationFormatted: 'กำลังโทรออก',
    timestamp: formatNowCallTimestamp(),
    agentName,
    dialUrl: input.dialUrl,
    startedAtMs: nowMs,
  };
};

export const buildCallTimelineEvent = (
  call: CallLogRecord,
  customerId: string,
  summary: string,
  agentName: string
): TimelineEvent => {
  const metaItems = [`เบอร์: ${call.phone}`, `Agent: ${agentName}`];
  if (call.ext) metaItems.push(`Ext: ${call.ext}`);
  if (call.callId) metaItems.push(`Call ID: ${call.callId}`);

  return {
    id: `tl-call-${Date.now()}`,
    customerId,
    type: 'โทร',
    iconCode: 'TL',
    title: `${call.direction === 'outbound' ? 'สายออก' : 'สายเข้า'} 3CX · ${call.phone}`,
    time: formatNowCallTimestamp(),
    detail: summary,
    meta: metaItems,
    linkText: 'เปิดใน Voice (3CX)',
    linkRoute: '/voice',
    colorScheme: 'teal',
  };
};
