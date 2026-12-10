import { useMemo, useState } from 'react';

import {
  cancelScrollRequest, giveScroll, applyScroll, type ScrollPurpose, type SheetSpellsUpdate, type SpellScroll,
} from '../../api/spells';
import { useCollection } from '../../packs/usePacks';
import { suspended } from '../../packs/suspended';
import { RulesText } from '../RulesText';
import { scrollLevel, titleCase } from './scrollText';
import { SidePanel } from './SidePanel';
import '../DeleteCampaignDialog.css';
import './Sheet.css';

function errorMessage(err: unknown, fallback: string): string {
  return (err as { response?: { data?: { error?: string } } }).response?.data?.error ?? fallback;
}

const LEVEL_LABELS = ['Cantrip', '1st level', '2nd level', '3rd level', '4th level', '5th level', '6th level', '7th level', '8th level', '9th level'];
const ABILITY_NAMES: Record<string, string> = {
  STR: 'Strength', DEX: 'Dexterity', CON: 'Constitution', INT: 'Intelligence', WIS: 'Wisdom', CHA: 'Charisma',
};

function PanelHeader({ title, onClose }: {
  title: string,
  onClose: () => void,
}) {
  return (
    <div className="rest-dialog__header">
      <h2 className="delete-dialog__title">{title}</h2>
      <button type="button" className="rest-dialog__close" aria-label="Close" onClick={onClose}>×</button>
    </div>
  );
}

