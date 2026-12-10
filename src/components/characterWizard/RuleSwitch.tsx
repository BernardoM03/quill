import { SegmentedControl } from '../SegmentedControl';

// One rule's options side by side, with options outside allowed greyed out.
export function RuleSwitch<T extends string>({ label, options, value, allowed, onChange }: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  // Every option is allowed when omitted.
  allowed?: T[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="rule-switch">
      <span className="setting-caption">{label}</span>
      <SegmentedControl
        label={label}
        value={value}
        options={options.map(option => ({
          ...option,
          disabled: option.value !== value && allowed !== undefined && !allowed.includes(option.value),
        }))}
        onChange={onChange}
      />
    </div>
  );
}
