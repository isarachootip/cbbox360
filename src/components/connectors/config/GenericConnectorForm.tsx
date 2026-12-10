import React from 'react';
import type { ConnectorConfig } from '../../../types';
import { ConnectorTextField } from './ConnectorFields';
import { FeatureToggleList, WebhookUrlBox } from './ConnectorConfigParts';

interface GenericConnectorFormProps {
  form: ConnectorConfig;
  onChange: (patch: Partial<ConnectorConfig>) => void;
  onToggleFeature: (featureKey: string) => void;
  onCopyUrl: (url: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const GenericConnectorForm: React.FC<GenericConnectorFormProps> = ({
  form,
  onChange,
  onToggleFeature,
  onCopyUrl,
  onSubmit,
}) => (
  <form onSubmit={onSubmit} className="space-y-3.5 text-xs">
    <div className="grid grid-cols-2 gap-3">
      <ConnectorTextField
        required
        mono={false}
        label="Account Name *"
        value={form.accountName}
        onChange={(accountName) => onChange({ accountName })}
      />
      <ConnectorTextField
        required
        label="Account / Channel ID *"
        value={form.accountId}
        onChange={(accountId) => onChange({ accountId })}
      />
    </div>

    <div className="grid grid-cols-2 gap-3">
      <ConnectorTextField label="App / Client ID" value={form.appId || ''} onChange={(appId) => onChange({ appId })} />
      <ConnectorTextField
        type="password"
        label="App / Channel Secret"
        value={form.appSecret || ''}
        onChange={(appSecret) => onChange({ appSecret })}
      />
    </div>

    <ConnectorTextField
      multiline
      label="Access Token"
      value={form.accessToken || ''}
      onChange={(accessToken) => onChange({ accessToken })}
    />

    <WebhookUrlBox url={form.webhookUrl} onCopy={onCopyUrl} />

    <div className="space-y-2 pt-2 border-t border-divider">
      <div className="font-bold text-text-primary text-xs">ฟังก์ชันการทำงาน</div>
      <FeatureToggleList features={form.features} onToggle={onToggleFeature} accent="brand" />
    </div>
  </form>
);
