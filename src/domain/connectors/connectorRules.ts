/**
 * connectorRules.ts — Pure domain rules for the Connectors page (filtering, KPIs, persistence, LINE status).
 */
import type { ConnectorConfig } from '../../types';

export const LINE_CONNECTOR_ID = 'conn-line';
export const THREE_CX_CONNECTOR_ID = 'conn-3cx';

export type ConnectorCategoryFilter = 'ทั้งหมด' | 'social' | 'voice' | 'email_web' | 'industry';

export const CONNECTOR_CATEGORY_FILTERS: Array<{ key: ConnectorCategoryFilter; label: string }> = [
  { key: 'ทั้งหมด', label: 'ทั้งหมด' },
  { key: 'social', label: 'Social & Messaging' },
  { key: 'voice', label: 'Voice (3CX)' },
  { key: 'email_web', label: 'Email & Web' },
  { key: 'industry', label: 'Industry API (HIS / Logistics / DMS)' },
];

export const filterConnectorsByCategory = (
  connectors: ConnectorConfig[],
  filter: ConnectorCategoryFilter
): ConnectorConfig[] => {
  if (filter === 'ทั้งหมด') return connectors;
  if (filter === 'email_web') return connectors.filter((c) => c.category === 'email' || c.category === 'web');
  return connectors.filter((c) => c.category === filter);
};

export const summarizeConnectorKpis = (connectors: ConnectorConfig[]) => ({
  connectedCount: connectors.filter((c) => c.status === 'connected').length,
  totalCount: connectors.length,
  totalEventsToday: connectors.reduce((sum, c) => sum + c.messagesCountToday, 0),
});

/** Restores connectors from localStorage; LINE secrets are never trusted from client storage. */
export const sanitizeStoredConnectors = (raw: string | null, fallback: ConnectorConfig[]): ConnectorConfig[] => {
  if (!raw) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    return (parsed as ConnectorConfig[]).map((c) =>
      c.id === LINE_CONNECTOR_ID ? { ...c, appSecret: '', accessToken: '' } : c
    );
  } catch (e) {
    console.error(e);
    return fallback;
  }
};

export interface LineBotInfo {
  displayName?: string;
  basicId?: string;
}

export interface LineStatusSnapshot {
  hasToken?: boolean;
  status?: string;
  botInfo?: LineBotInfo | null;
}

export const formatLineAccountName = (botInfo: LineBotInfo | null | undefined, fallback: string): string =>
  botInfo?.displayName ? `${botInfo.displayName} (${botInfo.basicId || ''})` : fallback;

export const applyLineStatus = (connectors: ConnectorConfig[], data: LineStatusSnapshot): ConnectorConfig[] => {
  if (!data.hasToken) return connectors;
  return connectors.map((c) =>
    c.id === LINE_CONNECTOR_ID
      ? {
          ...c,
          status: data.status === 'connected' ? 'connected' : 'error',
          accountName: formatLineAccountName(data.botInfo, c.accountName),
        }
      : c
  );
};
