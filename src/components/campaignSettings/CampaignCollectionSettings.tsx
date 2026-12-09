import { useState } from 'react';

import { useCollection } from '../../packs/usePacks';
import { suspended } from '../../packs/suspended';
import type { CollectionName } from '../../packs/types';
import { SectionHeader, type SectionMode } from './SectionHeader';
import { refusalText, type SaveAllowed } from './saveAllowed';
import { Toggle } from './Toggle';
import { toggleId } from './toggleId';

// One collection's allowed entries, listed in View mode and toggled in Edit mode.
// requireOne marks collections characters need, where the server refuses turning off the last entry.
// compact uses smaller text and more columns for less common settings.
// allowed holds the saved ids, or null for all.
function CollectionSettingsBody({ collection, caption, noun, requireOne = false, compact = false, allowed, onChange }: {
  collection: CollectionName;
  caption: string;
  noun: string; // plural, lowercase: "species", "skills"
  requireOne?: boolean;
  compact?: boolean;
  allowed: string[] | null;
  onChange: SaveAllowed;
}) {
  const entries = useCollection(collection);
  const [mode, setMode] = useState<SectionMode>('view');

  let body;
  {
    const options = [...entries.values()].map(entry => ({ id: entry.id, label: entry.name }));
    const selected = allowed ?? options.map(option => option.id);
    const allowedOptions = options.filter(option => selected.includes(option.id));
    if (mode === 'edit') body = <ToggleGrid options={options} selectedIds={selected} onChange={onChange} />;
    else body = allowedOptions.length === 0 ? (requireOne
      ? <p className="setting-error">No {noun} allowed. Characters can't be created until one is.</p>
      : <p className="muted">No {noun} allowed.</p>) : (
      <div className="toggle-grid-wrap">
        <div className="toggle-grid">
          {allowedOptions.map(option => <div key={option.id} className="view-cell">{option.label}</div>)}
        </div>
      </div>
    );
  }

  return (
    <div className={`setting-section ${compact ? 'setting-section--compact' : ''}`}>
      <SectionHeader caption={caption} mode={mode} onModeChange={setMode} />
      {body}
    </div>
  );
}

export const CollectionSettings = suspended(CollectionSettingsBody, <p>Loading…</p>);

function ToggleGrid({ options, selectedIds, onChange }: {
  options: { id: string; label: string }[];
  selectedIds: string[];
  onChange: SaveAllowed;
}) {
  // The refused toggle's message, shown inside the cell it came from.
  const [rule, setRule] = useState<{ id: string; text: string } | null>(null);

  const toggle = (id: string) => {
    const next = toggleId(selectedIds, id);
    setRule(null);
    onChange(next).catch(err => setRule({ id, text: refusalText(err) }));
  };

  return (
    <div className="toggle-grid-wrap">
      <div className="toggle-grid">
        {options.map(option => (
          <div key={option.id} className="toggle-cell">
            <Toggle
              label={option.label}
              checked={selectedIds.includes(option.id)}
              onChange={() => toggle(option.id)}
            />
            {rule?.id === option.id && <p className="setting-error toggle-cell__error">{rule.text}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
