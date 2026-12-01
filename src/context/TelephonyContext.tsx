import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type {
  CallAiAnalysis,
  CallLogRecord,
  CallTranscriptTurn,
  CtiScreenPopQuery,
  CustomerPhoneMatch,
} from '../types';
import {
  buildCallTimelineEvent,
  createOutboundCallRecord,
  createScreenPopCallRecord,
  formatElapsedDuration,
  loadStoredCallLogs,
  parseCallLogRecords,
  saveStoredCallLogs,
  type CreateOutboundCallInput,
} from '../domain/telephony/callLogHelpers';
import { useCustomer } from './CustomerContext';
import { useAuth } from './AuthContext';
import { useTenantRuntime } from '../../core/client/providers/TenantRuntimeContext';
import { useLiveCallAssist, type LiveCallAssistState } from '../hooks/useLiveCallAssist';

export type RegisterOutboundCallInput = CreateOutboundCallInput;

interface TelephonyContextType extends LiveCallAssistState {
  callLogs: CallLogRecord[];
  activeCall: CallLogRecord | null;
  registerScreenPopCall: (
    query: CtiScreenPopQuery,
    match?: CustomerPhoneMatch
  ) => CallLogRecord;
  registerOutboundCall: (input: RegisterOutboundCallInput) => CallLogRecord;
  attachCustomerToActiveCall: (
    customerId: string,
    customerName: string,
    matchedContactName?: string
  ) => void;
  completeActiveCall: (summary: string) => void;
  dismissActiveCall: () => void;
  addAnalyzedCallLog: (record: CallLogRecord) => void;
  saveCallAiAnalysis: (
    callLogId: string,
    analysis: CallAiAnalysis,
    transcript?: CallTranscriptTurn[]
  ) => void;
  markCallHodReviewed: (callLogId: string, reviewerName: string, note?: string) => void;
}

const TelephonyContext = createContext<TelephonyContextType | undefined>(undefined);

