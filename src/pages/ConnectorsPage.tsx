import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { KpiTile } from '../components/common/KpiTile';
import { useToast } from '../context/ToastContext';
import { useCustomer } from '../context/CustomerContext';
import { ConnectorConfig } from '../types';
import { LineDiagnosticsBar } from '../components/connectors/LineDiagnosticsBar';
import { AiEngineCard } from '../components/connectors/ai-engine/AiEngineCard';
import { ConnectorsHeaderActions } from '../components/connectors/ConnectorsHeaderActions';
import { ConnectorCategoryBar } from '../components/connectors/ConnectorCategoryBar';
import { ConnectorCard } from '../components/connectors/ConnectorCard';
import { ConnectorConfigModal } from '../components/connectors/config/ConnectorConfigModal';
import { EventSimulatorModal, WebWidgetModal } from '../components/connectors/ConnectorUtilityModals';
import { useConnectorsState } from '../hooks/useConnectorsState';
import {
  ConnectorCategoryFilter,
  LINE_CONNECTOR_ID,
  filterConnectorsByCategory,
  summarizeConnectorKpis,
} from '../domain/connectors/connectorRules';

/** Simulated inbound events are injected into the demo conversation. */
const SIMULATOR_CONVERSATION_ID = 'conv-1';

export const ConnectorsPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { addMessageToConversation } = useCustomer();
  const { connectors, lineDiag, loadLineStatus, upsertConnector } = useConnectorsState();

  const [categoryFilter, setCategoryFilter] = useState<ConnectorCategoryFilter>('ทั้งหมด');
  const [configTarget, setConfigTarget] = useState<ConnectorConfig | null>(null);
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [isWidgetOpen, setIsWidgetOpen] = useState(false);

  const filteredConnectors = filterConnectorsByCategory(connectors, categoryFilter);
  const kpis = summarizeConnectorKpis(connectors);

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    showToast('คัดลอก Webhook URL สำเร็จ', 'success');
  };

  const testConnection = (conn: ConnectorConfig) => {
    showToast(`ทดสอบการเชื่อมต่อ ${conn.name}...`, 'info');
    setTimeout(() => showToast(`${conn.name}: เชื่อมต่อสำเร็จ (200 OK)`, 'success'), 350);
  };

  const openLineConfig = () => setConfigTarget(connectors.find((c) => c.id === LINE_CONNECTOR_ID) || connectors[0]);

  const simulateEvent = (channel: string, text: string) => {
    addMessageToConversation(SIMULATOR_CONVERSATION_ID, text, false);
    showToast(`ส่ง Event จาก ${channel} สำเร็จ`, 'success');
    setIsSimulatorOpen(false);
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-bg-app select-none">
      <PageHeader
        title="Connectors"
        actionButton={
          <ConnectorsHeaderActions
            onOpenTemplates={() => navigate('/settings?tab=templates')}
            onOpenLine={openLineConfig}
            onOpenSimulator={() => setIsSimulatorOpen(true)}
            onOpenWidget={() => setIsWidgetOpen(true)}
          />
        }
      />

      <div className="flex-1 p-5 overflow-y-auto custom-scrollbar space-y-4">
        <div className="grid grid-cols-4 gap-4 flex-shrink-0">
          <KpiTile label="ช่องทางเชื่อมต่อแล้ว" value={`${kpis.connectedCount} / ${kpis.totalCount}`} variant="success" />
          <KpiTile label="ข้อความวันนี้" value={`${kpis.totalEventsToday.toLocaleString()}`} variant="default" />
          <KpiTile label="Webhook Health" value="99.98%" variant="default" />
          <KpiTile label="Leads & Tickets วันนี้" value="64" variant="default" />
        </div>

        <LineDiagnosticsBar diag={lineDiag} onRefresh={loadLineStatus} />

        <AiEngineCard />

        <ConnectorCategoryBar active={categoryFilter} count={filteredConnectors.length} onChange={setCategoryFilter} />

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredConnectors.map((conn) => (
            <ConnectorCard
              key={conn.id}
              conn={conn}
              onCopyUrl={copyUrl}
              onTest={testConnection}
              onConfigure={setConfigTarget}
            />
          ))}
        </div>
      </div>

      {configTarget && (
        <ConnectorConfigModal
          connector={configTarget}
          onClose={() => setConfigTarget(null)}
          onSaved={upsertConnector}
          onCopyUrl={copyUrl}
        />
      )}

      <EventSimulatorModal isOpen={isSimulatorOpen} onClose={() => setIsSimulatorOpen(false)} onSimulate={simulateEvent} />
      <WebWidgetModal isOpen={isWidgetOpen} onClose={() => setIsWidgetOpen(false)} />
    </div>
  );
};
