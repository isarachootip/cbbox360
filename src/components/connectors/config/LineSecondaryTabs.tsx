import React from 'react';
import type { ConnectorConfig } from '../../../types';
import type { LineConnectorActions } from '../../../hooks/useLineConnectorActions';
import { Send, RefreshCw } from 'lucide-react';
import { ConnectorReadOnlyField, ConnectorTextField } from './ConnectorFields';
import { FeatureToggleList } from './ConnectorConfigParts';

// Demo defaults shown when the tenant has not configured LIFF / LINE Login / Rich Menu yet.
const DEFAULT_LIFF_ID = '2011580063-8xkL2a9Q';
const DEFAULT_LOGIN_CHANNEL_ID = '2011580063';
const DEFAULT_LOGIN_CHANNEL_SECRET = '7f9104b2819cd827104928174a88';
const DEFAULT_RICH_MENU_ID = 'richmenu-8a19284f10928374';

interface LineFormTabProps {
  form: ConnectorConfig;
  onChange: (patch: Partial<ConnectorConfig>) => void;
}

const AlwaysOnRule: React.FC<{ text: string }> = ({ text }) => (
  <label className="flex items-center justify-between p-2 rounded-lg border border-border hover:bg-bg-subtle cursor-pointer">
    <span className="text-text-primary font-medium">{text}</span>
    <input
      type="checkbox"
      checked={true}
      readOnly
      className="w-4 h-4 text-[#06C755] rounded border-border focus:ring-[#06C755]"
    />
  </label>
);

export const LineLiffTab: React.FC<LineFormTabProps> = ({ form, onChange }) => {
  const liffId = form.liffId || DEFAULT_LIFF_ID;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <ConnectorTextField
          accent="line"
          label="LIFF App ID (สำหรับ Member Card / CDP)"
          value={liffId}
          onChange={(v) => onChange({ liffId: v })}
        />
        <ConnectorReadOnlyField label="LIFF Endpoint URL" value={`https://liff.line.me/${liffId}`} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <ConnectorTextField
          accent="line"
          label="LINE Login Channel ID"
          value={form.lineLoginChannelId || DEFAULT_LOGIN_CHANNEL_ID}
          onChange={(v) => onChange({ lineLoginChannelId: v })}
        />
        <ConnectorTextField
          accent="line"
          type="password"
          label="LINE Login Channel Secret"
          value={form.lineLoginChannelSecret || DEFAULT_LOGIN_CHANNEL_SECRET}
          onChange={(v) => onChange({ lineLoginChannelSecret: v })}
        />
      </div>
      <div className="space-y-2 pt-2 border-t border-divider">
        <AlwaysOnRule text="สร้างโปรไฟล์ลูกค้าใหม่ใน CDP อัตโนมัติเมื่อกด Add Friend (Follow Event)" />
        <AlwaysOnRule text="ผูก LINE UID เข้ากับเบอร์โทรศัพท์และบัตรประชาชนอัตโนมัติเมื่อยืนยันผ่าน LIFF" />
      </div>
    </div>
  );
};

export const LineRichMenuTab: React.FC<LineFormTabProps & { onToggleFeature: (key: string) => void }> = ({
  form,
  onChange,
  onToggleFeature,
}) => (
  <div className="space-y-3">
    <ConnectorTextField
      accent="line"
      label="Rich Menu ID เริ่มต้น (Default Rich Menu)"
      value={form.richMenuId || DEFAULT_RICH_MENU_ID}
      onChange={(v) => onChange({ richMenuId: v })}
    />
    <div className="space-y-1.5">
      <div className="font-bold text-text-primary text-xs">ฟังก์ชันการทำงานที่เปิดใช้งาน</div>
      <FeatureToggleList features={form.features} onToggle={onToggleFeature} accent="line" />
    </div>
  </div>
);

export const LineTesterTab: React.FC<{ actions: LineConnectorActions }> = ({ actions }) => (
  <div className="space-y-3">
    <ConnectorTextField
      accent="line"
      label="เป้าหมาย LINE User ID (UID)"
      placeholder="Uxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
      value={actions.testUid}
      onChange={actions.setTestUid}
    />
    <ConnectorTextField
      accent="line"
      mono={false}
      multiline
      label="ข้อความทดสอบ (Push Message)"
      value={actions.testMessage}
      onChange={actions.setTestMessage}
    />
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={actions.isSendingTest}
        onClick={() => void actions.sendTestMessage()}
        className={`px-3.5 py-1.5 bg-[#06C755] hover:bg-[#05b34c] text-white rounded-lg font-semibold flex items-center gap-1.5 shadow-sm transition-colors ${
          actions.isSendingTest ? 'opacity-50 cursor-not-allowed' : ''
        }`}
      >
        <Send className="w-3.5 h-3.5" />
        <span>{actions.isSendingTest ? 'กำลังส่ง...' : 'ส่งข้อความทดสอบ'}</span>
      </button>
      <button
        type="button"
        disabled={actions.isVerifying}
        onClick={() => void actions.verifyWebhook()}
        className={`px-3.5 py-1.5 border border-border hover:bg-bg-subtle text-text-primary rounded-lg font-semibold flex items-center gap-1.5 transition-colors ${
          actions.isVerifying ? 'opacity-50 cursor-not-allowed' : ''
        }`}
      >
        <RefreshCw className={`w-3.5 h-3.5 text-text-secondary ${actions.isVerifying ? 'animate-spin' : ''}`} />
        <span>{actions.isVerifying ? 'กำลังตรวจสอบ...' : 'Ping Webhook (200 OK)'}</span>
      </button>
    </div>
  </div>
);
