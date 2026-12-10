/**
 * lineConnectorApi.ts — Client for LINE connector endpoints (/api/connectors/line*).
 * Responses are validated with zod; callers receive plain typed results and never handle raw JSON.
 */
import { z } from 'zod';

const botInfoSchema = z.object({ displayName: z.string().optional(), basicId: z.string().optional() }).nullable().optional();

const lineStatusSchema = z
  .object({
    status: z.string().optional(),
    hasToken: z.boolean().optional(),
    botInfo: botInfoSchema,
    message: z.string().optional(),
    error: z.string().optional(),
    webhookDiagnostics: z.unknown().optional(),
  })
  .passthrough();

export type LineStatusResponse = z.infer<typeof lineStatusSchema>;

const testSendSchema = z.object({ success: z.boolean().optional(), error: z.string().optional() });

const readJson = async <T>(res: Response, schema: z.ZodType<T>): Promise<T | null> => {
  const json: unknown = await res.json().catch(() => null);
  const parsed = schema.safeParse(json);
  return parsed.success ? parsed.data : null;
};

export const fetchLineStatus = async (): Promise<{ ok: boolean; data: LineStatusResponse | null }> => {
  const res = await fetch('/api/connectors/line', { credentials: 'include' });
  return { ok: res.ok, data: await readJson(res, lineStatusSchema) };
};

export interface SaveLineConnectorInput {
  accessToken: string;
  appId?: string;
  appSecret?: string;
  basicId?: string;
}

export const saveLineConnector = async (
  input: SaveLineConnectorInput
): Promise<{ ok: boolean; data: LineStatusResponse | null }> => {
  const res = await fetch('/api/connectors/line', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return { ok: res.ok, data: await readJson(res, lineStatusSchema) };
};

export const sendLineTestMessage = async (userId: string, text: string): Promise<{ ok: boolean; error?: string }> => {
  const res = await fetch('/api/connectors/line/test', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, text }),
  });
  const data = await readJson(res, testSendSchema);
  return { ok: res.ok && Boolean(data?.success), error: data?.error };
};
