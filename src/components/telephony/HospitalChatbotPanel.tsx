import React, { useState } from 'react';
import { Bot, Send, Calendar, Link2 } from 'lucide-react';
import type { HospitalSiteId } from '../../types';
import { HOSPITAL_SITES, getHospitalSiteLabel } from '../../domain/telephony/callQaEngine';
import { useHospitalChatbot } from '../../hooks/useHospitalChatbot';
import { useToast } from '../../context/ToastContext';

export const HospitalChatbotPanel: React.FC = () => {
  const {
    siteId,
    setSiteId,
    phone,
    setPhone,
    customerName,
    setCustomerName,
    messages,
    quickReplies,
    bookings,
    sendMessage,
  } = useHospitalChatbot();
  const { showToast } = useToast();
  const [inputText, setInputText] = useState('');

  const handleSend = (text: string) => {
    const reply = sendMessage(text);
    setInputText('');
    if (reply?.createdAppointment) {
      showToast(
        `AI Chatbot จองนัด ${reply.createdAppointment.id} และซิงค์บริบทไปยังระบบ Call Summary แล้ว`,
        'success'
      );
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-7 bg-white border border-border rounded-card shadow-card flex flex-col overflow-hidden h-[560px]">
        <div className="px-4 py-3 border-b border-divider flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-brand" />
            <h3 className="text-sm font-bold text-text-primary">
              AI Chatbot 24 ชม. (จองนัดแพทย์ & ตอบคำถามโรงพยาบาล)
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Online 24/7</span>
          </span>
        </div>

        <div className="px-4 py-2.5 bg-bg-subtle border-b border-divider grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <select
            value={siteId}
            onChange={(e) => setSiteId(e.target.value as HospitalSiteId)}
            className="px-2.5 py-1.5 border border-border rounded-lg bg-white font-medium"
          >
            {HOSPITAL_SITES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="ชื่อผู้ป่วย"
            className="px-2.5 py-1.5 border border-border rounded-lg bg-white"
          />
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="เบอร์โทร (เชื่อม Call Summary)"
            className="px-2.5 py-1.5 border border-border rounded-lg bg-white font-mono"
          />
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3 text-xs">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[82%] rounded-xl px-3.5 py-2.5 border ${
                  msg.sender === 'user'
                    ? 'bg-brand text-white border-brand'
                    : 'bg-bg-subtle text-text-primary border-border'
                }`}
              >
                <div className="leading-relaxed">{msg.text}</div>
                <div
                  className={`text-[10px] mt-1 font-mono ${
                    msg.sender === 'user' ? 'text-white/80 text-right' : 'text-text-secondary'
                  }`}
                >
                  {msg.sender === 'bot' ? 'AI Chatbot 24/7' : customerName} · {msg.timestamp}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="px-4 py-2 border-t border-divider bg-bg-subtle/60 flex flex-wrap gap-1.5">
          {quickReplies.map((qr) => (
            <button
              key={qr}
              type="button"
              onClick={() => handleSend(qr)}
              className="px-2.5 py-1 bg-white border border-border hover:border-brand hover:text-brand rounded-lg text-[11px] font-medium cursor-pointer transition-colors"
            >
              {qr}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(inputText);
          }}
          className="p-3 border-t border-divider flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="พิมพ์ข้อความทดสอบ เช่น จองนัด นพ.กิตติพงศ์ พรุ่งนี้ 09:30 น. หรือ สอบถามเอกสาร..."
            className="flex-1 px-3 py-2 border border-border rounded-lg text-xs focus:outline-none focus:border-brand"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="px-3.5 py-2 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>ส่ง</span>
          </button>
        </form>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div className="bg-white border border-border rounded-card shadow-card p-4 space-y-2 text-xs">
          <div className="font-bold text-text-primary flex items-center gap-1.5">
            <Link2 className="w-4 h-4 text-brand" />
            <span>Omnichannel Context Sync (Chatbot ↔ AI Call Summary)</span>
          </div>
          <p className="text-text-secondary leading-relaxed">
            ทุกครั้งที่ผู้ป่วยสอบถามข้อมูลหรือจองนัดผ่าน AI Chatbot 24 ชม. ระบบจะซิงค์บริบทด้วยเบอร์โทร{' '}
            <span className="font-mono font-semibold text-text-primary">{phone}</span>{' '}
            ไปยังหน้า <strong>AI Call Summary</strong> และ <strong>Voice AI Agent Assist</strong>{' '}
            อัตโนมัติ เพื่อให้เจ้าหน้าที่เห็นประวัติการคุยทันทีเมื่อผู้ป่วยโทรเข้ามาโดยไม่ต้องถามซ้ำ
          </p>
        </div>

        <div className="bg-white border border-border rounded-card shadow-card overflow-hidden">
          <div className="px-4 py-3 border-b border-divider flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-bold text-sm text-text-primary">
              <Calendar className="w-4 h-4 text-brand" />
              <span>รายการนัดหมายที่จองผ่าน AI Chatbot</span>
            </div>
            <span className="text-xs font-mono text-text-secondary">{bookings.length} รายการ</span>
          </div>

          {bookings.length === 0 ? (
            <div className="p-6 text-center text-xs text-text-secondary">
              ยังไม่มีการจองนัดหมายผ่าน Chatbot — ลองกดปุ่ม{' '}
              <span className="font-semibold text-brand">&ldquo;จองนัด นพ.กิตติพงศ์ พรุ่งนี้ 09:30 น.&rdquo;</span>{' '}
              ด้านซ้ายเพื่อทดสอบ
            </div>
          ) : (
            <div className="divide-y divide-divider max-h-[380px] overflow-y-auto custom-scrollbar text-xs">
              {bookings.map((apt) => (
                <div key={apt.id} className="p-3.5 flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-brand">{apt.id}</span>
                      <span className="font-semibold text-text-primary">{apt.doctorName}</span>
                    </div>
                    <div className="text-[11px] text-text-secondary">
                      {apt.department} · {apt.scheduledAt}
                    </div>
                    <div className="text-[11px] text-text-secondary">
                      {apt.customerName} ({apt.phone}) · {getHospitalSiteLabel(apt.siteId)}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${
                      apt.status === 'Confirmed' ? 'text-emerald-600' : 'text-slate-500'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        apt.status === 'Confirmed' ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    />
                    <span>{apt.status === 'Confirmed' ? 'ยืนยันนัดแล้ว' : 'ยกเลิกแล้ว'}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
