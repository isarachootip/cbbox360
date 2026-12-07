import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Cpu, MessageSquare, RefreshCw } from 'lucide-react';
import { fetchAiStatus } from '../../../services/aiEngineApi';
import type { AiEngineStatus } from '../../../types/aiEngine';
import { AiEngineStatusBadge } from './AiEngineStatusBadge';
import { AiTestChatPanel } from './AiTestChatPanel';
import { AiKnowledgePanel } from './AiKnowledgePanel';

type AiEngineTab = 'chat' | 'rag';

const TABS: Array<{ id: AiEngineTab; label: string; Icon: typeof MessageSquare }> = [
  { id: 'chat', label: 'ทดสอบแชท (Chat & Citations)', Icon: MessageSquare },
  { id: 'rag', label: 'คลังเอกสาร RAG (Knowledge Ingest)', Icon: BookOpen },
];

/** AI Engine card: status, business pack selector, test chat and RAG knowledge base. */
export const AiEngineCard: React.FC = () => {
  const [status, setStatus] = useState<AiEngineStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [packId, setPackId] = useState('general');
  const [activeTab, setActiveTab] = useState<AiEngineTab>('chat');

  const refreshStatus = useCallback(async () => {
    setIsRefreshing(true);
    const res = await fetchAiStatus();
    setIsRefreshing(false);
    if (res.ok) {
      setStatus(res.data);
      setError(null);
    } else {
      setError(res.reason);
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  useEffect(() => {
    if (status?.defaultPackId) setPackId(status.defaultPackId);
  }, [status?.defaultPackId]);

  return (
    <div className="bg-white border border-border rounded-card shadow-card p-4 space-y-3.5 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-bg-subtle border border-border text-brand flex items-center justify-center">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-primary">AI Engine &amp; Hybrid RAG</h3>
            <p className="text-[11px] text-text-secondary">
              Gemini ทำงานในระบบ CB360 โดยตรง · Fast-Path &lt;50ms · คลังเอกสาร RAG แยกตาม Tenant
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <AiEngineStatusBadge status={status} error={error} />
          <button
            type="button"
            disabled={isRefreshing}
            onClick={() => void refreshStatus()}
            className="px-3 py-1.5 border border-border hover:bg-bg-subtle rounded-lg font-semibold text-text-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-brand' : ''}`} />
            <span>รีเฟรช</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-divider">
        <div className="flex items-center gap-4 font-semibold">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`pb-2 border-b-2 inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === id ? 'border-brand text-brand' : 'border-transparent text-text-secondary'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <select
          value={packId}
          onChange={(e) => setPackId(e.target.value)}
          className="mb-2 px-3 py-1.5 border border-border rounded-lg bg-white font-medium"
        >
          {(status?.packs || [{ id: 'general', name: 'General Customer Care Assistant' }]).map((p) => (
            <option key={p.id} value={p.id}>
              Pack: {p.name}
            </option>
          ))}
        </select>
      </div>

      {activeTab === 'chat' ? <AiTestChatPanel packId={packId} /> : <AiKnowledgePanel packId={packId} />}
    </div>
  );
};
