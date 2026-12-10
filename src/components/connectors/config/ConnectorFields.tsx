import React from 'react';

export type FieldAccent = 'line' | 'brand';

const FOCUS: Record<FieldAccent, string> = {
  line: 'focus:border-[#06C755]',
  brand: 'focus:border-brand',
};

const LABEL_CLASS = 'block text-text-secondary font-medium mb-1';

interface ConnectorTextFieldProps {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  accent?: FieldAccent;
  type?: 'text' | 'password';
  required?: boolean;
  mono?: boolean;
  multiline?: boolean;
  placeholder?: string;
}

/** Labeled connector input (text / password / 2-row textarea) with CB360 connector styling. */
export const ConnectorTextField: React.FC<ConnectorTextFieldProps> = ({
  label,
  value,
  onChange,
  accent = 'brand',
  type = 'text',
  required,
  mono = true,
  multiline,
  placeholder,
}) => {
  const base = `w-full px-3 py-1.5 border border-border rounded-lg focus:outline-none ${FOCUS[accent]}`;
  const font = mono ? 'font-mono' : 'font-medium';
  return (
    <div>
      <label className={LABEL_CLASS}>{label}</label>
      {multiline ? (
        <textarea
          rows={2}
          required={required}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange?.(e.target.value)}
          className={`${base} ${mono ? 'font-mono text-[11px]' : ''} resize-none`}
        />
      ) : (
        <input
          type={type}
          required={required}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange?.(e.target.value)}
          className={`${base} ${font}`}
        />
      )}
    </div>
  );
};

/** Read-only derived value (e.g. LIFF endpoint URL). */
export const ConnectorReadOnlyField: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <label className={LABEL_CLASS}>{label}</label>
    <input
      type="text"
      readOnly
      value={value}
      className="w-full px-3 py-1.5 bg-bg-muted border border-border rounded-lg font-mono text-[11px] text-text-secondary"
    />
  </div>
);
