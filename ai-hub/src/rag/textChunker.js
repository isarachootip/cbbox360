/**
 * Overlapping paragraph/sentence text chunker for Thai & English business documents.
 */

export const chunkText = (rawText, { chunkSize = 600, overlap = 100 } = {}) => {
  const clean = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!clean) return [];
  if (clean.length <= chunkSize) return [clean];

  const safeOverlap = Math.min(Math.max(0, overlap), Math.floor(chunkSize / 2));
  const paragraphs = clean
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks = [];
  let current = '';

  const pushSlice = (text) => {
    let start = 0;
    while (start < text.length) {
      let end = Math.min(text.length, start + chunkSize);
      if (end < text.length) {
        const spaceIdx = text.lastIndexOf(' ', end);
        const newlineIdx = text.lastIndexOf('\n', end);
        const splitAt = Math.max(spaceIdx, newlineIdx);
        if (splitAt > start + Math.floor(chunkSize * 0.5)) {
          end = splitAt;
        }
      }
      const piece = text.slice(start, end).trim();
      if (piece) chunks.push(piece);
      if (end >= text.length) break;
      start = Math.max(end - safeOverlap, start + 1);
    }
  };

  for (const para of paragraphs) {
    if (para.length > chunkSize) {
      if (current.trim()) {
        chunks.push(current.trim());
        current = '';
      }
      pushSlice(para);
      continue;
    }

    const candidate = current ? `${current}\n\n${para}` : para;
    if (candidate.length <= chunkSize) {
      current = candidate;
    } else {
      if (current.trim()) chunks.push(current.trim());
      const tail = safeOverlap > 0 ? current.slice(-safeOverlap).trim() : '';
      current = tail ? `${tail}\n\n${para}` : para;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
};
