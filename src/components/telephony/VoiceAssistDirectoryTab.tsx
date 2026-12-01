import React, { useMemo, useState } from 'react';
import { Search, PhoneForwarded, ShieldCheck } from 'lucide-react';
import type { HospitalDoctorEntry, HospitalSiteId } from '../../types';
import { HOSPITAL_DOCTORS, INSURANCE_COVERAGE_GUIDES } from '../../data/hospitalDirectory';
import { HOSPITAL_SITES, getHospitalSiteLabel } from '../../domain/telephony/callQaEngine';

interface VoiceAssistDirectoryTabProps {
  siteId: HospitalSiteId;
  onChangeSite: (site: HospitalSiteId) => void;
  onTransfer: (targetName: string, targetExt: string) => void;
  isTransferring: boolean;
}

export const VoiceAssistDirectoryTab: React.FC<VoiceAssistDirectoryTabProps> = ({
  siteId,
  onChangeSite,
  onTransfer,
  isTransferring,
}) => {
  const [query, setQuery] = useState('');
  const [selectedCoverageId, setSelectedCoverageId] = useState(INSURANCE_COVERAGE_GUIDES[0].id);

  const filteredDoctors = useMemo<readonly HospitalDoctorEntry[]>(() => {
    const q = query.trim().toLowerCase();
    return HOSPITAL_DOCTORS.filter((d) => {
      if (d.siteId !== siteId) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.department.toLowerCase().includes(q) ||
        d.specialty.toLowerCase().includes(q) ||
        d.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [siteId, query]);

  const selectedCoverage =
    INSURANCE_COVERAGE_GUIDES.find((c) => c.id === selectedCoverageId) ||
    INSURANCE_COVERAGE_GUIDES[0];

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="font-bold text-text-primary">ค้นหาแพทย์ / คลินิก & โอนสายตรง</div>
          <select
            value={siteId}
            onChange={(e) => onChangeSite(e.target.value as HospitalSiteId)}
            className="px-2 py-1 border border-border rounded-lg bg-white text-[11px] font-medium"
          >
            {HOSPITAL_SITES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="พิมพ์ชื่อแพทย์, แผนก หรืออาการ (เช่น หัวใจ, กระดูก, OPD)..."
            className="w-full pl-8 pr-3 py-1.5 bg-bg-subtle border border-border rounded-lg text-xs focus:outline-none focus:border-brand focus:bg-white"
          />
        </div>

        <div className="border border-border rounded-xl divide-y divide-divider">
          {filteredDoctors.map((doc) => (
            <div key={doc.id} className="p-3 flex items-start justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <div className="font-bold text-text-primary">{doc.name}</div>
                <div className="text-[11px] text-brand font-medium">{doc.department}</div>
                <div className="text-[11px] text-text-secondary">{doc.schedule}</div>
                <div className="text-[10px] text-text-secondary">
                  {getHospitalSiteLabel(doc.siteId)} · ผู้ประสานงาน: {doc.coordinatorName}
                </div>
              </div>
              <button
                type="button"
                disabled={isTransferring}
                onClick={() => onTransfer(`${doc.department} (${doc.name})`, doc.transferExt)}
                className="px-2.5 py-1.5 border border-brand/40 hover:bg-bg-subtle text-brand rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
              >
                <PhoneForwarded className="w-3 h-3" />
                <span>โอน Ext {doc.transferExt}</span>
              </button>
            </div>
          ))}
          {filteredDoctors.length === 0 && (
            <div className="p-4 text-center text-text-secondary text-[11px]">
              ไม่พบแพทย์หรือแผนกที่ตรงกับคำค้นหาในสาขานี้
            </div>
          )}
        </div>
      </div>

      <div className="border border-border rounded-xl p-3.5 space-y-2.5 bg-bg-subtle/60">
        <div className="font-bold text-text-primary flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-brand" />
          <span>ตรวจสอบสิทธิการรักษาเบื้องต้น & ขั้นตอนรับบริการ</span>
        </div>

        <select
          value={selectedCoverageId}
          onChange={(e) => setSelectedCoverageId(e.target.value)}
          className="w-full px-2.5 py-1.5 border border-border rounded-lg bg-white text-xs font-medium"
        >
          {INSURANCE_COVERAGE_GUIDES.map((cov) => (
            <option key={cov.id} value={cov.id}>
              {cov.name}
            </option>
          ))}
        </select>

        <div className="text-[11px] text-text-primary">{selectedCoverage.eligibilitySummary}</div>
        <div className="text-[11px]">
          <span className="font-semibold text-text-secondary">เอกสารที่ต้องเตรียม: </span>
          <span className="text-text-primary">{selectedCoverage.requiredDocuments.join(', ')}</span>
        </div>
        <ol className="list-decimal list-inside space-y-1 text-[11px] text-text-primary">
          {selectedCoverage.serviceSteps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </div>
    </div>
  );
};
