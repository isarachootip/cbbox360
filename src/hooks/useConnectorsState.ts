import { useCallback, useEffect, useState } from 'react';
import type { ConnectorConfig } from '../types';
import { initialConnectors } from '../data/connectors';
import type { LineLiveDiagnostics } from '../components/connectors/LineDiagnosticsBar';
import { applyLineStatus, sanitizeStoredConnectors } from '../domain/connectors/connectorRules';
import { fetchLineStatus } from '../services/lineConnectorApi';

const STORAGE_KEY = 'cb360_connectors_config';

/** Connector list state: localStorage persistence + live LINE status/diagnostics from the server. */
export function useConnectorsState() {
  const [connectors, setConnectors] = useState<ConnectorConfig[]>(() =>
    sanitizeStoredConnectors(localStorage.getItem(STORAGE_KEY), initialConnectors)
  );
  const [lineDiag, setLineDiag] = useState<LineLiveDiagnostics | null>(null);

  const loadLineStatus = useCallback(() => {
    fetchLineStatus()
      .then(({ ok, data }) => {
        if (!ok || !data) return;
        if (data.webhookDiagnostics) setLineDiag(data as unknown as LineLiveDiagnostics);
        setConnectors((prev) => applyLineStatus(prev, data));
      })
      .catch((err) => console.debug('Could not fetch line connector status:', err));
  }, []);

  useEffect(() => {
    loadLineStatus();
  }, [loadLineStatus]);

  const saveConnectors = (next: ConnectorConfig[]) => {
    setConnectors(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const upsertConnector = (updated: ConnectorConfig) =>
    saveConnectors(connectors.map((c) => (c.id === updated.id ? updated : c)));

  return { connectors, lineDiag, loadLineStatus, upsertConnector };
}
