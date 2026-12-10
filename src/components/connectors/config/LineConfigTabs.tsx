import React, { useState } from 'react';
import type { ConnectorConfig } from '../../../types';
import { useLineConnectorActions } from '../../../hooks/useLineConnectorActions';
import { LineMessagingTab } from './LineMessagingTab';
import { LineLiffTab, LineRichMenuTab, LineTesterTab } from './LineSecondaryTabs';

type LineTab = 'messaging' | 'liff' | 'richmenu' | 'tester';

const TABS: Array<{ key: LineTab; label: string }> = [
  { key: 'messaging', label: '1. Messaging API' },
  { key: 'liff', label: '2. LIFF & Login' },
  { key: 'richmenu', label: '3. Rich Menu & CDP' },
  { key: 'tester', label: '4. ทดสอบ Webhook' },
];

interface LineConfigTabsProps {
  form: ConnectorConfig;
  onChange: (patch: Partial<ConnectorConfig>) => void;
  onToggleFeature: (featureKey: string) => void;
  onCopyUrl: (url: string) => void;
}

/** LINE Official Account multi-tab configuration (Messaging API / LIFF / Rich Menu / Tester). */
export const LineConfigTabs: React.FC<LineConfigTabsProps> = ({ form, onChange, onToggleFeature, onCopyUrl }) => {
  const [tab, setTab] = useState<LineTab>('messaging');
  const [showSecret, setShowSecret] = useState(false);
  const actions = useLineConnectorActions();

  return (
    <div className="space-y-3.5 text-xs">
      <div className="flex border-b border-border gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`pb-2 px-2 text-xs font-semibold border-b-2 transition-all ${
              tab === t.key ? 'border-[#06C755] text-[#06C755]' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'messaging' && (
        <LineMessagingTab
          form={form}
          onChange={onChange}
          onCopyUrl={onCopyUrl}
          onVerifyWebhook={() => void actions.verifyWebhook()}
          isVerifying={actions.isVerifying}
          showSecret={showSecret}
          onToggleSecret={() => setShowSecret(!showSecret)}
        />
      )}
      {tab === 'liff' && <LineLiffTab form={form} onChange={onChange} />}
      {tab === 'richmenu' && <LineRichMenuTab form={form} onChange={onChange} onToggleFeature={onToggleFeature} />}
      {tab === 'tester' && <LineTesterTab actions={actions} />}
    </div>
  );
};