// Using a scroll in two steps: pick cast or copy, then confirm that the scroll will be used up.
// Under Scroll Approval the request waits for the GM; otherwise it happens at once and the GM is told.
// A scroll already waiting can have its request withdrawn here.
export function UseScrollPanel({ scroll, approvalRequired, keepsSpellbook, spellcastingAbility, onUsed, onChanged, onClose }: {
  scroll: SpellScroll,
  approvalRequired: boolean,
  // The character's class keeps a spellbook (Wizard), so copying is offered.
  keepsSpellbook: boolean,
  // For the ability check a too-high spell needs, such as "INT".
  spellcastingAbility: string | null,
  // The sheet's spells after a use that happened at once.
  onUsed: (update: SheetSpellsUpdate) => void,
  // Reloads the scroll list after any change.
  onChanged: () => void,
  onClose: () => void,
}) {
  const options = scroll.options;
  const firstAllowed: ScrollPurpose | null = options?.learn.allowed && keepsSpellbook ? 'learn' : options?.cast.allowed ? 'cast' : null;
  const [purpose, setPurpose] = useState<ScrollPurpose | null>(firstAllowed);
  const [step, setStep] = useState<'choose' | 'confirm' | 'done'>('choose');
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkDc = options?.cast.checkDc;
  const action = purpose === 'learn' ? `copy ${scroll.spellName} into your spellbook` : `cast ${scroll.spellName}`;

  function confirm() {
    if (!purpose) return;
    setBusy(true);
    setError(null);
    applyScroll(scroll.id, purpose)
      .then(response => {
        if (response.spells) onUsed({ spells: response.spells, spellPreparation: response.spellPreparation });
        setResult(response.scroll.status === 'pending'
          ? `Sent to your GM. The scroll stays with you until they approve you to ${action}.`
          : purpose === 'learn'
            ? `${scroll.spellName} is now in your spellbook, and the scroll is gone. Your GM has been told.`
            : `You cast ${scroll.spellName}, and the scroll crumbles to dust. Your GM has been told.`);
        setStep('done');
        onChanged();
      })
      .catch(err => setError(errorMessage(err, 'Could not use the scroll.')))
      .finally(() => setBusy(false));
  }

  function withdraw() {
    setBusy(true);
    setError(null);
    cancelScrollRequest(scroll.id)
      .then(() => { onChanged(); onClose(); })
      .catch(err => setError(errorMessage(err, 'Could not withdraw the request.')))
      .finally(() => setBusy(false));
  }

  const choice = (value: ScrollPurpose, label: string, option: { allowed: boolean, problem: string | null } | undefined) => (
    <label className="rest-dialog__radio">
      <input type="radio" name="scroll-purpose" checked={purpose === value} disabled={!option?.allowed}
        onChange={() => setPurpose(value)} />
      <span>{label}{!option?.allowed && option?.problem && <span className="rest-dialog__aside">{option.problem}</span>}</span>
    </label>
  );

  return (
    <SidePanel label={scroll.name} term="spell scroll" onClose={onClose}>
      <PanelHeader title={scroll.name} onClose={onClose} />
      <p className="info-panel__meta">{scrollLevel(scroll)}{scroll.rarity ? ` · ${titleCase(scroll.rarity)}` : ''}</p>
      <div className="delete-dialog__body rest-dialog__body">
        {scroll.description && <RulesText>{scroll.description}</RulesText>}
        {(scroll.saveDc != null || scroll.attackBonus != null) && (
          <p className="setting-hint">
            Cast from this scroll, the spell uses save DC {scroll.saveDc ?? '—'} and attack bonus
            {' '}{scroll.attackBonus != null ? `+${scroll.attackBonus}` : '—'}, and needs no Material components.
          </p>
        )}

        {scroll.status === 'pending' && step !== 'done' && (
          <p className="rest-dialog__result" role="status">
            Waiting for your GM to approve: you asked to {scroll.purpose === 'learn' ? 'copy it into your spellbook' : 'cast it'}.
          </p>
        )}

        {scroll.status === 'held' && step === 'choose' && (
          <>
            <h3 className="rest-dialog__heading">Use the Scroll</h3>
            {choice('cast', `Cast ${scroll.spellName}`, options?.cast)}
            {keepsSpellbook && choice('learn', 'Copy it into your spellbook', options?.learn)}
            {purpose === 'cast' && checkDc != null && (
              <p className="setting-hint">
                This spell is above the levels you can cast. Casting it takes a DC {checkDc}
                {' '}{spellcastingAbility ? `${ABILITY_NAMES[spellcastingAbility] ?? spellcastingAbility} ` : ''}check,
                and the scroll is used up even if it fails.
              </p>
            )}
            {!firstAllowed && <p className="delete-dialog__error">This character can’t use this scroll.</p>}
          </>
        )}

        {step === 'confirm' && (
          <>
            <h3 className="rest-dialog__heading">Confirm</h3>
            <p>
              Are you sure you want to {action}? <strong>The scroll will be used up.</strong>
            </p>
            <p className="setting-hint">
              {approvalRequired
                ? 'Your GM approves scroll use in this campaign, so they’ll be asked first. Nothing happens until they do.'
                : 'Your GM will be told that you used it.'}
            </p>
          </>
        )}

        {step === 'done' && result && <p className="rest-dialog__result" role="status">{result}</p>}
      </div>
      {error && <p className="delete-dialog__error">{error}</p>}
      <div className="delete-dialog__actions">
        {step === 'done' ? (
          <button type="button" className="setting-button" autoFocus onClick={onClose}>Done</button>
        ) : scroll.status === 'pending' ? (
          <>
            <button type="button" className="setting-button setting-button--quiet rest-dialog__cancel" disabled={busy} onClick={onClose}>Close</button>
            <button type="button" className="setting-button setting-button--quiet" disabled={busy} onClick={withdraw}>
              {busy ? 'Withdrawing…' : 'Withdraw Request'}
            </button>
          </>
        ) : step === 'choose' ? (
          <>
            <button type="button" className="setting-button setting-button--quiet rest-dialog__cancel" onClick={onClose}>Cancel</button>
            <button type="button" className="setting-button" disabled={!purpose} onClick={() => setStep('confirm')}>Continue</button>
          </>
        ) : (
          <>
            <button type="button" className="setting-button setting-button--quiet rest-dialog__cancel" disabled={busy}
              onClick={() => setStep('choose')}>Back</button>
            <button type="button" className="setting-button setting-button--danger" disabled={busy} onClick={confirm}>
              {busy ? 'Using…' : approvalRequired ? 'Ask GM to Use Scroll' : 'Use Scroll'}
            </button>
          </>
        )}
      </div>
    </SidePanel>
  );
}

