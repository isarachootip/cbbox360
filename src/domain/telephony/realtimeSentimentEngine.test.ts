import { describe, expect, it } from 'vitest';
import {
  analyzeLiveUtteranceSentiment,
  buildLocalLiveAssist,
} from './realtimeSentimentEngine';

describe('realtimeSentimentEngine', () => {
  it('detects angry sentiment and triggers immediate supervisor alert', () => {
    const result = analyzeLiveUtteranceSentiment(
      'รอนานมากแล้วนะครับ ไม่พอใจมาก อยากคุยกับหัวหน้าแผนก จะร้องเรียน!'
    );

    expect(result.emotion).toBe('angry');
    expect(result.shouldAlertSupervisor).toBe(true);
    expect(result.matchedTriggers.length).toBeGreaterThan(0);
    expect(result.alertReason).toContain('ร้องเรียน');
  });

  it('detects stressed/urgent caller and triggers supervisor alert', () => {
    const result = analyzeLiveUtteranceSentiment('แน่นหน้าอก ปวดมาก ด่วนมากครับ');

    expect(result.emotion).toBe('stressed');
    expect(result.shouldAlertSupervisor).toBe(true);
  });

  it('detects anxious caller without triggering high-severity supervisor alert', () => {
    const result = analyzeLiveUtteranceSentiment('กังวลเรื่องค่ารักษา กลัวเกินวงเงินประกันค่ะ');

    expect(result.emotion).toBe('anxious');
    expect(result.shouldAlertSupervisor).toBe(false);
  });

  it('matches relevant doctors and insurance coverage for Siriroj orthopedics inquiry', () => {
    const assist = buildLocalLiveAssist(
      'สอบถามผ่าตัดเข่ากับ พญ.สุกัญญา ใช้ประกันสุขภาพ Bupa ได้ไหมคะ',
      'siriroj'
    );

    expect(assist.matchedDoctors.some((d) => d.name.includes('สุกัญญา'))).toBe(true);
    expect(assist.matchedCoverage.some((c) => c.id === 'cov-private-ins')).toBe(true);
    expect(assist.suggestedReplies.length).toBeGreaterThan(0);
  });
});
