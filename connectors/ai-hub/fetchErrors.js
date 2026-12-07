/**
 * connectors/ai-hub/fetchErrors.js — Turns opaque Node/undici "fetch failed" errors
 * into actionable messages (e.g. "fetch failed (ENOTFOUND ai-hub)").
 */

const describeCause = (cause) => {
  if (!cause || typeof cause !== 'object') return '';
  const code = cause.code || cause.errno || '';
  const target = cause.hostname
    ? cause.hostname
    : cause.address
      ? `${cause.address}${cause.port ? `:${cause.port}` : ''}`
      : '';
  return [code, target].filter(Boolean).join(' ');
};

export const describeFetchError = (err) => {
  if (!err) return 'NETWORK_ERROR';
  if (err.name === 'AbortError') return 'TIMEOUT';
  const base = err.message || 'NETWORK_ERROR';
  const detail = describeCause(err.cause);
  return detail ? `${base} (${detail})` : base;
};
