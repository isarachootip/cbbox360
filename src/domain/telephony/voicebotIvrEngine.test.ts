import { describe, expect, it } from 'vitest';
import {
  classifyVoicebotIntent,
  detectVoicebotLanguage,
  routeInboundVoicebotUtterance,
} from './voicebotIvrEngine';

describe('voicebotIvrEngine', () => {
  it('detects Thai, English, Russian, and Chinese caller languages', () => {
    expect(detectVoicebotLanguage('ขอนัดหมอศูนย์หัวใจครับ')).toBe('th');
    expect(detectVoicebotLanguage('I want to book a doctor appointment')).toBe('en');
    expect(detectVoicebotLanguage('Мне нужна запись к кардиологу')).toBe('ru');
    expect(detectVoicebotLanguage('我想预约心脏科医生')).toBe('zh');
  });

  it('classifies appointment cancellation as automated self-service', () => {
    const decision = routeInboundVoicebotUtterance({
      spokenInput: 'ขอยกเลิกนัดหมายครับ',
      siteId: 'phuket_dibuk',
    });

    expect(decision.intent).toBe('cancel_appointment');
    expect(decision.action).toBe('self_service');
    expect(decision.selfServiceSummary).toBeDefined();
  });

  it('routes Siriroj orthopedics billing inquiry to Siriroj queue', () => {
    const decision = routeInboundVoicebotUtterance({
      spokenInput: 'สอบถามค่ารักษาผ่าตัดเข่ากับสิทธิประกันค่ะ',
      siteId: 'siriroj',
    });

    expect(decision.intent).toBe('billing_inquiry');
    expect(decision.action).toBe('route_queue');
    expect(decision.targetQueueExt).toBe('4201');
  });

  it('routes multilingual emergency calls directly to ER hotline', () => {
    expect(classifyVoicebotIntent('Emergency chest pain need ambulance')).toBe('emergency');

    const decision = routeInboundVoicebotUtterance({
      spokenInput: 'Emergency chest pain need ambulance',
      siteId: 'phuket_dibuk',
    });

    expect(decision.detectedLanguage).toBe('en');
    expect(decision.action).toBe('emergency_transfer');
    expect(decision.targetQueueExt).toBe('1911');
  });
});