const SHOWN_RESULTS = 40;

// The GM's panel for giving the character a Spell Scroll of any installed spell.
// Spells on the character's class list are marked, since only those can be cast from a scroll.
function GiveScrollPanelBody({ characterId, characterName, classId, className, onGiven, onClose }: {
  characterId: string,
  characterName: string,
  classId: string | null,
  className: string | null,
  onGiven: () => void,
  onClose: () => void,
}) {
  const spells = useCollection('spells');
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<string>('all');
  const [onList, setOnList] = useState(!!classId);
  const [busy, setBusy] = useState<string | null>(null);
  const [given, setGiven] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...spells.values()]
      .filter(spell => !needle || spell.name.toLowerCase().includes(needle))
      .filter(spell => level === 'all' || String(spell.level) === level)
      .filter(spell => !onList || !classId || spell.sourceIds.includes(classId))
      .sort((first, second) => first.level - second.level || first.name.localeCompare(second.name));
  }, [spells, query, level, onList, classId]);

  function give(spellId: string, name: string) {
    setBusy(spellId);
    setError(null);
    giveScroll(characterId, spellId)
      .then(() => { setGiven(list => [`Spell Scroll (${name})`, ...list]); onGiven(); })
      .catch(err => setError(errorMessage(err, 'Could not give the scroll.')))
      .finally(() => setBusy(null));
  }

  return (
    <SidePanel label="Give Spell Scroll" term="spell scroll" onClose={onClose}>
      <PanelHeader title="Give Spell Scroll" onClose={onClose} />
      <div className="delete-dialog__body rest-dialog__body">
        <p>Choose a spell to give {characterName} as a Spell Scroll. It appears in their inventory at once.</p>
        <div className="scroll-give__filters">
          <input type="search" className="rules-select scroll-give__search" placeholder="Search spells" aria-label="Search spells"
            value={query} onChange={event => setQuery(event.target.value)} autoFocus />
          <select className="rules-select" aria-label="Spell level" value={level} onChange={event => setLevel(event.target.value)}>
            <option value="all">Any level</option>
            {LEVEL_LABELS.map((label, i) => <option key={label} value={String(i)}>{i === 0 ? 'Cantrip' : `Level ${i}`}</option>)}
          </select>
        </div>
        {classId && (
          <label className="rest-dialog__check">
            <input type="checkbox" checked={onList} onChange={event => setOnList(event.target.checked)} />
            <span>Only {className ?? 'their class'} spells <span className="rest-dialog__aside">Other spells can’t be cast from a scroll, but you can still give them.</span></span>
          </label>
        )}
        {matches.length === 0 && <p className="muted">No spells match.</p>}
        <ul className="scroll-give__list">
          {matches.slice(0, SHOWN_RESULTS).map(spell => (
            <li key={spell.id} className="scroll-give__item">
              <span className="scroll-give__name">
                {spell.name}
                <span className="scroll-give__meta">
                  {spell.level === 0 ? 'Cantrip' : `Level ${spell.level}`}
                  {classId && !spell.sourceIds.includes(classId) && ` · not a ${className ?? 'class'} spell`}
                </span>
              </span>
              <button type="button" className="setting-button setting-button--quiet" disabled={busy !== null}
                onClick={() => give(spell.id, spell.name)}>
                {busy === spell.id ? 'Giving…' : 'Give'}
              </button>
            </li>
          ))}
        </ul>
        {matches.length > SHOWN_RESULTS && (
          <p className="setting-hint">Showing {SHOWN_RESULTS} of {matches.length}. Search to narrow the list.</p>
        )}
        {given.length > 0 && (
          <p className="rest-dialog__result" role="status">Given: {given.join(', ')}.</p>
        )}
      </div>
      {error && <p className="delete-dialog__error">{error}</p>}
      <div className="delete-dialog__actions">
        <button type="button" className="setting-button" onClick={onClose}>Done</button>
      </div>
    </SidePanel>
  );
}

export const GiveScrollPanel = suspended(GiveScrollPanelBody);
