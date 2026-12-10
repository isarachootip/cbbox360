import React, { useState } from 'react';
import { Copy } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useToast } from '../../context/ToastContext';

type SimulatorChannel = 'LINE' | 'Facebook' | '3CX';

const SELECT_CLASS = 'w-full px-3 py-1.5 border border-border rounded-lg focus:outline-none focus:border-brand bg-white';
const WIDGET_SNIPPET = `<script src="https://cb360.co.th/embed/chat-widget.js" data-app-id="cb360_live_884920" async></script>`;

interface EventSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSimulate: (channel: SimulatorChannel, text: string) => void;
}

/** Simulates an inbound webhook event by injecting a message into the demo conversation. */
export const EventSimulatorModal: React.FC<EventSimulatorModalProps> = ({ isOpen, onClose, onSimulate }) => {
  const [channel, setChannel] = useState<SimulatorChannel>('LINE');
  const [sender, setSender] = useState('สมชาย ใจดี');
  const [text, setText] = useState('สอบถามโปรโมชันเครื่องพิมพ์และเงื่อนไขเครดิต');

  const handleSubmit = (e: React.FormEvent | React.MouseEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSimulate(channel, text.trim());
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="จำลอง Webhook Event"
      maxWidth="md"
      footer={
        <>
          <button onClick={onClose} className="px-4 py-2 border border-border rounded-lg text-xs font-medium hover:bg-white">
            ยกเลิก
          </button>
          <button
            onClick={handleSubmit}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shadow-sm"
          >
            ส่ง Event
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-text-secondary font-medium mb-1">ช่องทาง</label>
            <select value={channel} onChange={(e) => setChannel(e.target.value as SimulatorChannel)} className={SELECT_CLASS}>
              <option value="LINE">LINE Official Account</option>
              <option value="Facebook">Facebook Messenger</option>
              <option value="3CX">3CX Cloud PBX</option>
            </select>
          </div>
          <div>
            <label className="block text-text-secondary font-medium mb-1">ลูกค้า</label>
            <select value={sender} onChange={(e) => setSender(e.target.value)} className={SELECT_CLASS}>
              <option value="สมชาย ใจดี">สมชาย ใจดี (C00123)</option>
              <option value="บจก. นำชัยการพิมพ์">บจก. นำชัยการพิมพ์ (C00124)</option>
              <option value="ลูกค้าใหม่">ลูกค้าใหม่</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-text-secondary font-medium mb-1">ข้อความ</label>
          <textarea
            rows={2}
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full px-3 py-1.5 border border-border rounded-lg focus:outline-none focus:border-brand resize-none"
          />
        </div>
      </form>
    </Modal>
  );
};

export const WebWidgetModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { showToast } = useToast();
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Web Widget Script"
      maxWidth="lg"
      footer={
        <button onClick={onClose} className="px-4 py-2 bg-brand text-white rounded-lg text-xs font-semibold shadow-sm">
          ปิด
        </button>
      }
    >
      <div className="space-y-3 text-xs">
        <div className="relative bg-slate-900 text-slate-100 p-3.5 rounded-xl font-mono text-[11px] overflow-x-auto">
          <button
            onClick={() => {
              navigator.clipboard.writeText(WIDGET_SNIPPET);
              showToast('คัดลอกโค้ดสำเร็จ', 'success');
            }}
            className="absolute top-2.5 right-2.5 px-2 py-0.5 bg-white/10 hover:bg-white/20 text-white rounded border border-white/20 text-xs flex items-center gap-1 transition-colors"
          >
            <Copy className="w-3 h-3" />
            <span>Copy</span>
          </button>
          <pre className="text-emerald-400">
            {`<script
  src="https://cb360.co.th/embed/chat-widget.js"
  data-app-id="cb360_live_884920"
  async>
</script>`}
          </pre>
        </div>
      </div>
    </Modal>
  );
};
