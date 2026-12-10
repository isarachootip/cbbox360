import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { ConnectorConfig } from '../../../types';
import { ConnectorTextField } from './ConnectorFields';
import { WebhookUrlBox } from './ConnectorConfigParts';

interface LineMessagingTabProps {
  form: ConnectorConfig;
  onChange: (patch: Partial<ConnectorConfig>) => void;
  onCopyUrl: (url: string) => void;
  onVerifyWebhook: () => void;
  isVerifying: boolean;
  showSecret: boolean;
  onToggleSecret: () => void;
}

export const LineMessagingTab: React.FC<LineMessagingTabProps> = ({
  form,
  onChange,
  onCopyUrl,
  onVerifyWebhook,
  isVerifying,
  showSecret,
  onToggleSecret,
}) => (
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-3">
      <ConnectorTextField
        accent="line"
        mono={false}
        required
        label="LINE Account Name *"
        value={form.accountName}
        onChange={(accountName) => onChange({ accountName })}
      />
      <ConnectorTextField
        accent="line"
        required
        label="LINE Basic ID / Premium ID *"
        value={form.basicId || form.accountId}
        onChange={(v) => onChange({ basicId: v, accountId: v })}
      />
    </div>

    <div className="grid grid-cols-2 gap-3">
      <ConnectorTextField
        accent="line"
        required
        label="Channel ID (Messaging API) *"
        value={form.appId || ''}
        onChange={(appId) => onChange({ appId })}
      />
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-text-secondary font-medium">Channel Secret *</label>
          <button
            type="button"
            onClick={onToggleSecret}
            className="text-text-secondary hover:text-text-primary text-[11px] flex items-center gap-1"
          >
            {showSecret ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            <span>{showSecret ? 'ซ่อน' : 'แสดง'}</span>
          </button>
        </div>
        <input
          type={showSecret ? 'text' : 'password'}
          required
          value={form.appSecret || ''}
          onChange={(e) => onChange({ appSecret: e.target.value })}
          className="w-full px-3 py-1.5 border border-border rounded-lg focus:outline-none focus:border-[#06C755] font-mono"
        />
      </div>
    </div>

    <ConnectorTextField
      accent="line"
      multiline
      required
      label="Channel Access Token (Long-Lived) *"
      value={form.accessToken || ''}
      onChange={(accessToken) => onChange({ accessToken })}
    />

    <WebhookUrlBox url={form.webhookUrl} onCopy={onCopyUrl} verify={{ onVerify: onVerifyWebhook, isVerifying }} />
  </div>
);
