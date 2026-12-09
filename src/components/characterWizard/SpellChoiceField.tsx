import type { CharacterChoice } from '../../api/characters';
import { SpellChecklist } from '../spells/SpellChecklist';

// A spells choice (the Spellcasting feature's cantrips, spellbook or known spells) as a checklist grouped by level.
// field is the choice's draft field, such as 'classChoice:spellcasting-cantrips'.
export function SpellChoiceField({ choice, value, onChoose, errors }: {
  choice: CharacterChoice;
  value: string | string[] | undefined;
  onChoose: (choiceId: string, value: string | string[]) => void;
  errors: string[];
}) {
  const picked = Array.isArray(value) ? value : value ? [value] : [];
  const spells = choice.options.map(option => ({
    key: option.key, label: option.label, level: option.level ?? 0, school: option.school, description: option.description,
  }));
  return (
    <div className="pick-choice">
      <span className="pick-choice__prompt">
        {choice.prompt}
        <span className="setting-hint"> (choose {choice.count})</span>
      </span>
      {choice.options.length === 0
        ? <p className="setting-hint">This campaign allows no spells for this choice. Ask your GM.</p>
        : <SpellChecklist label={choice.prompt} spells={spells} selected={picked} limit={choice.count}
            onChange={next => onChoose(choice.id, next)} />}
      {errors.map(message => <p key={message} className="campaign-name__error">{message}</p>)}
    </div>
  );
}
