import React, { useCallback, useEffect, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { useToast } from '../../../context/ToastContext';
import { deleteKnowledgeDocument, listKnowledgeDocuments, searchKnowledge } from '../../../services/aiEngineApi';
import type { RagDocument, RagSearchHit } from '../../../types/aiEngine';
import { AiKnowledgeIngestForm } from './AiKnowledgeIngestForm';

interface AiKnowledgePanelProps {
  packId: string;
}

const DocumentList: React.FC<{ docs: RagDocument[]; onDelete: (id: string) => void }> = ({ docs, onDelete }) => (
  <div className="p-3 rounded-xl border border-border space-y-2">
    <div className="flex items-center justify-between">
      <span className="font-bold text-text-primary">เอกสารในคลัง ({docs.length})</span>
      <span className="text-[11px] text-text-secondary">แยกเด็ดขาดตาม Tenant + Pack</span>
    </div>
    {docs.length === 0 ? (
      <div className="text-[11px] text-text-secondary py-2">ยังไม่มีเอกสารใน Pack นี้</div>
    ) : (
      <div className="divide-y divide-divider max-h-32 overflow-y-auto custom-scrollbar">
        {docs.map((doc) => (
          <div key={doc.id} className="py-1.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-semibold text-text-primary truncate">{doc.title}</div>
              <div className="text-[10px] font-mono text-text-secondary">
                {doc.chunkCount} chunks · {doc.id}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onDelete(doc.id)}
              className="p-1 text-text-secondary hover:text-rose-600 cursor-pointer"
              title="ลบเอกสาร"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    )}
  </div>
);

export const AiKnowledgePanel: React.FC<AiKnowledgePanelProps> = ({ packId }) => {
  const { showToast } = useToast();
  const [docs, setDocs] = useState<RagDocument[]>([]);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<RagSearchHit[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const loadDocs = useCallback(async () => {
    const res = await listKnowledgeDocuments(packId);
    if (res.ok) setDocs(res.data);
  }, [packId]);

  useEffect(() => {
    setHits([]);
    void loadDocs();
  }, [loadDocs]);

  const handleDelete = async (docId: string) => {
    const res = await deleteKnowledgeDocument(docId);
    if (res.ok) {
      showToast('ลบเอกสารออกจากคลัง RAG แล้ว', 'info');
      await loadDocs();
    } else {
      showToast(`ลบไม่สำเร็จ: ${res.reason}`, 'warning');
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setIsSearching(true);
    const res = await searchKnowledge(packId, query.trim());
    setIsSearching(false);
    if (res.ok) setHits(res.data);
    else showToast(`ค้นหาไม่สำเร็จ: ${res.reason}`, 'warning');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 pt-1 text-xs">
      <AiKnowledgeIngestForm packId={packId} onIngested={() => void loadDocs()} />
      <div className="lg:col-span-6 space-y-3">
        <DocumentList docs={docs} onDelete={(id) => void handleDelete(id)} />
        <form onSubmit={(e) => void handleSearch(e)} className="flex gap-1.5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ทดสอบค้นหา Hybrid RAG (Vector + Keyword)..."
            className="flex-1 px-3 py-1.5 border border-border rounded-lg focus:outline-none focus:border-brand"
          />
          <button
            type="submit"
            disabled={isSearching || !query.trim()}
            className="px-3 py-1.5 border border-border hover:bg-bg-subtle rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-brand" />
            <span>ค้นหา</span>
          </button>
        </form>
        {hits.map((hit) => (
          <div key={`${hit.documentId}-${hit.score}`} className="p-2.5 rounded-lg bg-bg-subtle border border-border text-[11px]">
            <div className="flex items-center justify-between font-semibold text-brand">
              <span>{hit.title}</span>
              <span className="font-mono">Score {(hit.score * 100).toFixed(0)}%</span>
            </div>
            <p className="text-text-primary line-clamp-2 mt-0.5">{hit.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
