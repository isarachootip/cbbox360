import React from 'react';
import { CONNECTOR_CATEGORY_FILTERS, ConnectorCategoryFilter } from '../../domain/connectors/connectorRules';

interface ConnectorCategoryBarProps {
  active: ConnectorCategoryFilter;
  count: number;
  onChange: (filter: ConnectorCategoryFilter) => void;
}

export const ConnectorCategoryBar: React.FC<ConnectorCategoryBarProps> = ({ active, count, onChange }) => (
  <div className="flex items-center justify-between bg-white rounded-card border border-border p-2.5 shadow-card">
    <div className="flex flex-wrap items-center gap-1.5">
      {CONNECTOR_CATEGORY_FILTERS.map((cat) => (
        <button
          key={cat.key}
          onClick={() => onChange(cat.key)}
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${
            active === cat.key ? 'bg-brand text-white font-semibold shadow-xs' : 'text-text-secondary hover:bg-bg-subtle'
          }`}
        >
          {cat.label}
        </button>
      ))}
    </div>
    <span className="text-xs font-mono text-text-secondary px-2">{count} รายการ</span>
  </div>
);
