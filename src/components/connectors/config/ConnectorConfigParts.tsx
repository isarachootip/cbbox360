import React from 'react';
import { Copy, RefreshCw } from 'lucide-react';
import type { ConnectorConfig } from '../../../types';
import type { FieldAccent } from './ConnectorFields';

type Feature = ConnectorConfig['features'][number];

interface FeatureToggleListProps {
  features: Feature[];
  onToggle: (featureKey: string) => void;
  accent: FieldAccent;
}

const CHECKBOX: Record<FieldAccent, string> = {
  line: 'w-4 h-4 text-[#06C755] rounded border-border focus:ring-[#06C755]',
  brand: 'w-4 h-4 text-brand rounded border-border focus:ring-brand',
};

export const FeatureToggleList: React.FC<FeatureToggleListProps> = ({ features, onToggle, accent }) => (
  <div className="space-y-1.5">
    {features.map((feat) => (
      <label
        key={feat.key}
        className="flex items-center justify-between p-2 rounded-lg border border-border hover:bg-bg-subtle cursor-pointer transition-colors"
      >
        <span className="text-text-primary font-medium">{feat.label}</span>
        <input type="checkbox" checked={feat.enabled} onChange={() => onToggle(feat.key)} className={CHECKBOX[accent]} />
      </label>
    ))}
  </div>
);

interface WebhookUrlBoxProps {
  url: string;
  onCopy: (url: string) => void;
  /** When provided, renders the LINE variant with SSL badge + Verify Webhook button. */
  verify?: { onVerify: () => void; isVerifying: boolean };
}

export const WebhookUrlBox: React.FC<WebhookUrlBoxProps> = ({ url, onCopy, verify }) => (
  <div className={`p-3 bg-bg-muted rounded-lg border border-border ${verify ? 'space-y-2' : 'space-y-1.5'}`}>
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="font-bold text-text-primary">Webhook URL</span>
        {verify && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Active (SSL)</span>
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {verify && (
          <button
            type="button"
            onClick={verify.onVerify}
            disabled={verify.isVerifying}
            className="text-[#06C755] hover:underline font-semibold flex items-center gap-1 text-[11px]"
          >
            <RefreshCw className={`w-3 h-3 ${verify.isVerifying ? 'animate-spin' : ''}`} />
            <span>Verify Webhook</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onCopy(url)}
          className="text-brand hover:underline font-semibold flex items-center gap-1 text-[11px]"
        >
          <Copy className="w-3 h-3" />
          <span>Copy</span>
        </button>
      </div>
    </div>
    <input
      type="text"
      readOnly
      value={url}
      className="w-full px-3 py-1.5 bg-white border border-border rounded font-mono text-[11px] text-text-secondary"
    />
  </div>
);
