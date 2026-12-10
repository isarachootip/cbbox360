/**
 * copilot.ts — Strict types and Zod schemas for the CB360 Floating AI Copilot
 * (Dual-mode: Gemini Live Voice + Text Chat).
 */
import { z } from 'zod';

export type CopilotTab = 'voice' | 'chat';
export type CopilotMicMode = 'PTT' | 'AUTO';
export type CopilotVoiceInputMode = 'speak' | 'type';
export type CopilotVoiceStatus = 'idle' | 'connecting' | 'listening' | 'speaking' | 'error';

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: string;
  citations?: Array<{ title: string; snippet: string }>;
  isStreaming?: boolean;
}

export const copilotVoiceSessionSchema = z.object({
  ok: z.literal(true),
  token: z.string().min(1),
  model: z.string().min(1),
  apiVersion: z.enum(['v1alpha', 'v1beta']).default('v1alpha'),
  systemInstruction: z.string(),
  voiceName: z.string().default('Aoede'),
  sessionLimitSeconds: z.number().int().positive().default(600),
});

export type CopilotVoiceSessionResponse = z.infer<typeof copilotVoiceSessionSchema>;

export const copilotCitationSchema = z.object({
  title: z.string(),
  snippet: z.string(),
});

export const copilotChatResponseSchema = z.object({
  ok: z.literal(true),
  replyText: z.string(),
  route: z.string().optional(),
  citations: z.array(copilotCitationSchema).default([]),
});

export type CopilotChatResponse = z.infer<typeof copilotChatResponseSchema>;

export interface CopilotQuickReply {
  label: string;
  prompt: string;
}

export const COPILOT_QUICK_REPLIES: CopilotQuickReply[] = [
  { label: 'สรุปภาพรวมงานวันนี้', prompt: 'ช่วยสรุปแนวทางการเช็คงานและเคสสำคัญวันนี้ใน CB360 หน่อย' },
  { label: 'วิธีสร้างเคสบริการ', prompt: 'ขั้นตอนการเปิดเคสบริการ (Service Case) และการติดตาม SLA ใน CB360 ทำอย่างไร?' },
  { label: 'ค้นหาข้อมูลลูกค้า', prompt: 'วิธีค้นหาข้อมูลลูกค้า 360 และดูประวัติการติดต่อใน CB360 ทำอย่างไร?' },
  { label: 'เช็คคู่มือ KB', prompt: 'มีข้อมูลอะไรบ้างในฐานความรู้ (Knowledge Base) ของบริษัทตอนนี้?' },
];
