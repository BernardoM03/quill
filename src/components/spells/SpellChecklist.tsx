import { useId, useMemo, useState } from 'react';

import { RulesText } from '../RulesText';
import './SpellChecklist.css';

export interface ChecklistSpell {
  key: string;
  label: string;
  // 0 for a cantrip.
  level: number;
  school?: string | null;
  description?: string;
}

const LEVEL_NAMES = ['Cantrips', 'Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5', 'Level 6', 'Level 7', 'Level 8', 'Level 9'];
// Lists longer than this get a search box.
const SEARCH_FROM = 12;

const titleCase = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

// Spells as tick boxes grouped by level, with a running count. Once limit are ticked the rest are disabled.
// locked spells show ticked and can't be changed (always prepared), and don't count toward limit.
// Each spell's rules text unfolds under it. Used by the wizard's spell choices and the sheet's Prepare Spells panel.
export function SpellChecklist({ label, spells, selected, limit, onChange, locked = [], lockedNote = 'Always prepared', disabled = false }: {
  // Names the group for screen readers, such as the choice's prompt.
  label: string;
  spells: ChecklistSpell[];
  selected: string[];
  limit: number;
  onChange: (next: string[]) => void;
  locked?: ChecklistSpell[];
  lockedNote?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [onlyChosen, setOnlyChosen] = useState(false);
  // The spell whose rules text is unfolded.
  const [open, setOpen] = useState<string | null>(null);
  const chosen = new Set(selected);
  const full = selected.length >= limit;

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const picked = new Set(selected);
    const shown = [...locked.map(spell => ({ ...spell, locked: true })), ...spells.map(spell => ({ ...spell, locked: false }))]
      .filter(spell => !needle || spell.label.toLowerCase().includes(needle))
      .filter(spell => !onlyChosen || spell.locked || picked.has(spell.key));
    const byLevel = new Map<number, typeof shown>();
    for (const spell of shown) byLevel.set(spell.level, [...(byLevel.get(spell.level) ?? []), spell]);
    return [...byLevel.entries()].sort(([a], [b]) => a - b);
  }, [spells, locked, query, onlyChosen, selected]);

  function toggle(key: string) {
    onChange(chosen.has(key) ? selected.filter(k => k !== key) : [...selected, key]);
  }

  return (
    <div className="spell-checklist" role="group" aria-label={label}>
      <div className="spell-checklist__bar">
        <span className={`spell-checklist__count${full ? ' spell-checklist__count--full' : ''}`} aria-live="polite">
          {selected.length} / {limit} chosen
        </span>
        {spells.length + locked.length > SEARCH_FROM && (
          <input type="search" className="rules-select spell-checklist__search" placeholder="Search spells"
            aria-label={`Search ${label}`} value={query} onChange={event => setQuery(event.target.value)} />
        )}
        <label className="spell-checklist__only">
          <input type="checkbox" checked={onlyChosen} onChange={event => setOnlyChosen(event.target.checked)} />
          Chosen only
        </label>
      </div>
      {groups.length === 0 && <p className="muted spell-checklist__empty">{query ? 'No spells match.' : 'Nothing to choose from.'}</p>}
      {groups.map(([level, list]) => (
        <section key={level} className="spell-checklist__group" aria-labelledby={`${id}-level-${level}`}>
          <h4 id={`${id}-level-${level}`} className="spell-checklist__level">
            {LEVEL_NAMES[level] ?? `Level ${level}`}
            <span className="spell-checklist__level-count">{list.filter(spell => spell.locked || chosen.has(spell.key)).length} chosen</span>
          </h4>
          <ul className="spell-checklist__list">
            {list.map(spell => {
              const ticked = spell.locked || chosen.has(spell.key);
              const unavailable = disabled || spell.locked || (!ticked && full);
              const expanded = open === spell.key;
              return (
                <li key={spell.key} className={`spell-checklist__item${ticked ? ' spell-checklist__item--on' : ''}`}>
                  <div className="spell-checklist__row">
                    <label className="spell-checklist__name">
                      <input type="checkbox" checked={ticked} disabled={unavailable} onChange={() => toggle(spell.key)} />
                      <span>{spell.label}</span>
                    </label>
                    <span className="spell-checklist__tags">
                      {spell.locked ? lockedNote : spell.school ? titleCase(spell.school) : null}
                    </span>
                    {spell.description && (
                      <button type="button" className="spell-checklist__more" aria-expanded={expanded}
                        aria-label={`${expanded ? 'Hide' : 'Show'} ${spell.label} rules`}
                        onClick={() => setOpen(expanded ? null : spell.key)}>
                        {expanded ? '−' : '+'}
                      </button>
                    )}
                  </div>
                  {expanded && spell.description && <RulesText className="spell-checklist__text">{spell.description}</RulesText>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
