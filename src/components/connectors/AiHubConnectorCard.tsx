import React, { useState, useEffect } from 'react';
import { Cpu, RefreshCw, Send, Loader2, BookOpen, MessageSquare } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { AiHubRagPanel } from './AiHubRagPanel';

interface AiHubStatusResponse {
  connected: boolean;
  message: string;
  configuredUrl?: string;
  mode?: 'embedded' | 'remote';
  latencyMs: number | null;
  health?: {
    activeProvider: string;
    deploymentMode: string;
    activeModel: string;
    rag?: { storageMode: string; embeddingProvider: string; embeddingModel: string };
  } | null;
}

interface RagCitation {
  documentId: string;
  title: string;
  excerpt: string;
  score: number;
}

interface AiHubChatReply {
  replyText: string;
  fastPath: boolean;
  packId: string;
  provider: string;
  model: string;
  latencyMs: number;
  usage: { totalTokens: number };
  ragHits?: number;
  citations?: RagCitation[];
}

const PACK_OPTIONS = [
  { id: 'hospital', label: 'Hospital (โรงพยาบาล)', sample: 'แพ็กเกจตรวจสุขภาพหัวใจราคาเท่าไร' },
  { id: 'fnb_steakboss', label: 'F&B (Steakboss Style)', sample: 'เนื้อวากิวริบอายราคาเท่าไร แพ้นมวัวทานได้ไหม' },
  { id: 'insurance', label: 'Insurance (ประกันภัย)', sample: 'ต้องการแจ้งเคลมอุบัติเหตุค่ะ' },
  { id: 'b2b_wholesale', label: 'B2B Wholesale', sample: 'ขอใบเสนอราคาเครื่องพิมพ์ 5 เครื่องครับ' },
];

