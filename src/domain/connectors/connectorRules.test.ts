import { describe, it, expect } from 'vitest';
import type { ConnectorConfig } from '../../types';
import {
  applyLineStatus,
  filterConnectorsByCategory,
  sanitizeStoredConnectors,
  summarizeConnectorKpis,
} from './connectorRules';

const conn = (id: string, category: ConnectorConfig['category'], extra: Partial<ConnectorConfig> = {}): ConnectorConfig =>
  ({
    id,
    name: id,
    iconName: id,
    category,
    accountName: `${id}-acc`,
    accountId: id,
    status: 'disconnected',
    statusText: '',
    lastSync: '-',
    messagesCountToday: 0,
    description: '',
    webhookUrl: `https://hook/${id}`,
    features: [],
    ...extra,
  }) as ConnectorConfig;

const all = [
  conn('conn-line', 'social', { status: 'connected', messagesCountToday: 10 }),
  conn('conn-3cx', 'voice', { messagesCountToday: 5 }),
  conn('conn-mail', 'email', { status: 'connected' }),
  conn('conn-web', 'web'),
  conn('conn-his', 'industry'),
];

describe('filterConnectorsByCategory', () => {
  it('returns all for ทั้งหมด and groups email + web together', () => {
    expect(filterConnectorsByCategory(all, 'ทั้งหมด')).toHaveLength(5);
    expect(filterConnectorsByCategory(all, 'email_web').map((c) => c.id)).toEqual(['conn-mail', 'conn-web']);
    expect(filterConnectorsByCategory(all, 'voice').map((c) => c.id)).toEqual(['conn-3cx']);
    expect(filterConnectorsByCategory(all, 'industry').map((c) => c.id)).toEqual(['conn-his']);
  });
});

describe('summarizeConnectorKpis', () => {
  it('counts connected connectors and sums today messages', () => {
    expect(summarizeConnectorKpis(all)).toEqual({ connectedCount: 2, totalCount: 5, totalEventsToday: 15 });
  });
});

describe('sanitizeStoredConnectors', () => {
  it('drops LINE secrets restored from localStorage and falls back on invalid data', () => {
    const stored = JSON.stringify([conn('conn-line', 'social', { appSecret: 's', accessToken: 't' })]);
    const [line] = sanitizeStoredConnectors(stored, all);
    expect(line.appSecret).toBe('');
    expect(line.accessToken).toBe('');
    expect(sanitizeStoredConnectors('not json', all)).toBe(all);
    expect(sanitizeStoredConnectors(null, all)).toBe(all);
  });
});

describe('applyLineStatus', () => {
  it('updates LINE status and account name from the server bot profile', () => {
    const next = applyLineStatus(all, { hasToken: true, status: 'connected', botInfo: { displayName: 'CB360', basicId: '@cb' } });
    expect(next.find((c) => c.id === 'conn-line')).toMatchObject({ status: 'connected', accountName: 'CB360 (@cb)' });
    expect(applyLineStatus(all, { hasToken: true, status: 'error' }).find((c) => c.id === 'conn-line')).toMatchObject({
      status: 'error',
      accountName: 'conn-line-acc',
    });
  });

  it('leaves connectors unchanged when no token is configured', () => {
    expect(applyLineStatus(all, { hasToken: false })).toBe(all);
  });
});
