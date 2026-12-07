import React, { useState, useEffect, useCallback } from 'react';
import { FilePlus2, Trash2, Search, Loader2, Database } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

interface RagDocumentItem {
  id: string;
  packId: string;
  title: string;
  chunkCount: number;
  createdAt: string;
}

interface RagSearchHit {
  documentId: string;
  title: string;
  content: string;
  score: number;
}

interface AiHubRagPanelProps {
  baseUrl: string;
  apiKey: string;
  packId: string;
}

const SAMPLE_DOCS: Record<string, { title: string; content: string }> = {
  hospital: {
    title: 'แพ็กเกจตรวจสุขภาพหัวใจ 2026 (Phuket + Siriroj)',
    content:
      'แพ็กเกจตรวจสุขภาพหัวใจ Executive Heart Checkup ราคา 9,900 บาท ครอบคลุมการตรวจคลื่นไฟฟ้าหัวใจ EKG, เดินสายพาน EST, อัลตราซาวด์หัวใจ Echo และตรวจไขมันในเลือด แพทย์ผู้เชี่ยวชาญประจำศูนย์หัวใจ นพ.กิตติพงศ์ วงศ์เวช แนะนำให้งดน้ำและอาหารอย่างน้อย 8 ชั่วโมงก่อนตรวจ สามารถใช้สิทธิ์คู่สัญญาองค์กรรับส่วนลดเพิ่ม 10%',
  },
  fnb_steakboss: {
    title: 'คู่มือเมนูพรีเมียมและวัตถุดิบ Steakboss',
    content:
      'เนื้อวากิวออสเตรเลีย MB6+ ริบอาย 300 กรัม ราคา 1,290 บาท ย่างด้วยถ่านไม้โกงกาง แนะนำความสุกระดับ Medium Rare เสิร์ฟพร้อมซอสไวน์แดงและมันบดทรัฟเฟิล สำหรับผู้แพ้นมวัวสามารถแจ้งเปลี่ยนมันบดเป็นสลัดร็อกเก็ตน้ำมันมะกอกได้ฟรี',
  },
};

export const AiHubRagPanel: React.FC<AiHubRagPanelProps> = ({ baseUrl, apiKey, packId }) => {
  const { showToast } = useToast();
  const [title, setTitle] = useState(SAMPLE_DOCS.hospital.title);
  const [content, setContent] = useState(SAMPLE_DOCS.hospital.content);
  const [docs, setDocs] = useState<RagDocumentItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<RagSearchHit[]>([]);
  const [isIngesting, setIsIngesting] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const loadDocs = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ baseUrl, apiKey, packId });
      const res = await fetch(`/api/ai-hub/knowledge/documents?${qs.toString()}`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = (await res.json()) as { documents?: RagDocumentItem[] };
        setDocs(data.documents || []);
      }
    } catch {
      // Ignore offline
    }
  }, [baseUrl, apiKey, packId]);

  useEffect(() => {
    const preset = SAMPLE_DOCS[packId];
    if (preset) {
      setTitle(preset.title);
      setContent(preset.content);
    }
    void loadDocs();
  }, [packId, loadDocs]);

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || content.trim().length < 10) return;
    setIsIngesting(true);
    try {
      const res = await fetch('/api/ai-hub/knowledge/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ baseUrl, apiKey, packId, title: title.trim(), content: content.trim() }),
      });
      const json = (await res.json()) as { ok?: boolean; data?: { document?: RagDocumentItem }; reason?: string };
      if (res.ok && json.ok) {
        showToast(`นำเข้าเอกสาร RAG สำเร็จ (${json.data?.document?.chunkCount || 1} chunks)`, 'success');
        await loadDocs();
      } else {
        showToast(`นำเข้าไม่สำเร็จ: ${json.reason || 'กรุณารัน npm run start:ai-hub'}`, 'warning');
      }
    } catch {
      showToast('ไม่สามารถเชื่อมต่อ AI Hub RAG API ได้', 'warning');
    } finally {
      setIsIngesting(false);
    }
  };

  const handleDelete = async (docId: string) => {
    const qs = new URLSearchParams({ baseUrl, apiKey });
    const res = await fetch(`/api/ai-hub/knowledge/documents/${encodeURIComponent(docId)}?${qs.toString()}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) {
      showToast('ลบเอกสารออกจากคลัง RAG แล้ว', 'info');
      await loadDocs();
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const res = await fetch('/api/ai-hub/knowledge/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ baseUrl, apiKey, packId, query: searchQuery.trim(), topK: 3 }),
      });
      if (res.ok) {
        const data = (await res.json()) as { hits?: RagSearchHit[] };
        setSearchHits(data.hits || []);
      }
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 pt-1 text-xs">
      <form onSubmit={(e) => void handleIngest(e)} className="lg:col-span-6 space-y-2.5 p-3 rounded-xl bg-bg-subtle border border-border">
        <div className="font-bold text-text-primary flex items-center gap-1.5">
          <FilePlus2 className="w-3.5 h-3.5 text-brand" />
          <span>นำเข้าเอกสารเข้าคลัง RAG (Pack: {packId})</span>
        </div>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="ชื่อเอกสาร (เช่น แพ็กเกจตรวจสุขภาพหัวใจ 2026)"
          className="w-full px-3 py-1.5 bg-white border border-border rounded-lg focus:outline-none focus:border-brand"
        />
        <textarea
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="วางเนื้อหาคู่มือ, แพ็กเกจ, ราคา, เงื่อนไขประกัน หรือรายละเอียดเมนู..."
          className="w-full px-3 py-2 bg-white border border-border rounded-lg focus:outline-none focus:border-brand"
        />
        <button
          type="submit"
          disabled={isIngesting || !title.trim() || content.trim().length < 10}
          className="px-3.5 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-lg font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          {isIngesting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
          <span>นำเข้าสู่คลัง RAG (Chunk &amp; Embed)</span>
        </button>
      </form>

      <div className="lg:col-span-6 space-y-3">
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
                    onClick={() => void handleDelete(doc.id)}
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

        <form onSubmit={(e) => void handleSearch(e)} className="flex gap-1.5">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ทดสอบค้นหา Hybrid RAG (Vector + Keyword)..."
            className="flex-1 px-3 py-1.5 border border-border rounded-lg focus:outline-none focus:border-brand"
          />
          <button
            type="submit"
            disabled={isSearching || !searchQuery.trim()}
            className="px-3 py-1.5 border border-border hover:bg-bg-subtle rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-brand" />
            <span>ค้นหา</span>
          </button>
        </form>

        {searchHits.length > 0 && (
          <div className="space-y-1.5">
            {searchHits.map((hit, i) => (
              <div key={i} className="p-2.5 rounded-lg bg-bg-subtle border border-border text-[11px]">
                <div className="flex items-center justify-between font-semibold text-brand">
                  <span>{hit.title}</span>
                  <span className="font-mono">Score {(hit.score * 100).toFixed(0)}%</span>
                </div>
                <p className="text-text-primary line-clamp-2 mt-0.5">{hit.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
