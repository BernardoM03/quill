import type { CampaignRules } from '../../datatypes/campaignRules';
import { useReadOnly } from './ReadOnly';
import { SettingRow } from './SettingRow';
import { numberOptions } from './NumberRow';

// The six scores every player assigns under Shared Manual, highest first.
export function SharedScoresRow({ scores, range, onChange, disabled }: {
  scores: CampaignRules['sharedScores'];
  range: { min: number; max: number };
  onChange: (scores: CampaignRules['sharedScores']) => void;
  disabled?: boolean;
}) {
  const readOnly = useReadOnly();
  // Mapping a 6-tuple keeps 6 entries; TypeScript just can't see that through map and sort.
  const setScore = (index: number, value: number) =>
    onChange(scores.map((n, i) => (i === index ? value : n)).sort((a, b) => b - a) as CampaignRules['sharedScores']);

  return (
    <SettingRow label="Shared Scores" hint="Each player assigns these six to their abilities." subrow>
      <div className="shared-scores">
        {scores.map((score, i) => (
          <select
            key={i}
            className="rules-select"
            aria-label={`Score ${i + 1}`}
            value={score}
            disabled={disabled ?? readOnly}
            onChange={event => setScore(i, Number(event.target.value))}
          >
            {numberOptions(range.min, range.max)}
          </select>
        ))}
      </div>
    </SettingRow>
  );
}
