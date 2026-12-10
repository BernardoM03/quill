import './campaignSettings/CampaignSettings.css';

export type SegmentedOption<T extends string | null> = {
  value: T;
  label: string;
  disabled?: boolean;
};

// Two-or-more-way switch: outlined buttons joined edge to edge, the chosen one in accent.
export function SegmentedControl<T extends string | null>({
  label,
  value,
  options,
  onChange,
  disabled = false,
  className = '',
}: {
  label: string;
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className={className ? `segmented ${className}` : 'segmented'} role="radiogroup" aria-label={label}>
      {options.map(option => (
        <button
          key={option.value ?? '__null__'}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          disabled={disabled || option.disabled}
          onClick={() => option.value !== value && onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