export const TelephonyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { addTimelineEvent } = useCustomer();
  const { currentUser } = useAuth();
  const { tenantId, isLoaded } = useTenantRuntime();
  const [callLogs, setCallLogs] = useState<CallLogRecord[]>(() => loadStoredCallLogs('default'));
  const [activeCall, setActiveCall] = useState<CallLogRecord | null>(null);
  const liveAssistState = useLiveCallAssist();

  useEffect(() => {
    const local = loadStoredCallLogs(tenantId);
    setCallLogs(local);
    if (tenantId === 'default' || !currentUser || local.length > 0) return;

    let cancelled = false;
    fetch('/api/tenant/seed-workspace', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((payload: { callLogs?: unknown } | null) => {
        if (cancelled || !payload) return;
        const seeded = parseCallLogRecords(payload.callLogs);
        if (seeded.length > 0) {
          saveStoredCallLogs(seeded, tenantId);
          setCallLogs(seeded);
        }
      })
      .catch(() => {
        // Offline graceful fallback
      });

    return () => {
      cancelled = true;
    };
  }, [tenantId, isLoaded, currentUser?.id]);

  useEffect(() => saveStoredCallLogs(callLogs, tenantId), [callLogs, tenantId]);

  const agentName = currentUser?.name || 'วิภา ส.';

  const registerScreenPopCall = useCallback(
    (query: CtiScreenPopQuery, match?: CustomerPhoneMatch): CallLogRecord => {
      const newRecord = createScreenPopCallRecord(query, agentName, match);
      setActiveCall((prev) =>
        prev &&
        prev.status === 'Active' &&
        prev.normalizedPhone === query.normalizedNumber &&
        prev.callId === query.callId
          ? prev
          : newRecord
      );
      setCallLogs((prev) => {
        const duplicate = prev.some(
          (item) =>
            item.status === 'Active' &&
            item.normalizedPhone === query.normalizedNumber &&
            item.callId === query.callId
        );
        return duplicate ? prev : [newRecord, ...prev];
      });
      return newRecord;
    },
    [agentName]
  );

  const registerOutboundCall = useCallback(
    (input: RegisterOutboundCallInput): CallLogRecord => {
      const newRecord = createOutboundCallRecord(input, agentName);
      setActiveCall(newRecord);
      setCallLogs((prev) => [newRecord, ...prev]);
      return newRecord;
    },
    [agentName]
  );

  const attachCustomerToActiveCall = useCallback(
    (customerId: string, customerName: string, matchedContactName?: string) => {
      setActiveCall((prev) =>
        prev ? { ...prev, customerId, customerName, matchedContactName } : null
      );
      setCallLogs((prev) =>
        prev.map((log, idx) =>
          idx === 0 && log.status === 'Active'
            ? { ...log, customerId, customerName, matchedContactName }
            : log
        )
      );
    },
    []
  );

  const completeActiveCall = useCallback(
    (summary: string) => {
      if (!activeCall) return;
      const defaultSummary =
        activeCall.direction === 'outbound'
          ? 'โทรออกผ่าน PABX WebPhone (Click-to-Call) เรียบร้อย'
          : 'รับสายผ่าน 3CX Screen-Pop เรียบร้อย';
      const cleanSummary = summary.trim() || defaultSummary;
      const elapsed = activeCall.startedAtMs
        ? formatElapsedDuration(activeCall.startedAtMs)
        : '02:15';

      setCallLogs((prev) =>
        prev.map((log) =>
          log.id === activeCall.id
            ? { ...log, status: 'Completed', summary: cleanSummary, durationFormatted: elapsed }
            : log
        )
      );
      if (activeCall.customerId) {
        addTimelineEvent(
          buildCallTimelineEvent(activeCall, activeCall.customerId, cleanSummary, agentName)
        );
      }
      setActiveCall(null);
      liveAssistState.resetLiveAssist();
    },
    [activeCall, addTimelineEvent, agentName, liveAssistState]
  );

  const dismissActiveCall = useCallback(() => {
    if (!activeCall) return;
    const elapsed = activeCall.startedAtMs
      ? formatElapsedDuration(activeCall.startedAtMs)
      : '01:05';
    setCallLogs((prev) =>
      prev.map((log) =>
        log.id === activeCall.id && log.status === 'Active'
          ? { ...log, status: 'Completed', durationFormatted: elapsed }
          : log
      )
    );
    setActiveCall(null);
    liveAssistState.resetLiveAssist();
  }, [activeCall, liveAssistState]);

  const addAnalyzedCallLog = useCallback(
    (record: CallLogRecord) => {
      setCallLogs((prev) => [record, ...prev]);
      if (record.customerId && record.aiAnalysis) {
        addTimelineEvent(
          buildCallTimelineEvent(record, record.customerId, record.aiAnalysis.summary, record.agentName)
        );
      }
    },
    [addTimelineEvent]
  );

  const saveCallAiAnalysis = useCallback(
    (callLogId: string, analysis: CallAiAnalysis, transcript?: CallTranscriptTurn[]) => {
      let targetLog: CallLogRecord | undefined;
      setCallLogs((prev) =>
        prev.map((log) => {
          if (log.id !== callLogId) return log;
          const updated: CallLogRecord = {
            ...log,
            summary: analysis.summary,
            transcript: transcript ?? log.transcript,
            aiAnalysis: analysis,
          };
          targetLog = updated;
          return updated;
        })
      );
      if (targetLog?.customerId) {
        addTimelineEvent(
          buildCallTimelineEvent(targetLog, targetLog.customerId, analysis.summary, targetLog.agentName)
        );
      }
    },
    [addTimelineEvent]
  );

  const markCallHodReviewed = useCallback(
    (callLogId: string, reviewerName: string, note?: string) => {
      setCallLogs((prev) =>
        prev.map((log) =>
          log.id === callLogId && log.aiAnalysis
            ? {
                ...log,
                aiAnalysis: {
                  ...log.aiAnalysis,
                  hodReview: {
                    reviewed: true,
                    reviewerName,
                    reviewedAt: new Date().toISOString(),
                    note: note?.trim() || 'ตรวจสอบแล้วโดย HOD',
                  },
                },
              }
            : log
        )
      );
    },
    []
  );

  return (
    <TelephonyContext.Provider
      value={{
        callLogs,
        activeCall,
        registerScreenPopCall,
        registerOutboundCall,
        attachCustomerToActiveCall,
        completeActiveCall,
        dismissActiveCall,
        addAnalyzedCallLog,
        saveCallAiAnalysis,
        markCallHodReviewed,
        ...liveAssistState,
      }}
    >
      {children}
    </TelephonyContext.Provider>
  );
};

export const useTelephony = (): TelephonyContextType => {
  const ctx = useContext(TelephonyContext);
  if (!ctx) throw new Error('useTelephony must be used within a TelephonyProvider');
  return ctx;
};