export const AiHubConnectorCard: React.FC = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'chat' | 'rag'>('chat');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('aihub_dev_default');
  const [packId, setPackId] = useState('hospital');
  const [testMessage, setTestMessage] = useState(PACK_OPTIONS[0].sample);
  const [status, setStatus] = useState<AiHubStatusResponse | null>(null);
  const [lastReply, setLastReply] = useState<AiHubChatReply | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    fetch('/api/ai-hub/status', { credentials: 'include' })
      .then((res) => (res.ok ? (res.json() as Promise<AiHubStatusResponse>) : null))
      .then((data) => {
        if (!data) return;
        setStatus(data);
        if (data.configuredUrl) setBaseUrl(data.configuredUrl);
      })
      .catch(() => {
        // Ignore offline dev mode
      });
  }, []);

  const handleCheckStatus = async () => {
    setIsChecking(true);
    try {
      const params = new URLSearchParams();
      if (baseUrl.trim()) params.set('baseUrl', baseUrl.trim());
      if (apiKey.trim()) params.set('apiKey', apiKey.trim());
      const res = await fetch(`/api/ai-hub/status?${params.toString()}`, { credentials: 'include' });
      if (res.ok) {
        const data = (await res.json()) as AiHubStatusResponse;
        setStatus(data);
        if (!baseUrl.trim() && data.configuredUrl) setBaseUrl(data.configuredUrl);
        showToast(data.connected ? 'เชื่อมต่อ AI Hub Service สำเร็จ' : data.message, data.connected ? 'success' : 'warning');
      }
    } catch {
      showToast('ไม่สามารถตรวจสอบสถานะ AI Hub ได้ในโหมดนี้', 'warning');
    } finally {
      setIsChecking(false);
    }
  };

  const handleTestChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testMessage.trim()) return;
    setIsTesting(true);
    try {
      const res = await fetch('/api/ai-hub/test-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ baseUrl: baseUrl.trim(), apiKey: apiKey.trim(), packId, message: testMessage.trim() }),
      });
      const json = (await res.json()) as { ok?: boolean; data?: AiHubChatReply; reason?: string };
      if (res.ok && json.ok && json.data) {
        setLastReply(json.data);
        showToast(`AI Hub ตอบกลับสำเร็จ (${json.data.latencyMs}ms)`, 'success');
      } else {
        showToast(`AI Hub Fallback: ${json.reason || 'Service ไม่พร้อมใช้งาน'}`, 'warning');
      }
    } catch {
      showToast('ไม่สามารถเรียก /api/ai-hub/test-chat ได้ (กรุณารัน npm run start:ai-hub)', 'warning');
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="bg-white border border-border rounded-card shadow-card p-4 space-y-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-bg-subtle border border-border text-brand flex items-center justify-center">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-primary">
              AI Hub Plugin &amp; Hybrid RAG (Multi-Business · Online / On-Premise Ready)
            </h3>
            <p className="text-[11px] text-text-secondary">
              Standalone AI Engine + คลังเอกสาร RAG (pgvector / In-Memory) พร้อม Fast-Path &lt;50ms และ Circuit Breaker
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {status ? (
            <span className={`inline-flex items-center gap-1.5 font-semibold ${status.connected ? 'text-emerald-600' : 'text-amber-600'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${status.connected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              <span>
                {status.connected
                  ? `Connected · ${status.mode === 'embedded' ? 'Embedded' : status.health?.activeProvider} / RAG ${status.health?.rag?.storageMode || 'ready'}`
                  : `Standby (Local Fallback) · ${status.message}`}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
              <span>ยังไม่ได้ทดสอบเชื่อมต่อ</span>
            </span>
          )}

          <button
            type="button"
            disabled={isChecking}
            onClick={() => void handleCheckStatus()}
            className="px-3 py-1.5 border border-border hover:bg-bg-subtle rounded-lg font-semibold text-text-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin text-brand' : ''}`} />
            <span>ตรวจเชื่อมต่อ</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        <input
          type="text"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          placeholder="AI Hub URL (เว้นว่างเพื่อใช้ค่า AI_HUB_URL จาก Server)"
          className="px-3 py-1.5 border border-border rounded-lg font-mono bg-bg-subtle/50 focus:bg-white focus:outline-none focus:border-brand"
        />
        <input
          type="text"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="X-AI-Hub-Key"
          className="px-3 py-1.5 border border-border rounded-lg font-mono bg-bg-subtle/50 focus:bg-white focus:outline-none focus:border-brand"
        />
        <select
          value={packId}
          onChange={(e) => {
            const next = e.target.value;
            setPackId(next);
            const found = PACK_OPTIONS.find((p) => p.id === next);
            if (found) setTestMessage(found.sample);
          }}
          className="px-3 py-1.5 border border-border rounded-lg bg-white font-medium"
        >
          {PACK_OPTIONS.map((p) => (
            <option key={p.id} value={p.id}>
              Pack: {p.label}
            </option>
          ))}
        </select>
      </div>

      <div className="border-b border-divider flex items-center gap-4 font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className={`pb-2 border-b-2 inline-flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'chat' ? 'border-brand text-brand' : 'border-transparent text-text-secondary'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>ทดสอบแชท (Chat &amp; Citations)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('rag')}
          className={`pb-2 border-b-2 inline-flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'rag' ? 'border-brand text-brand' : 'border-transparent text-text-secondary'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>คลังเอกสาร RAG (Knowledge Ingest)</span>
        </button>
      </div>

      {activeTab === 'chat' ? (
        <div className="space-y-3">
          <form onSubmit={(e) => void handleTestChat(e)} className="flex gap-2">
            <input
              type="text"
              value={testMessage}
              onChange={(e) => setTestMessage(e.target.value)}
              placeholder="พิมพ์ข้อความทดสอบสลับ Business Pack & RAG..."
              className="flex-1 px-3 py-1.5 border border-border rounded-lg focus:outline-none focus:border-brand"
            />
            <button
              type="submit"
              disabled={isTesting || !testMessage.trim()}
              className="px-3.5 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-lg font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isTesting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>ทดสอบ AI Hub</span>
            </button>
          </form>

          {lastReply && (
            <div className="p-3 rounded-xl bg-bg-subtle border border-border space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-brand">
                  Pack: {lastReply.packId} · Provider: {lastReply.provider} ({lastReply.model})
                </span>
                <span className="font-mono text-text-secondary">
                  {lastReply.fastPath ? 'Fast-Path ⚡' : `RAG Hits: ${lastReply.ragHits || 0}`} ·{' '}
                  {lastReply.latencyMs}ms · {lastReply.usage.totalTokens} tokens
                </span>
              </div>
              <p className="text-text-primary leading-relaxed">{lastReply.replyText}</p>
              {lastReply.citations && lastReply.citations.length > 0 && (
                <div className="pt-2 border-t border-divider space-y-1 text-[11px]">
                  <div className="font-semibold text-text-secondary">แหล่งอ้างอิงเอกสาร RAG (Citations):</div>
                  {lastReply.citations.map((c, idx) => (
                    <div key={idx} className="text-text-primary flex items-center justify-between gap-2">
                      <span className="font-medium text-brand">· {c.title}</span>
                      <span className="font-mono text-text-secondary">{(c.score * 100).toFixed(0)}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <AiHubRagPanel baseUrl={baseUrl.trim()} apiKey={apiKey.trim()} packId={packId} />
      )}
    </div>
  );
};
