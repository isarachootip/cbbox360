import { describe, it, expect } from 'vitest';
import type { ChatMessage } from '../../types';
import { buildAutoReplyHistory } from './chatHistoryMapper';

const msg = (id: string, sender: ChatMessage['sender'], text: string, extra: Partial<ChatMessage> = {}): ChatMessage => ({
  id,
  sender,
  text,
  time: '10:00',
  ...extra,
});

describe('buildAutoReplyHistory', () => {
  it('splits the latest customer message from prior turns and maps roles', () => {
    const result = buildAutoReplyHistory([
      msg('1', 'customer', 'สวัสดีค่ะ'),
      msg('2', 'agent', 'สวัสดีค่ะ ยินดีให้บริการ'),
      msg('3', 'customer', 'พัสดุถึงเมื่อไร'),
    ]);
    expect(result).toEqual({
      message: 'พัสดุถึงเมื่อไร',
      history: [
        { role: 'user', text: 'สวัสดีค่ะ' },
        { role: 'assistant', text: 'สวัสดีค่ะ ยินดีให้บริการ' },
      ],
    });
  });

  it('excludes private notes, tasks, system/note messages and empty texts', () => {
    const result = buildAutoReplyHistory([
      msg('1', 'customer', 'ถามหน่อยครับ'),
      msg('2', 'note', 'internal'),
      msg('3', 'agent', 'โน้ตภายใน', { isPrivateNote: true }),
      msg('4', 'system', 'assigned'),
      msg('5', 'agent', '   '),
      msg('6', 'customer', 'ยังรออยู่ครับ'),
    ]);
    expect(result?.history).toEqual([{ role: 'user', text: 'ถามหน่อยครับ' }]);
    expect(result?.message).toBe('ยังรออยู่ครับ');
  });

  it('returns null when the last relevant message is not from the customer', () => {
    expect(buildAutoReplyHistory([msg('1', 'customer', 'hi'), msg('2', 'agent', 'hello')])).toBeNull();
    expect(buildAutoReplyHistory([])).toBeNull();
  });

  it('keeps at most the last 20 prior turns', () => {
    const many = Array.from({ length: 30 }, (_, i) => msg(String(i), i % 2 ? 'agent' : 'customer', `m${i}`));
    many.push(msg('last', 'customer', 'ล่าสุด'));
    const result = buildAutoReplyHistory(many);
    expect(result?.history).toHaveLength(20);
    expect(result?.history[19].text).toBe('m29');
  });
});
