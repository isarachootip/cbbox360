import { useState, useCallback } from 'react';
import type {
  CallLogRecord,
  CallTranscriptTurn,
  HospitalSiteId,
  LiveAssistResult,
  SupervisorEscalationAlert,
} from '../types';
import { requestLiveCallAssist } from '../services/voiceAssistApi';

export interface LiveCallAssistState {
  liveTranscript: CallTranscriptTurn[];
  liveAssist: LiveAssistResult | null;
  isAssistOpen: boolean;
  isAnalyzingLive: boolean;
  supervisorAlerts: SupervisorEscalationAlert[];
  setIsAssistOpen: (open: boolean) => void;
  pushLiveUtterance: (
    call: CallLogRecord,
    speaker: 'caller' | 'agent',
    text: string,
    siteId?: HospitalSiteId
  ) => Promise<LiveAssistResult | null>;
  acknowledgeSupervisorAlert: (alertId: string, reviewerName: string) => void;
  resetLiveAssist: () => void;
}

export const useLiveCallAssist = (): LiveCallAssistState => {
  const [liveTranscript, setLiveTranscript] = useState<CallTranscriptTurn[]>([]);
  const [liveAssist, setLiveAssist] = useState<LiveAssistResult | null>(null);
  const [isAssistOpen, setIsAssistOpen] = useState(false);
  const [isAnalyzingLive, setIsAnalyzingLive] = useState(false);
  const [supervisorAlerts, setSupervisorAlerts] = useState<SupervisorEscalationAlert[]>([]);

  const pushLiveUtterance = useCallback(
    async (
      call: CallLogRecord,
      speaker: 'caller' | 'agent',
      text: string,
      siteId?: HospitalSiteId
    ): Promise<LiveAssistResult | null> => {
      const clean = text.trim();
      if (!clean) return null;

      const now = new Date();
      const timestamp = `${now.getMinutes().toString().padStart(2, '0')}:${now
        .getSeconds()
        .toString()
        .padStart(2, '0')}`;
      const turn: CallTranscriptTurn = { speaker, text: clean, timestamp };

      const updatedTurns = [...liveTranscript, turn];
      setLiveTranscript(updatedTurns);

      if (speaker !== 'caller') return null;

      setIsAnalyzingLive(true);
      try {
        const result = await requestLiveCallAssist({
          utterance: clean,
          siteId: siteId ?? call.siteId ?? 'phuket_dibuk',
          callerName: call.customerName,
          recentTurns: updatedTurns,
        });
        setLiveAssist(result);

        if (result.sentiment.shouldAlertSupervisor) {
          const alert: SupervisorEscalationAlert = {
            id: `alert-${Date.now()}`,
            callLogId: call.id,
            callerPhone: call.phone,
            callerName: call.customerName,
            agentName: call.agentName,
            siteId: siteId ?? call.siteId ?? 'phuket_dibuk',
            emotion: result.sentiment.emotion,
            reason: result.sentiment.alertReason || 'ตรวจพบสายที่มีความเสี่ยงสูงระหว่างสนทนา',
            latestUtterance: clean,
            createdAt: new Date().toISOString(),
            acknowledged: false,
          };
          setSupervisorAlerts((prev) => [alert, ...prev.filter((a) => a.callLogId !== call.id)]);
        }

        return result;
      } finally {
        setIsAnalyzingLive(false);
      }
    },
    [liveTranscript]
  );

  const acknowledgeSupervisorAlert = useCallback((alertId: string, reviewerName: string) => {
    setSupervisorAlerts((prev) =>
      prev.map((a) =>
        a.id === alertId ? { ...a, acknowledged: true, acknowledgedBy: reviewerName } : a
      )
    );
  }, []);

  const resetLiveAssist = useCallback(() => {
    setLiveTranscript([]);
    setLiveAssist(null);
    setIsAssistOpen(false);
  }, []);

  return {
    liveTranscript,
    liveAssist,
    isAssistOpen,
    isAnalyzingLive,
    supervisorAlerts,
    setIsAssistOpen,
    pushLiveUtterance,
    acknowledgeSupervisorAlert,
    resetLiveAssist,
  };
};
