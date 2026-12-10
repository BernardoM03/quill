import { useEffect, useState } from 'react';

import { getSpellOptions, savePreparedSpells, type SheetSpellsUpdate, type SpellOptions, type SpellView } from '../../api/spells';
import { SpellChecklist } from '../spells/SpellChecklist';
import { SidePanel } from './SidePanel';
import '../DeleteCampaignDialog.css';
import './Sheet.css';

function errorMessage(err: unknown, fallback: string): string {
  return (err as { response?: { data?: { error?: string } } }).response?.data?.error ?? fallback;
}

const toChecklist = (spell: SpellView) => ({ key: spell.id, label: spell.name, level: spell.level, school: spell.school, description: spell.description });

// The Prepare Spells checklist beside the sheet, for classes that prepare after rests.
// Changes stay local until Save, which replaces today's prepared spells.
export function PrepareSpellsPanel({ characterId, className, canEdit, onSaved, onClose }: {
  characterId: string,
  // The class's name for the intro, such as "Cleric".
  className: string | null,
  canEdit: boolean,
  onSaved: (update: SheetSpellsUpdate) => void,
  onClose: () => void,
}) {
  const [options, setOptions] = useState<SpellOptions | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getSpellOptions(characterId)
      .then(loaded => { setOptions(loaded); setSelected(loaded.prepared); })
      .catch(err => setLoadError(errorMessage(err, 'Could not load the spells you can prepare.')));
  }, [characterId]);

  const changed = !!options && (selected.length !== options.prepared.length || selected.some(id => !options.prepared.includes(id)));

  function save() {
    setBusy(true);
    setError(null);
    savePreparedSpells(characterId, selected)
      .then(update => { onSaved(update); onClose(); })
      .catch(err => setError(errorMessage(err, 'Could not save your prepared spells.')))
      .finally(() => setBusy(false));
  }

  const intro = options?.mode === 'spellbook'
    ? 'Choose which spells from your spellbook are prepared. You can change the list when you finish a Long Rest.'
    : `Choose the ${className ?? 'class'} spells you have prepared. You can change them when you finish a Long Rest.`;

  return (
    <SidePanel label="Prepare Spells" term="prepared spell" onClose={onClose}>
      <div className="rest-dialog__header">
        <h2 className="delete-dialog__title">Prepare Spells</h2>
        <button type="button" className="rest-dialog__close" aria-label="Close" onClick={onClose}>×</button>
      </div>
      <div className="delete-dialog__body rest-dialog__body">
        {loadError && <p className="delete-dialog__error">{loadError}</p>}
        {!options && !loadError && <p className="muted">Loading…</p>}
        {options && (
          <>
            <p>{intro}</p>
            {options.alwaysPrepared.length > 0 && (
              <p className="setting-hint">Spells your features keep prepared are ticked and don’t count toward your {options.limit}.</p>
            )}
            {options.options.length === 0 && options.alwaysPrepared.length === 0 ? (
              <p className="muted">{options.mode === 'spellbook'
                ? 'Your spellbook has no spells you can prepare yet.'
                : 'This campaign allows none of your class’s spells at levels you can cast.'}</p>
            ) : (
              <SpellChecklist label="Prepared spells" spells={options.options.map(toChecklist)}
                locked={options.alwaysPrepared.map(toChecklist)} selected={selected} limit={options.limit}
                onChange={setSelected} disabled={!canEdit || busy} />
            )}
          </>
        )}
      </div>
      {error && <p className="delete-dialog__error">{error}</p>}
      <div className="delete-dialog__actions">
        <button type="button" className="setting-button setting-button--quiet rest-dialog__cancel" disabled={busy} onClick={onClose}>
          {canEdit ? 'Cancel' : 'Close'}
        </button>
        {canEdit && options && (
          <button type="button" className="setting-button" disabled={busy || !changed} onClick={save}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        )}
      </div>
    </SidePanel>
  );
}
