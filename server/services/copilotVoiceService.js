/**
 * copilotVoiceService.js — Mints short-lived Gemini Live ephemeral tokens on the server
 * so the master GEMINI_API_KEY never leaves the backend, and logs voice session telemetry.
 */
import { GoogleGenAI } from '@google/genai';
import { getBotSettings } from './botSettingsStore.js';
import { env } from '../config/env.js';
import { buildCopilotSystemInstruction } from './copilotContextService.js';

export const DEFAULT_LIVE_MODEL =
  process.env.GEMINI_LIVE_MODEL || 'gemini-2.5-flash-native-audio-preview-12-2025';
export const DEFAULT_VOICE_NAME = process.env.GEMINI_LIVE_VOICE || 'Aoede';
export const SESSION_LIMIT_SECONDS = 600;

const usageLog = [];
const MAX_USAGE_LOG = 200;

export const resolveGeminiKey = () =>
  String(getBotSettings()?.geminiApiKey || process.env.GEMINI_API_KEY || env.GEMINI_API_KEY || '').trim();

export const createCopilotVoiceSession = async ({
  actor = {},
  currentPath = '',
  clientFactory = (apiKey) => new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1alpha' } }),
} = {}) => {
  const apiKey = resolveGeminiKey();
  if (!apiKey) {
    return { ok: false, reason: 'GEMINI_API_KEY_NOT_CONFIGURED' };
  }

  const settings = getBotSettings() || {};
  const companyProfile = settings.companyProfile || { companyName: settings.companyName || 'CusBox360' };
  const knowledgeItems = Array.isArray(settings.knowledgeItems) ? settings.knowledgeItems : [];

  const systemInstruction = buildCopilotSystemInstruction({
    companyProfile,
    knowledgeItems,
    actor,
    currentPath,
    mode: 'voice',
  });

  const model = DEFAULT_LIVE_MODEL;
  const nowMs = Date.now();
  const expireTime = new Date(nowMs + 30 * 60 * 1000).toISOString();
  const newSessionExpireTime = new Date(nowMs + 2 * 60 * 1000).toISOString();

  try {
    const ai = clientFactory(apiKey);
    const tokenRes = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
        liveConnectConstraints: {
          model,
          config: {
            responseModalities: ['AUDIO'],
            temperature: 0.4,
            systemInstruction,
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: DEFAULT_VOICE_NAME },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          },
        },
        httpOptions: { apiVersion: 'v1alpha' },
      },
    });

    if (!tokenRes?.name) {
      return { ok: false, reason: 'EPHEMERAL_TOKEN_FAILED' };
    }

    return {
      ok: true,
      token: tokenRes.name,
      model,
      apiVersion: 'v1alpha',
      systemInstruction,
      voiceName: DEFAULT_VOICE_NAME,
      sessionLimitSeconds: SESSION_LIMIT_SECONDS,
    };
  } catch (err) {
    console.error('[CopilotVoice] Failed to create ephemeral token:', err?.message || err);
    return { ok: false, reason: 'LIVE_SESSION_UNAVAILABLE' };
  }
};

export const recordCopilotVoiceUsage = ({
  actor = {},
  durationSeconds = 0,
  turns = 0,
  endReason = 'hangup',
} = {}) => {
  const entry = {
    username: String(actor?.username || 'unknown'),
    durationSeconds: Math.max(0, Math.round(Number(durationSeconds) || 0)),
    turns: Math.max(0, Math.round(Number(turns) || 0)),
    endReason: String(endReason || 'hangup').slice(0, 40),
    recordedAt: new Date().toISOString(),
  };
  usageLog.push(entry);
  if (usageLog.length > MAX_USAGE_LOG) usageLog.shift();
  return entry;
};

export const getCopilotVoiceUsageLog = () => [...usageLog];
