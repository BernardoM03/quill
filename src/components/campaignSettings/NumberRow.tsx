import { useReadOnly } from './ReadOnly';
import { SettingRow } from './SettingRow';

export function numberOptions(min: number, max: number) {
  return Array.from({ length: max - min + 1 }, (_, i) => {
    const n = min + i;
    return <option key={n} value={n}>{n}</option>;
  });
}

// A row with a dropdown of whole numbers from min to max.
export function NumberRow({ label, hint, value, min, max, onChange, subrow = false, disabled }: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  subrow?: boolean;
  disabled?: boolean;
}) {
  const readOnly = useReadOnly();
  return (
    <SettingRow label={label} hint={hint} subrow={subrow}>
      <select className="rules-select" aria-label={label} value={value} disabled={disabled ?? readOnly} onChange={event => onChange(Number(event.target.value))}>
        {numberOptions(min, max)}
      </select>
    </SettingRow>
  );
}
