import React, { useState } from 'react';
import { Mic, Globe, Send, PhoneForwarded, ShieldAlert, Database } from 'lucide-react';
import type { HospitalSiteId, VoicebotCallSessionLog } from '../../types';
import { HOSPITAL_SITES } from '../../domain/telephony/callQaEngine';
import { routeInboundVoicebotUtterance } from '../../domain/telephony/voicebotIvrEngine';
import { formatNowCallTimestamp } from '../../domain/telephony/callLogHelpers';
import {
  loadStoredVoicebotSessions,
  lookupHisPatientByPhone,
  saveStoredVoicebotSessions,
  syncVoicebotSessionToBackend,
} from '../../services/voicebotApi';
import { useToast } from '../../context/ToastContext';
import { VoicebotSessionTable } from './VoicebotSessionTable';

interface VoicebotIvrPanelProps {
  onTriggerScreenPop: (phone: string, ext?: string, callId?: string) => void;
}

const MULTILINGUAL_SAMPLES = [
  { label: 'TH · นัดหมอหัวใจ', phone: '081-234-5678', site: 'phuket_dibuk' as HospitalSiteId, text: 'ขอนัดหมอศูนย์หัวใจพรุ่งนี้ครับ' },
  { label: 'TH · สอบถามค่ารักษา', phone: '089-876-5432', site: 'siriroj' as HospitalSiteId, text: 'สอบถามค่ารักษาผ่าตัดเข่ากับสิทธิประกันค่ะ' },
  { label: 'TH · ขอยกเลิกนัด', phone: '081-234-5678', site: 'phuket_dibuk' as HospitalSiteId, text: 'ขอยกเลิกนัดหมายครับ' },
  { label: 'EN · Cardiology', phone: '082-444-8899', site: 'phuket_dibuk' as HospitalSiteId, text: 'I would like to book a cardiology doctor tomorrow' },
  { label: 'RU · Запись к врачу', phone: '082-444-8899', site: 'phuket_dibuk' as HospitalSiteId, text: 'Мне нужна запись к врачу кардиологу' },
  { label: 'ZH · 预约心脏科', phone: '081-234-5678', site: 'siriroj' as HospitalSiteId, text: '我想预约骨科医生和查询费用' },
];

