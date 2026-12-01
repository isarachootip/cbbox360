import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HOSPITAL_QA_RUBRIC,
  calculateQaScore,
  computeCallQaDashboardStats,
  evaluateCallRisk,
  finalizeCallAiAnalysis,
} from './callQaEngine';
import type { CallLogRecord, CallQaCriterionResult } from '../../types';

const buildCriteria = (overrides: Partial<Record<string, boolean>> = {}): CallQaCriterionResult[] =>
  DEFAULT_HOSPITAL_QA_RUBRIC.map((item) => ({
    key: item.key,
    label: item.label,
    weight: item.weight,
    critical: item.critical,
    passed: overrides[item.key] ?? true,
    evidence: 'หลักฐานทดสอบ',
  }));

describe('callQaEngine', () => {
  it('calculates weighted QA score accurately', () => {
    expect(calculateQaScore(buildCriteria())).toBe(100);
    // Failing greeting (15) + closing (10) => 75
    expect(calculateQaScore(buildCriteria({ greeting: false, closing_and_followup: false }))).toBe(75);
    expect(calculateQaScore([])).toBe(0);
  });

  it('flags call as high risk when a critical criterion fails even if score >= 65', () => {
    const criteria = buildCriteria({ identity_verification: false });
    const score = calculateQaScore(criteria); // 75
    const result = evaluateCallRisk(score, 'neutral', criteria);

    expect(score).toBe(75);
    expect(result.riskLevel).toBe('high');
    expect(result.riskReasons.some((r) => r.includes('การยืนยันตัวตนผู้ป่วย'))).toBe(true);
  });

  it('flags call as high risk when caller sentiment is angry', () => {
    const criteria = buildCriteria();
    const result = evaluateCallRisk(100, 'angry', criteria);

    expect(result.riskLevel).toBe('high');
    expect(result.riskReasons.some((r) => r.includes('โกรธ'))).toBe(true);
  });

  it('flags call as medium risk when sentiment is negative and score is passing', () => {
    const criteria = buildCriteria();
    const result = evaluateCallRisk(90, 'negative', criteria);

    expect(result.riskLevel).toBe('medium');
  });

  it('computes HOD QA dashboard KPIs excluding missed calls', () => {
    const lowAnalysis = finalizeCallAiAnalysis({
      summary: 'นัดหมอเรียบร้อย',
      sentiment: 'positive',
      checklist: { appointmentNeeded: true, followUpItems: [] },
      qaCriteria: buildCriteria(),
      analyzedAt: '2026-12-01T10:00:00Z',
      source: 'local',
    });

    const highAnalysis = finalizeCallAiAnalysis({
      summary: 'ลูกค้าร้องเรียนรอนาน',
      sentiment: 'angry',
      checklist: { appointmentNeeded: false, followUpItems: ['HOD โทรกลับ'] },
      qaCriteria: buildCriteria({ identity_verification: false, empathy_and_tone: false }),
      analyzedAt: '2026-12-01T10:15:00Z',
      source: 'local',
    });

    const logs: CallLogRecord[] = [
      {
        id: '1',
        phone: '081-111-1111',
        normalizedPhone: '0811111111',
        direction: 'inbound',
        status: 'Completed',
        durationFormatted: '03:10',
        timestamp: '10:00',
        agentName: 'วิภา ส.',
        siteId: 'phuket_dibuk',
        aiAnalysis: lowAnalysis,
      },
      {
        id: '2',
        phone: '082-222-2222',
        normalizedPhone: '0822222222',
        direction: 'inbound',
        status: 'Completed',
        durationFormatted: '05:20',
        timestamp: '10:15',
        agentName: 'ธนพล ก.',
        siteId: 'siriroj',
        aiAnalysis: highAnalysis,
      },
      {
        id: '3',
        phone: '083-333-3333',
        normalizedPhone: '0833333333',
        direction: 'inbound',
        status: 'Missed',
        durationFormatted: '00:00',
        timestamp: '10:20',
        agentName: 'วิภา ส.',
      },
    ];

    const stats = computeCallQaDashboardStats(logs);
    expect(stats.totalCalls).toBe(2);
    expect(stats.analyzedCalls).toBe(2);
    expect(stats.coveragePercent).toBe(100);
    expect(stats.highRiskCount).toBe(1);
    expect(stats.pendingHodReviewCount).toBe(1);
    expect(stats.averageQaScore).toBe(Math.round((100 + 55) / 2));
  });
});
