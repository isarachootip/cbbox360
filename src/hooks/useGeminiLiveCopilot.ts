/**
 * useGeminiLiveCopilot.ts — Manages the Gemini Live API real-time voice/text session,
 * PTT/AUTO mic modes, live transcriptions, audio playback queue, and 10:00 countdown timer.
 */
import { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, Modality, type LiveServerMessage, type Session } from '@google/genai';
import { CopilotMicMode, CopilotVoiceInputMode, CopilotVoiceStatus } from '../types/copilot';
import { requestCopilotVoiceSession, sendCopilotVoiceUsage } from '../services/copilotApi';
import { PcmPlaybackQueue } from '../utils/pcmAudio';
import { startMicCapture, type MicCaptureController } from '../utils/micCapture';
import { useCopilotTranscripts } from './useCopilotTranscripts';

export const useGeminiLiveCopilot = (currentPath: string) => {
  const [status, setStatus] = useState<CopilotVoiceStatus>('idle');
  const [micMode, setMicMode] = useState<CopilotMicMode>('PTT');
  const [inputMode, setInputMode] = useState<CopilotVoiceInputMode>('speak');
  const [isPttPressed, setIsPttPressed] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(600);
  const [errorText, setErrorText] = useState<string | null>(null);

  const { messages, appendMessage, upsertStreamingTranscript, finalizeStreaming } =
    useCopilotTranscripts();

  const sessionRef = useRef<Session | null>(null);
  const micRef = useRef<MicCaptureController | null>(null);
  const playbackRef = useRef<PcmPlaybackQueue | null>(null);
  const startedAtRef = useRef<number>(0);
  const turnsRef = useRef<number>(0);
  const micModeRef = useRef<CopilotMicMode>(micMode);
  const pttRef = useRef<boolean>(isPttPressed);
  const statusRef = useRef<CopilotVoiceStatus>(status);

  useEffect(() => { micModeRef.current = micMode; }, [micMode]);
  useEffect(() => { pttRef.current = isPttPressed; }, [isPttPressed]);
  useEffect(() => { statusRef.current = status; }, [status]);

  const cleanupResources = useCallback((endReason?: string) => {
    if (startedAtRef.current > 0 && endReason) {
      const durationSeconds = Math.round((Date.now() - startedAtRef.current) / 1000);
      sendCopilotVoiceUsage({ durationSeconds, turns: turnsRef.current, endReason });
      startedAtRef.current = 0;
    }
    micRef.current?.stop();
    micRef.current = null;
    playbackRef.current?.close();
    playbackRef.current = null;
    try { sessionRef.current?.close(); } catch { /* ignore */ }
    sessionRef.current = null;
    setIsPttPressed(false);
    setAudioLevel(0);
  }, []);

  const endCall = useCallback((reason = 'hangup') => {
    cleanupResources(reason);
    finalizeStreaming();
    setStatus('idle');
    appendMessage('system', 'วางสายเรียบร้อยแล้วครับ');
  }, [appendMessage, cleanupResources, finalizeStreaming]);

  useEffect(() => {
    if (status !== 'listening' && status !== 'speaking') return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((sec) => {
        if (sec <= 1) {
          endCall('timeout');
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status, endCall]);

  useEffect(() => () => cleanupResources('unmount'), [cleanupResources]);

  const handleServerMessage = useCallback((msg: LiveServerMessage) => {
    const sc = msg.serverContent;
    if (!sc) return;
    if (sc.interrupted) playbackRef.current?.interrupt();
    if (sc.inputTranscription?.text) upsertStreamingTranscript('user', sc.inputTranscription.text);
    if (sc.outputTranscription?.text) upsertStreamingTranscript('assistant', sc.outputTranscription.text);
    for (const part of sc.modelTurn?.parts || []) {
      if (part.inlineData?.data && (!part.inlineData.mimeType || part.inlineData.mimeType.startsWith('audio/'))) {
        playbackRef.current?.enqueueBase64Pcm(part.inlineData.data);
      }
    }
    if (sc.turnComplete) {
      turnsRef.current += 1;
      finalizeStreaming();
    }
  }, [finalizeStreaming, upsertStreamingTranscript]);

  const startCall = useCallback(async (withMic = true): Promise<boolean> => {
    if (statusRef.current === 'connecting' || statusRef.current === 'listening' || statusRef.current === 'speaking') {
      return true;
    }
    setErrorText(null);
    setStatus('connecting');

    // Create & unlock AudioContext synchronously inside the user gesture before awaiting network
    if (!playbackRef.current) {
      playbackRef.current = new PcmPlaybackQueue((speaking) => {
        setStatus((curr) => (curr === 'idle' || curr === 'error' ? curr : speaking ? 'speaking' : 'listening'));
      });
    }
    playbackRef.current.unlock();

    const tokenRes = await requestCopilotVoiceSession(currentPath);
    if (!tokenRes.ok) {
      const friendly =
        tokenRes.reason === 'GEMINI_API_KEY_NOT_CONFIGURED'
          ? 'ยังไม่ได้ตั้งค่า Gemini API Key (ไปที่ ตั้งค่า > Bot & AI)'
          : `เชื่อมต่อสายคุยเสียงไม่ได้ (${tokenRes.reason})`;
      setErrorText(friendly);
      setStatus('error');
      appendMessage('system', friendly);
      return false;
    }

    try {
      const { token, model, apiVersion, sessionLimitSeconds } = tokenRes.data;
      setRemainingSeconds(sessionLimitSeconds);

      const ai = new GoogleGenAI({ apiKey: token, httpOptions: { apiVersion } });
      const session = await ai.live.connect({
        model,
        config: { responseModalities: [Modality.AUDIO] },
        callbacks: {
          onmessage: handleServerMessage,
          onerror: () => {
            setErrorText('การเชื่อมต่อเสียงขัดข้อง กรุณาลองใหม่อีกครั้ง');
            setStatus('error');
          },
          onclose: () => {
            if (statusRef.current !== 'idle') {
              cleanupResources('closed');
              setStatus('idle');
            }
          },
        },
      });

      sessionRef.current = session;
      startedAtRef.current = Date.now();
      turnsRef.current = 0;

      if (withMic && typeof navigator.mediaDevices?.getUserMedia === 'function') {
        try {
          micRef.current = await startMicCapture({
            shouldTransmit: () => micModeRef.current === 'AUTO' || pttRef.current,
            onAudioLevel: setAudioLevel,
            onPcmChunk: (data) => {
              sessionRef.current?.sendRealtimeInput({ audio: { data, mimeType: 'audio/pcm;rate=16000' } });
            },
          });
        } catch {
          appendMessage('system', 'ไม่ได้รับสิทธิ์ไมโครโฟน สามารถสลับเป็นโหมด "พิมพ์" เพื่อคุยในสายได้ครับ');
        }
      }

      setStatus('listening');
      appendMessage('system', 'เชื่อมต่อสายคุยสดกับ CB360 Copilot แล้ว พูดหรือพิมพ์ถามงานได้เลยครับ');
      if (withMic) {
        session.sendClientContent({
          turns: [{ role: 'user', parts: [{ text: 'เริ่มสายคุยเสียงแล้ว ทักทายผู้ใช้งานด้วยเสียงสั้นๆ 1 ประโยคครับ' }] }],
          turnComplete: true,
        });
      }
      return true;
    } catch (err) {
      cleanupResources('connect_error');
      setErrorText(`ไม่สามารถเริ่มสายคุยสดได้ (${err instanceof Error ? err.message : 'LIVE_CONNECT_FAILED'})`);
      setStatus('error');
      return false;
    }
  }, [appendMessage, cleanupResources, currentPath, handleServerMessage]);

  const sendTextInCall = useCallback(async (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;
    if (!sessionRef.current && !(await startCall(false))) return;
    playbackRef.current?.interrupt();
    appendMessage('user', text);
    sessionRef.current?.sendClientContent({
      turns: [{ role: 'user', parts: [{ text }] }],
      turnComplete: true,
    });
  }, [appendMessage, startCall]);

  const setPttActive = useCallback((active: boolean) => {
    const wasActive = pttRef.current;
    pttRef.current = active;
    setIsPttPressed(active);
    if (active) {
      playbackRef.current?.unlock();
      playbackRef.current?.interrupt();
    } else if (wasActive && micModeRef.current === 'PTT') {
      // Signal end-of-speech to Gemini Live VAD immediately upon PTT release
      sessionRef.current?.sendRealtimeInput({ audioStreamEnd: true });
    }
  }, []);

  const reconnect = useCallback(async () => {
    cleanupResources('reconnect');
    setStatus('idle');
    await startCall(true);
  }, [cleanupResources, startCall]);

  return {
    status,
    isLive: status === 'connecting' || status === 'listening' || status === 'speaking',
    micMode,
    setMicMode,
    inputMode,
    setInputMode,
    isPttPressed,
    setPttActive,
    audioLevel,
    remainingSeconds,
    messages,
    errorText,
    startCall,
    endCall,
    reconnect,
    sendTextInCall,
  };
};
