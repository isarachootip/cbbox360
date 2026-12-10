import React from 'react';
import { Copy, RefreshCw, Settings } from 'lucide-react';
import type { ConnectorConfig } from '../../types';
import { LINE_CONNECTOR_ID, THREE_CX_CONNECTOR_ID } from '../../domain/connectors/connectorRules';
import { buildScreenPopUrlTemplate } from '../../domain/telephony/phoneMatcher';
import { ConnectorIcon } from './ConnectorIcon';

interface ConnectorCardProps {
  conn: ConnectorConfig;
  onCopyUrl: (url: string) => void;
  onTest: (conn: ConnectorConfig) => void;
  onConfigure: (conn: ConnectorConfig) => void;
}

export const ConnectorCard: React.FC<ConnectorCardProps> = ({ conn, onCopyUrl, onTest, onConfigure }) => {
  const isConnected = conn.status === 'connected';
  const isLine = conn.id === LINE_CONNECTOR_ID;
  const is3cx = conn.id === THREE_CX_CONNECTOR_ID;

  return (
    <div
      className={`bg-white rounded-card border p-4 shadow-card flex flex-col justify-between transition-all space-y-3.5 ${
        isLine ? 'border-[#06C755]/50 hover:border-[#06C755]' : 'border-border hover:border-brand/40'
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <ConnectorIcon iconName={conn.iconName} />
          <div className="min-w-0">
            <div className="font-bold text-[13px] text-text-primary truncate">{conn.name}</div>
            <div className="text-[11px] font-mono text-brand font-medium truncate">{conn.accountName}</div>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-semibold flex-shrink-0 ${
            isConnected ? 'text-emerald-600' : 'text-slate-500'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-slate-400'}`} />
          <span>{isConnected ? 'Active' : 'Offline'}</span>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 p-2.5 bg-bg-subtle rounded-lg border border-border/80 text-xs">
        <div>
          <span className="text-[11px] text-text-secondary block">ข้อความวันนี้</span>
          <span className="font-mono font-bold text-text-primary text-[13px]">{conn.messagesCountToday}</span>
        </div>
        <div>
          <span className="text-[11px] text-text-secondary block">ซิงก์ล่าสุด</span>
          <span className="font-mono text-text-primary text-[11px]">{conn.lastSync}</span>
        </div>
      </div>

      <div className="pt-2 border-t border-divider flex items-center justify-between gap-2">
        <button
          onClick={() => onCopyUrl(is3cx ? buildScreenPopUrlTemplate(window.location.origin) : conn.webhookUrl)}
          title={is3cx ? 'คัดลอก Screen-Pop URL' : 'คัดลอก Webhook URL'}
          className="text-xs text-text-secondary hover:text-brand flex items-center gap-1 px-1.5 py-1 rounded hover:bg-bg-app transition-colors font-mono"
        >
          <Copy className="w-3 h-3" />
          <span>{is3cx ? 'Screen-Pop URL' : 'Webhook'}</span>
        </button>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onTest(conn)}
            className="px-2.5 py-1 border border-border hover:bg-bg-subtle text-text-primary rounded-lg text-xs font-medium flex items-center gap-1 transition-colors"
          >
            <RefreshCw className="w-3 h-3 text-text-secondary" />
            <span>ทดสอบ</span>
          </button>
          <button
            onClick={() => onConfigure(conn)}
            className={`px-3 py-1 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-xs transition-colors ${
              isLine ? 'bg-[#06C755] hover:bg-[#05b34c]' : 'bg-brand hover:bg-brand-hover'
            }`}
          >
            <Settings className="w-3 h-3" />
            <span>ตั้งค่า</span>
          </button>
        </div>
      </div>
    </div>
  );
};