export const VoicebotIvrPanel: React.FC<VoicebotIvrPanelProps> = ({ onTriggerScreenPop }) => {
  const { showToast } = useToast();
  const [siteId, setSiteId] = useState<HospitalSiteId>('phuket_dibuk');
  const [callerPhone, setCallerPhone] = useState('081-234-5678');
  const [spokenInput, setSpokenInput] = useState('');
  const [sessions, setSessions] = useState<VoicebotCallSessionLog[]>(loadStoredVoicebotSessions);
  const [latestSession, setLatestSession] = useState<VoicebotCallSessionLog | null>(
    () => loadStoredVoicebotSessions()[0] || null
  );

  const runVoicebot = async (text: string, phoneOverride?: string, siteOverride?: HospitalSiteId) => {
    const clean = text.trim();
    if (!clean) return;
    const targetPhone = phoneOverride ?? callerPhone;
    const targetSite = siteOverride ?? siteId;

    const decision = routeInboundVoicebotUtterance({ spokenInput: clean, siteId: targetSite });
    const hisPatient = await lookupHisPatientByPhone(targetPhone, targetSite);

    const session: VoicebotCallSessionLog = {
      id: `vbot-${Date.now()}`,
      timestamp: formatNowCallTimestamp(),
      callerPhone: targetPhone,
      siteId: targetSite,
      spokenInput: clean,
      decision,
      hisPatient,
      handedOffToAgent: false,
    };

    const next = [session, ...sessions].slice(0, 30);
    setSessions(next);
    setLatestSession(session);
    setSpokenInput('');
    saveStoredVoicebotSessions(next);
    void syncVoicebotSessionToBackend(session);
    showToast(`AI Voicebot วิเคราะห์ภาษา ${decision.languageLabel} → ${decision.targetQueueName}`, 'success');
  };

  const handleHandOff = (session: VoicebotCallSessionLog) => {
    const updated = sessions.map((s) => (s.id === session.id ? { ...s, handedOffToAgent: true } : s));
    setSessions(updated);
    saveStoredVoicebotSessions(updated);
    onTriggerScreenPop(session.callerPhone, session.decision.targetQueueExt, session.id);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-white border border-border rounded-card shadow-card p-5 space-y-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-sm text-text-primary">
              <Mic className="w-4 h-4 text-brand" />
              <span>AI Voicebot for Inbound (Smart Multilingual IVR)</span>
            </div>
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>TH / EN / RU / ZH</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              value={siteId}
              onChange={(e) => setSiteId(e.target.value as HospitalSiteId)}
              className="px-3 py-1.5 border border-border rounded-lg bg-white font-medium"
            >
              {HOSPITAL_SITES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={callerPhone}
              onChange={(e) => setCallerPhone(e.target.value)}
              placeholder="เบอร์ผู้โทร (เชื่อม HIS)"
              className="px-3 py-1.5 border border-border rounded-lg font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-text-secondary flex items-center gap-1">
              <Globe className="w-3 h-3" />
              <span>ทดสอบเสียงพูดหลายภาษา (คลิกเพื่อรัน Smart IVR ทันที)</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {MULTILINGUAL_SAMPLES.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    setSiteId(sample.site);
                    setCallerPhone(sample.phone);
                    void runVoicebot(sample.text, sample.phone, sample.site);
                  }}
                  className="px-2.5 py-1 border border-border hover:border-brand hover:text-brand rounded-lg text-[11px] font-medium bg-bg-subtle/60 cursor-pointer"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runVoicebot(spokenInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={spokenInput}
              onChange={(e) => setSpokenInput(e.target.value)}
              placeholder='พิมพ์คำพูดผู้โทร เช่น "นัดหมอ", "สอบถามค่ารักษา", "Emergency chest pain"...'
              className="flex-1 px-3 py-2 border border-border rounded-lg focus:outline-none focus:border-brand"
            />
            <button
              type="submit"
              disabled={!spokenInput.trim()}
              className="px-3.5 py-2 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>วิเคราะห์</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-6 bg-white border border-border rounded-card shadow-card p-5 space-y-3 text-xs">
          <div className="font-bold text-sm text-text-primary flex items-center justify-between">
            <span>ผลการวิเคราะห์คำขอ & Multi-Site HIS Context</span>
            {latestSession && (
              <span className="font-mono text-[11px] text-brand font-semibold">
                Confidence {latestSession.decision.confidence}%
              </span>
            )}
          </div>

          {!latestSession ? (
            <div className="py-10 text-center text-text-secondary">
              เลือกตัวอย่างคำพูดด้านซ้ายเพื่อดูผลการคัดกรองสายและข้อมูลผู้ป่วยจาก HIS Connector
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                <div className="p-2.5 rounded-lg bg-bg-subtle border border-border">
                  <div className="text-text-secondary">ภาษา / Intent</div>
                  <div className="font-bold text-text-primary mt-0.5">
                    {latestSession.decision.languageLabel} · {latestSession.decision.intentLabel}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-bg-subtle border border-border">
                  <div className="text-text-secondary">คิวปลายทาง (3CX Queue)</div>
                  <div className="font-bold text-brand mt-0.5">
                    {latestSession.decision.targetQueueName} (Ext {latestSession.decision.targetQueueExt})
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-bg-muted border border-border">
                <div className="text-[11px] font-semibold text-text-secondary mb-1">
                  เสียงตอบกลับของ AI Voicebot
                </div>
                <p className="text-text-primary leading-relaxed">{latestSession.decision.botSpokenReply}</p>
              </div>

              {latestSession.hisPatient && (
                <div className="p-3 rounded-xl bg-white border border-brand/35 space-y-1 text-[11px]">
                  <div className="font-bold text-brand flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5" />
                    <span>
                      HIS FHIR Match: {latestSession.hisPatient.hn} · {latestSession.hisPatient.fullName}
                    </span>
                  </div>
                  <div className="text-text-secondary">
                    กรุ๊ปเลือด: {latestSession.hisPatient.bloodType || '—'} · แพทย์ประจำ:{' '}
                    {latestSession.hisPatient.preferredDoctor || '—'}
                  </div>
                  {latestSession.hisPatient.drugAllergies &&
                    latestSession.hisPatient.drugAllergies.length > 0 && (
                      <div className="text-rose-600 font-semibold flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>แพ้ยา: {latestSession.hisPatient.drugAllergies.join(', ')}</span>
                      </div>
                    )}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleHandOff(latestSession)}
                  className="px-3.5 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PhoneForwarded className="w-3.5 h-3.5" />
                  <span>ส่งสายเข้าคิว / เปิด Screen-Pop</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <VoicebotSessionTable sessions={sessions} onHandOffToScreenPop={handleHandOff} />
    </div>
  );
};
