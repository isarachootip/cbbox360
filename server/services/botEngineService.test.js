import { describe, it, expect, vi, beforeEach } from 'vitest';
import { matchBotReply, getBotSettings, updateBotSettings } from './botEngineService.js';
import { aiGateway } from './aiGateway.js';

// Mock db.js query function
vi.mock('../../db.js', () => ({
  query: vi.fn().mockImplementation(async (sql) => {
    if (sql.includes('canned_responses')) {
      return { rows: [{ content: 'กรุณาโอนเงินเข้าบัญชี ธ.กสิกรไทย 123-4-56789-0' }] };
    }
    return { rows: [] };
  }),
}));

describe('Bot Engine Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    updateBotSettings({ isEnabled: true, geminiApiKey: '' });
  });

  it('should detect human handoff keyword and return handoff message', async () => {
    const result = await matchBotReply('ต้องการ ติดต่อเจ้าหน้าที่ ด่วนครับ', false, 'คุณสมชาย');
    expect(result).not.toBeNull();
    expect(result.type).toBe('handoff');
    expect(result.isHandoff).toBe(true);
    expect(result.replyText).toContain('ระบบได้ส่งเรื่องให้เจ้าหน้าที่');
  });

  it('should match keywords like เลขบัญชี or โอนเงิน', async () => {
    const result = await matchBotReply('ขอเลขบัญชีโอนเงินหน่อยครับ', false, 'คุณสมชาย');
    expect(result).not.toBeNull();
    expect(result.type).toBe('rule');
    expect(result.ruleName).toBe('แจ้งช่องทางชำระเงินและเลขบัญชี');
  });

  it('should answer via the AI gateway when no keyword matches and Gemini is configured', async () => {
    vi.spyOn(aiGateway, 'isConfigured').mockReturnValue(true);
    const respondSpy = vi.spyOn(aiGateway, 'respond').mockResolvedValueOnce({
      ok: true,
      data: {
        replyText: 'ขออภัยในความล่าช้าค่ะคุณออย แอดมินกำลังดูแลรายการให้อยู่นะคะ',
        fastPath: false,
        provider: 'gemini',
        latencyMs: 120,
      },
    });

    const result = await matchBotReply('ทำไมเงียบ', false, 'คุณออย', [
      { sender: 'customer', text: 'สวัสดีครับ' },
      { sender: 'agent', text: '' },
    ]);
    expect(result).not.toBeNull();
    expect(result.type).toBe('ai');
    expect(result.isAi).toBe(true);
    expect(result.replyText).toContain('ขออภัยในความล่าช้า');
    const payload = respondSpy.mock.calls[0][0];
    expect(payload.message).toBe('ทำไมเงียบ');
    expect(payload.customerContext).toEqual({ name: 'คุณออย' });
    expect(payload.history[0]).toEqual({ role: 'user', text: 'สวัสดีครับ' });
  });

  it('should fall back to the polite fallback when the AI gateway fails', async () => {
    vi.spyOn(aiGateway, 'isConfigured').mockReturnValue(true);
    vi.spyOn(aiGateway, 'respond').mockResolvedValueOnce({ ok: false, reason: 'GEMINI_TIMEOUT' });
    const daytimeDate = new Date('2026-10-07T10:00:00+07:00');

    const result = await matchBotReply('มีใครอยู่ไหมครับ', false, 'คุณออย', [], daytimeDate);
    expect(result.type).toBe('fallback');
    expect(result.replyText).toContain('เจ้าหน้าที่ฝ่ายบริการลูกค้าได้รับข้อความแล้ว');
  });

  it('should not call the AI gateway when Gemini is not configured', async () => {
    const respondSpy = vi.spyOn(aiGateway, 'respond');
    await matchBotReply('มีใครอยู่ไหมครับ', false, 'คุณออย');
    expect(respondSpy).not.toHaveBeenCalled();
  });

  it('should fallback to off-hours message when message sent at 00:39 AM without AI key', async () => {
    // 00:39 AM Thai time (outside 08:30-18:00)
    const midnightDate = new Date('2026-10-08T00:39:00+07:00');

    const result = await matchBotReply(
      'ทำไมเงียบ',
      false,
      'คุณออย',
      [],
      midnightDate
    );

    expect(result).not.toBeNull();
    expect(result.type).toBe('off_hours');
    expect(result.isOffHours).toBe(true);
    expect(result.replyText).toContain('ขณะนี้นอกเวลาทำการ');
  });

  it('should fallback to polite general fallback during daytime when no rule matches', async () => {
    // 10:00 AM Thai time (within business hours)
    const daytimeDate = new Date('2026-10-07T10:00:00+07:00');

    const result = await matchBotReply(
      'มีใครอยู่ไหมครับ',
      false,
      'คุณออย',
      [],
      daytimeDate
    );

    expect(result).not.toBeNull();
    expect(result.type).toBe('fallback');
    expect(result.replyText).toContain('เจ้าหน้าที่ฝ่ายบริการลูกค้าได้รับข้อความแล้ว');
  });

  it('should return null only when bot is explicitly disabled', async () => {
    updateBotSettings({ isEnabled: false });
    const result = await matchBotReply('ทำไมเงียบ', false, 'คุณออย');
    expect(result).toBeNull();
  });
});
