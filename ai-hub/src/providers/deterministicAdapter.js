/**
 * Deterministic Local Fallback Adapter — zero external network calls.
 * Used when no Cloud/Local LLM credentials are configured or during deterministic tests.
 */

const estimateTokens = (text = '') => Math.max(1, Math.ceil(String(text).length / 4));

export const createDeterministicAdapter = () => {
  const generate = async ({ systemPrompt, messages, packName, customerName }) => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.text || '';
    const greeting = customerName ? `สวัสดีค่ะคุณ${customerName}` : 'สวัสดีค่ะ';
    const domainLabel = packName || 'AI Hub Assistant';
    const text = `${greeting} (${domainLabel}) รับทราบคำขอเรื่อง "${lastUser.slice(
      0,
      80
    )}" แล้วค่ะ หากต้องการรายละเอียดเพิ่มเติมหรือให้เจ้าหน้าที่ดูแลต่อ แจ้งข้อมูลเพิ่มเติมได้เลยนะคะ`;

    const promptTokens = estimateTokens(`${systemPrompt}\n${lastUser}`);
    const completionTokens = estimateTokens(text);

    return {
      text,
      provider: 'deterministic',
      model: 'ai-hub-local-fallback-v1',
      usage: {
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens,
      },
    };
  };

  const stream = async ({ systemPrompt, messages, packName, customerName, onChunk }) => {
    const result = await generate({ systemPrompt, messages, packName, customerName });
    const chunks = result.text.match(/.{1,32}/gs) || [result.text];
    for (const chunk of chunks) {
      if (typeof onChunk === 'function') onChunk(chunk);
    }
    return result;
  };

  return {
    id: 'deterministic',
    mode: 'offline_fallback',
    isConfigured: () => true,
    model: 'ai-hub-local-fallback-v1',
    generate,
    stream,
  };
};
