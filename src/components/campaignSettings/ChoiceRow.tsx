import { SegmentedControl } from '../SegmentedControl';
import { useReadOnly } from './ReadOnly';
import { SettingRow } from './SettingRow';

export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  hint: string;
};

// A label with a segmented switch on the right; the hint updates to describe the chosen option.
export function ChoiceRow<T extends string>({ label, value, options, onChange, disabled }: {
  label: string;
  value: T;
  options: ChoiceOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const readOnly = useReadOnly();
  const hint = options.find(o => o.value === value)?.hint ?? '';
  return (
    <SettingRow label={label} hint={hint}>
      <SegmentedControl label={label} value={value} options={options} onChange={onChange} disabled={disabled ?? readOnly} />
    </SettingRow>
  );
}
