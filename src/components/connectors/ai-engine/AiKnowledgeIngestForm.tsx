import React, { useEffect, useState } from 'react';
import { Database, FilePlus2, Loader2 } from 'lucide-react';
import { useToast } from '../../../context/ToastContext';
import { ingestKnowledgeDocument } from '../../../services/aiEngineApi';
import { SAMPLE_DOCS } from './aiEngineSamples';

interface AiKnowledgeIngestFormProps {
  packId: string;
  onIngested: () => void;
}

export const AiKnowledgeIngestForm: React.FC<AiKnowledgeIngestFormProps> = ({ packId, onIngested }) => {
  const { showToast } = useToast();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isIngesting, setIsIngesting] = useState(false);

  useEffect(() => {
    const preset = SAMPLE_DOCS[packId];
    setTitle(preset?.title || '');
    setContent(preset?.content || '');
  }, [packId]);

  const canSubmit = title.trim().length > 0 && content.trim().length >= 10;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setIsIngesting(true);
    const res = await ingestKnowledgeDocument(packId, title.trim(), content.trim());
    setIsIngesting(false);
    if (res.ok) {
      showToast(`นำเข้าเอกสาร RAG สำเร็จ (${res.data.chunkCount} chunks)`, 'success');
      onIngested();
    } else {
      showToast(`นำเข้าไม่สำเร็จ: ${res.reason}`, 'warning');
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="lg:col-span-6 space-y-2.5 p-3 rounded-xl bg-bg-subtle border border-border"
    >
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
        placeholder="วางเนื้อหาคู่มือ, แพ็กเกจ, ราคา, เงื่อนไข หรือรายละเอียดสินค้า (อย่างน้อย 10 ตัวอักษร)..."
        className="w-full px-3 py-2 bg-white border border-border rounded-lg focus:outline-none focus:border-brand"
      />
      <button
        type="submit"
        disabled={isIngesting || !canSubmit}
        className="px-3.5 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-lg font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
      >
        {isIngesting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
        <span>นำเข้าสู่คลัง RAG (Chunk &amp; Embed)</span>
      </button>
    </form>
  );
};
