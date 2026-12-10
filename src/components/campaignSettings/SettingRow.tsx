import type { ReactNode } from 'react';
import './CampaignSettings.css';

// A labelled row with an optional muted hint underneath and a control on the right.
export function SettingRow({ label, hint, subrow = false, children }: {
  label: string;
  hint?: string;
  subrow?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={subrow ? 'setting-row rules-subrow' : 'setting-row'}>
      <span className="setting-label">
        <span>{label}</span>
        {hint && <span className="setting-hint">{hint}</span>}
      </span>
      {children}
    </div>
  );
}
