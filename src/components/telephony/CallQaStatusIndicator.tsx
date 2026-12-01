import React from 'react';
import type { CallQaRiskLevel, CallSentiment } from '../../types';

const RISK_STYLE: Record<CallQaRiskLevel, { dot: string; text: string; label: string }> = {
  high: { dot: 'bg-rose-500', text: 'text-rose-600', label: 'ความเสี่ยงสูง (High Risk)' },
  medium: { dot: 'bg-amber-500', text: 'text-amber-600', label: 'เฝ้าระวัง (Medium)' },
  low: { dot: 'bg-emerald-500', text: 'text-emerald-600', label: 'ปกติ (Pass)' },
};

const SENTIMENT_STYLE: Record<CallSentiment, { dot: string; text: string; label: string }> = {
  angry: { dot: 'bg-rose-500', text: 'text-rose-600', label: 'โกรธ / ร้องเรียน' },
  negative: { dot: 'bg-amber-500', text: 'text-amber-600', label: 'กังวล / ไม่พอใจ' },
  neutral: { dot: 'bg-blue-500', text: 'text-blue-600', label: 'ปกติ' },
  positive: { dot: 'bg-emerald-500', text: 'text-emerald-600', label: 'พึงพอใจ' },
};

export const CallRiskBadge: React.FC<{ riskLevel: CallQaRiskLevel; compact?: boolean }> = ({
  riskLevel,
  compact = false,
}) => {
  const cfg = RISK_STYLE[riskLevel];
  const text = compact
    ? riskLevel === 'high'
      ? 'High Risk'
      : riskLevel === 'medium'
      ? 'Medium'
      : 'Pass'
    : cfg.label;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      <span>{text}</span>
    </span>
  );
};

export const CallSentimentBadge: React.FC<{ sentiment: CallSentiment }> = ({ sentiment }) => {
  const cfg = SENTIMENT_STYLE[sentiment];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      <span>{cfg.label}</span>
    </span>
  );
};
