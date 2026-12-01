import { z } from 'zod';
import type {
  CallTranscriptTurn,
  CallTransferResult,
  HospitalSiteId,
  LiveAssistResult,
} from '../types';
import { getHospitalSiteLabel } from '../domain/telephony/callQaEngine';
import { buildLocalLiveAssist } from '../domain/telephony/realtimeSentimentEngine';

const serverLiveAssistSchema = z.object({
  emotion: z.enum(['angry', 'stressed', 'anxious', 'neutral', 'positive']).optional(),
  shouldAlertSupervisor: z.boolean().optional(),
  alertReason: z.string().optional(),
  suggestedReplies: z.array(
    z.object({
      label: z.string(),
      text: z.string(),
    })
  ),
  source: z.literal('gemini').optional(),
});

export interface RequestLiveAssistInput {
  utterance: string;
  siteId?: HospitalSiteId;
  callerName?: string;
  recentTurns?: CallTranscriptTurn[];
}

export const requestLiveCallAssist = async (
  input: RequestLiveAssistInput
): Promise<LiveAssistResult> => {
  const local = buildLocalLiveAssist(input.utterance, input.siteId);

  try {
    const res = await fetch('/api/voice-ai/live-assist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        utterance: input.utterance,
        siteLabel: getHospitalSiteLabel(input.siteId),
        callerName: input.callerName,
        recentTurns: input.recentTurns ?? [],
      }),
    });

    if (res.ok) {
      const json: unknown = await res.json();
      const parsed = serverLiveAssistSchema.safeParse(json);
      if (parsed.success && parsed.data.suggestedReplies.length > 0) {
        return {
          ...local,
          sentiment: {
            ...local.sentiment,
            emotion: parsed.data.emotion ?? local.sentiment.emotion,
            shouldAlertSupervisor:
              parsed.data.shouldAlertSupervisor ?? local.sentiment.shouldAlertSupervisor,
            alertReason: parsed.data.alertReason || local.sentiment.alertReason,
          },
          suggestedReplies: parsed.data.suggestedReplies,
          source: 'gemini',
        };
      }
    }
  } catch {
    // Graceful fallback in offline / pure Vite dev mode
  }

  return local;
};

export const requestCallTransfer = async (input: {
  callId?: string;
  targetName: string;
  targetExt: string;
}): Promise<CallTransferResult> => {
  try {
    const res = await fetch('/api/voice-ai/transfer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(input),
    });
    if (res.ok) {
      const data = (await res.json()) as CallTransferResult;
      if (data.success) return data;
    }
  } catch {
    // Offline graceful fallback
  }

  return {
    success: true,
    targetName: input.targetName,
    targetExt: input.targetExt,
    transferredAt: new Date().toISOString(),
    mode: 'simulated',
  };
};
