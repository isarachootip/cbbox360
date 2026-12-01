import React, { useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Settings, Sparkles, ShieldCheck, PhoneCall, Bot, Mic } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { KpiTile } from '../components/common/KpiTile';
import { StatusBadge } from '../components/common/StatusBadge';
import { VoiceSimulatorCard } from '../components/telephony/VoiceSimulatorCard';
import { CallHistoryTable } from '../components/telephony/CallHistoryTable';
import { CallQaDashboardPanel } from '../components/telephony/CallQaDashboardPanel';
import { CallSummaryDrawer } from '../components/telephony/CallSummaryDrawer';
import { CallAiAnalyzeModal } from '../components/telephony/CallAiAnalyzeModal';
import { HospitalChatbotPanel } from '../components/telephony/HospitalChatbotPanel';
import { VoicebotIvrPanel } from '../components/telephony/VoicebotIvrPanel';
import { useTelephony } from '../context/TelephonyContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

type VoiceViewTab = 'cti' | 'qa' | 'chatbot' | 'voicebot';

export const VoicePage: React.FC = () => {
  const navigate = useNavigate();
  const { callLogs, addAnalyzedCallLog, markCallHodReviewed } = useTelephony();
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<VoiceViewTab>('cti');
  const [selectedCallId, setSelectedCallId] = useState<string | null>(null);
  const [isAnalyzeModalOpen, setIsAnalyzeModalOpen] = useState(false);

  const selectedCall = useMemo(
    () => callLogs.find((c) => c.id === selectedCallId) || null,
    [callLogs, selectedCallId]
  );

  const stats = useMemo(() => {
    const completed = callLogs.filter((c) => c.status === 'Completed').length;
    const missed = callLogs.filter((c) => c.status === 'Missed').length;
    const highRiskPending = callLogs.filter(
      (c) => c.aiAnalysis?.riskLevel === 'high' && !c.aiAnalysis?.hodReview?.reviewed
    ).length;
    return { total: callLogs.length, completed, missed, highRiskPending };
  }, [callLogs]);

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    showToast('คัดลอก URL สำหรับตั้งค่า 3CX Screen-Pop สำเร็จ', 'success');
  };

  const handleTriggerScreenPop = (phone: string, ext?: string, callId?: string) => {
    const params = new URLSearchParams();
    params.set('number', phone);
    if (ext) params.set('ext', ext);
    if (callId) params.set('callId', callId);
    navigate(`/crm?${params.toString()}`);
  };

  const handleMarkHodReviewed = (callLogId: string, reviewerName: string, note?: string) => {
    markCallHodReviewed(callLogId, reviewerName, note);
    showToast('บันทึกการตรวจสอบสายเสี่ยงสูงโดย HOD เรียบร้อยแล้ว', 'success');
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-bg-app">
      <PageHeader
        breadcrumbs={
          <div className="flex items-center gap-2.5 text-text-secondary text-[13.5px]">
            <span>ACTIVITY</span>
            <span>/</span>
            <span className="font-bold text-text-primary text-[15px]">Voice (3CX & AI QA)</span>
            <StatusBadge status="connected" label="CTI + AI QA Active" className="ml-1" />
          </div>
        }
        actionButton={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAnalyzeModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-semibold transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>วิเคราะห์สายด้วย AI</span>
            </button>
            <Link
              to="/connectors"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-bg-subtle border border-border text-text-primary rounded-lg text-xs font-semibold transition-colors"
            >
              <Settings className="w-3.5 h-3.5 text-text-secondary" />
              <span>ตั้งค่า 3CX</span>
            </Link>
          </div>
        }
      />

      <div className="bg-white border-b border-border px-5 flex items-center gap-5 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('cti')}
          className={`py-2.5 border-b-2 inline-flex items-center gap-1.5 transition-colors ${
            activeTab === 'cti'
              ? 'border-brand text-brand'
              : 'border-transparent text-text-secondary hover:text-text-primary'
          }`}
        >
          <PhoneCall className="w-3.5 h-3.5" />
          <span>ประวัติสาย & 3CX CTI</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('qa')}
          className={`py-2.5 border-b-2 inline-flex items-center gap-1.5 transition-colors ${
            activeTab === 'qa'
              ? 'border-brand text-brand'
              : 'border-transparent text-text-secondary hover:text-text-primary'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>AI QA 100% (HOD Dashboard)</span>
          {stats.highRiskPending > 0 && (
            <span className="inline-flex items-center gap-1 text-rose-600 font-bold ml-1">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              {stats.highRiskPending}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('chatbot')}
          className={`py-2.5 border-b-2 inline-flex items-center gap-1.5 transition-colors ${
            activeTab === 'chatbot'
              ? 'border-brand text-brand'
              : 'border-transparent text-text-secondary hover:text-text-primary'
          }`}
        >
          <Bot className="w-3.5 h-3.5" />
          <span>AI Chatbot 24 ชม. (จองนัด & FAQ)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('voicebot')}
          className={`py-2.5 border-b-2 inline-flex items-center gap-1.5 transition-colors ${
            activeTab === 'voicebot'
              ? 'border-brand text-brand'
              : 'border-transparent text-text-secondary hover:text-text-primary'
          }`}
        >
          <Mic className="w-3.5 h-3.5" />
          <span>AI Voicebot (Smart IVR หลายภาษา)</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-5 space-y-4 max-w-[1640px] w-full mx-auto">
        {activeTab === 'cti' ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <KpiTile label="สายสนทนาทั้งหมด" value={stats.total} subValue="สาย" />
              <KpiTile label="รับสายสำเร็จ" value={stats.completed} subValue="สาย" variant="success" />
              <KpiTile
                label="สายไม่ได้รับ (Missed)"
                value={stats.missed}
                subValue="สาย"
                variant={stats.missed > 0 ? 'danger' : 'default'}
              />
              <KpiTile
                label="สายเสี่ยงสูงรอ HOD ตรวจ"
                value={stats.highRiskPending}
                subValue="สาย"
                variant={stats.highRiskPending > 0 ? 'danger' : 'success'}
              />
            </div>

            <VoiceSimulatorCard
              onCopyUrl={handleCopyUrl}
              onTriggerScreenPop={(num, ext, callId) => handleTriggerScreenPop(num, ext, callId)}
            />

            <CallHistoryTable
              callLogs={callLogs}
              onReopenScreenPop={handleTriggerScreenPop}
              onOpenAiDrawer={(call) => setSelectedCallId(call.id)}
            />
          </>
        ) : activeTab === 'qa' ? (
          <CallQaDashboardPanel
            callLogs={callLogs}
            onOpenDrawer={(call) => setSelectedCallId(call.id)}
            onOpenAnalyzeModal={() => setIsAnalyzeModalOpen(true)}
          />
        ) : activeTab === 'chatbot' ? (
          <HospitalChatbotPanel />
        ) : (
          <VoicebotIvrPanel onTriggerScreenPop={handleTriggerScreenPop} />
        )}
      </div>

      <CallSummaryDrawer
        call={selectedCall}
        reviewerName={currentUser?.name || 'HOD Supervisor'}
        onClose={() => setSelectedCallId(null)}
        onMarkHodReviewed={handleMarkHodReviewed}
      />

      <CallAiAnalyzeModal
        isOpen={isAnalyzeModalOpen}
        onClose={() => setIsAnalyzeModalOpen(false)}
        onAnalyzed={(record) => {
          addAnalyzedCallLog(record);
          setSelectedCallId(record.id);
          showToast('วิเคราะห์ AI Call Summary & QA 100% สำเร็จ', 'success');
        }}
      />
    </div>
  );
};
