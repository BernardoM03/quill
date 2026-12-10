import { Fragment, useState, type ReactNode } from 'react';

import type { CharacterSummary, PlayState, SheetFeature, SheetSpell } from '../../api/characters';
import type { CharacterScrolls } from '../../api/spells';
import { useEntry } from '../../packs/usePacks';
import { suspended } from '../../packs/suspended';
import { RulesText } from '../RulesText';
import type { SheetInfo } from './InfoPanel';
import { InventoryTab } from './InventoryTab';
import { Pips, type PlayChange } from './SheetPlay';
import { SheetTerm } from './SheetTerm';
import './Sheet.css';

type TabId = 'actions' | 'spells' | 'inventory' | 'features' | 'background' | 'notes' | 'extras';

const TABS: [TabId, string][] = [
  ['actions', 'Actions'], ['spells', 'Spells'], ['inventory', 'Inventory'], ['features', 'Features'],
  ['background', 'Background'], ['notes', 'Notes'], ['extras', 'Extras'],
];

const ORDINALS = ['Cantrips', '1st Level', '2nd Level', '3rd Level', '4th Level', '5th Level', '6th Level', '7th Level', '8th Level', '9th Level'];
const RECHARGE: Record<string, string> = { long: 'Long Rest', short: 'Short Rest', dawn: 'Dawn', none: 'Never' };
const ACTIVATION: Record<string, string> = {
  action: 'Action', bonusAction: 'Bonus Action', reaction: 'Reaction', free: 'Free', special: 'Special', passive: 'Passive',
};
// The actions any character can take in combat, per SRD 5.2.
const COMBAT_ACTIONS = ['Attack', 'Dash', 'Disengage', 'Dodge', 'Help', 'Hide', 'Influence', 'Magic', 'Ready', 'Search', 'Study', 'Utilize'];

const signed = (n: number | null | undefined) => (n == null ? '—' : n >= 0 ? `+${n}` : `${n}`);

// A row of filter chips, the first being "All".
function Filters<T extends string>({ options, value, onChange }: {
  options: [T, string][],
  value: T,
  onChange: (v: T) => void,
}) {
  return (
    <div className="details-filters" role="group" aria-label="Filter">
      {options.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={value === id}
          className={`details-chip${value === id ? ' details-chip--on' : ''}`} onClick={() => onChange(id)}>{label}</button>
      ))}
    </div>
  );
}

function Section({ title, aside, children }: {
  title: string,
  aside?: ReactNode,
  children: ReactNode,
}) {
  return (
    <section className="details-section">
      <h3 className="details-section__title">{title}{aside && <span className="details-section__aside">{aside}</span>}</h3>
      {children}
    </section>
  );
}

// Remaining uses of a limited-use feature, as tick boxes for a few or a − / + counter for a pool (Lay On Hands).
function Uses({ feature, state, canEdit, onChange }: {
  feature: SheetFeature,
  state: PlayState,
  canEdit: boolean,
  onChange: PlayChange,
}) {
  const uses = feature.uses!;
  const spent = state.featureUses[feature.id] ?? 0;
  const set = (n: number) => {
    const featureUses = { ...state.featureUses, [feature.id]: n };
    onChange({ featureUses }, { featureUses: { [feature.id]: n } });
  };
  const recharge = RECHARGE[uses.recharge ?? ''] ?? uses.recharge;
  return (
    <div className="details-uses">
      {uses.pool || uses.max > 10 ? (
        <span className="details-uses__pool">
          {canEdit && <button type="button" className="sheet-step" aria-label={`Spend 1 ${feature.name}`} disabled={spent >= uses.max} onClick={() => set(spent + 1)}>−</button>}
          <span><strong>{uses.max - spent}</strong> / {uses.max}</span>
          {canEdit && <button type="button" className="sheet-step" aria-label={`Regain 1 ${feature.name}`} disabled={spent <= 0} onClick={() => set(spent - 1)}>+</button>}
        </span>
      ) : (
        <Pips label={`${feature.name} uses spent`} total={uses.max} filled={spent} disabled={!canEdit} onChange={set} />
      )}
      {recharge && (
        <span className="details-uses__recharge">
          {recharge}{uses.shortRecover ? ` (Short Rest: +${uses.shortRecover})` : ''}
        </span>
      )}
    </div>
  );
}

// A name that toggles its rules text in the panel beside the sheet.
function InfoButton({ info, openInfo, onInfo }: {
  info: SheetInfo,
  openInfo: string | null,
  onInfo: (info: SheetInfo | null) => void,
}) {
  const open = openInfo === info.id;
  return (
    <button type="button" className={`details-feature__name${open ? ' details-feature__name--on' : ''}`}
      aria-haspopup="dialog" aria-expanded={open} onClick={() => onInfo(open ? null : info)}>{info.title}</button>
  );
}

// One feature with its source and any uses.
function FeatureEntry({ feature, state, canEdit, onChange, meta, ...info }: {
  feature: SheetFeature,
  state: PlayState,
  canEdit: boolean,
  onChange: PlayChange,
  meta?: string,
  openInfo: string | null,
  onInfo: (info: SheetInfo | null) => void,
}) {
  return (
    <li className="details-feature">
      <div className="details-feature__head">
        <InfoButton {...info} info={{ id: feature.id, title: feature.name, meta, text: feature.description ?? '' }} />
        {meta && <span className="details-feature__meta">{meta}</span>}
      </div>
      {feature.uses && <Uses feature={feature} state={state} canEdit={canEdit} onChange={onChange} />}
    </li>
  );
}

function sourceLabel(feature: SheetFeature): string {
  if (feature.source === 'species') return 'Species trait';
  if (feature.source === 'feat') return 'Origin feat';
  return `${feature.source === 'subclass' ? 'Subclass' : 'Class'} · Level ${feature.level ?? 1}`;
}

type ActionFilter = 'all' | 'action' | 'bonusAction' | 'reaction' | 'other' | 'limited';

function ActionsTab({ character, canEdit, onChange, openInfo, onInfo }: {
  character: CharacterSummary,
  canEdit: boolean,
  onChange: PlayChange,
  openInfo: string | null,
  onInfo: (info: SheetInfo | null) => void,
}) {
  const [filter, setFilter] = useState<ActionFilter>('all');
  const { state } = character;
  const actionable = character.features.filter(feature => feature.activation !== 'passive' || feature.uses);
  const shown = actionable.filter(feature =>
    filter === 'all' ? true :
    filter === 'limited' ? !!feature.uses :
    filter === 'other' ? !['action', 'bonusAction', 'reaction'].includes(feature.activation) :
    feature.activation === filter);
  const str = character.abilities?.STR?.currentModifier ?? null;
  const prof = character.stats?.proficiencyBonus ?? null;

  return (
    <>
      <Filters<ActionFilter> value={filter} onChange={setFilter} options={[
        ['all', 'All'], ['action', 'Action'], ['bonusAction', 'Bonus Action'], ['reaction', 'Reaction'], ['other', 'Other'], ['limited', 'Limited Use'],
      ]} />
      {(filter === 'all' || filter === 'action') && (
        <Section title="Attacks">
          <table className="details-table">
            <thead><tr><th>Attack</th><th>Range</th><th>Hit</th><th>Damage</th></tr></thead>
            <tbody>
              <tr>
                <td><strong><SheetTerm term="Unarmed Strike">Unarmed Strike</SheetTerm></strong><span className="details-table__sub">Melee attack</span></td>
                <td>5 ft</td>
                <td className="details-table__num">{signed(str != null && prof != null ? str + prof : null)}</td>
                <td className="details-table__num">{str != null ? `${Math.max(1, 1 + str)} Bludgeoning` : '—'}</td>
              </tr>
            </tbody>
          </table>
          <p className="details-empty">Weapon attacks will appear here once inventory is tracked.</p>
        </Section>
      )}
      {shown.length > 0 && (
        <Section title="Features">
          <ul className="details-features">
            {shown.map(feature => (
              <FeatureEntry key={feature.id} feature={feature} state={state} canEdit={canEdit} onChange={onChange}
                meta={ACTIVATION[feature.activation]} openInfo={openInfo} onInfo={onInfo} />
            ))}
          </ul>
        </Section>
      )}
      {(filter === 'all' || filter === 'action') && (
        <Section title="Actions in Combat">
          <p className="details-combat">
            {COMBAT_ACTIONS.map((action, i) => (
              <Fragment key={action}>{i > 0 && ', '}<SheetTerm term={action}>{action}</SheetTerm></Fragment>
            ))}
          </p>
        </Section>
      )}
      {shown.length === 0 && filter !== 'all' && filter !== 'action' && <p className="details-empty">Nothing here for this character.</p>}
    </>
  );
}

function SpellsTab({ character, canEdit, onChange, openInfo, onInfo, onPrepare }: {
  character: CharacterSummary,
  canEdit: boolean,
  onChange: PlayChange,
  openInfo: string | null,
  onInfo: (info: SheetInfo | null) => void,
  onPrepare?: () => void,
}) {
  const { state, spells, spellPreparation: preparation } = character;
  const casting = character.stats?.spellcasting;
  const slotLevels = Object.keys(state.spellSlots).sort();
  const levels = [...new Set(spells.map(spell => spell.level))].sort((a, b) => a - b);
  const [filter, setFilter] = useState<string>('all');
  const setSlot = (level: string, spent: number) => onChange(
    { spellSlots: { ...state.spellSlots, [level]: { ...state.spellSlots[level], spent } } }, { spentSlots: { [level]: spent } });

  if (!casting && spells.length === 0 && slotLevels.length === 0 && !state.pactSlots) {
    return <p className="details-empty">This character doesn’t cast spells.</p>;
  }
  return (
    <>
      {casting && (
        <p className="details-casting">
          Spellcasting ability <strong>{casting.ability}</strong> · Save DC <strong>{casting.saveDc ?? '—'}</strong> · Attack <strong>{signed(casting.attackBonus)}</strong>
        </p>
      )}
      {preparation && (
        <div className="details-prepare">
          <span>
            Prepared <strong className={preparation.preparedCount > preparation.limit ? 'details-prepare--over' : undefined}>
              {preparation.preparedCount} / {preparation.limit}
            </strong>
            <span className="muted"> {preparation.mode === 'spellbook' ? 'from your spellbook' : 'from your class list'}</span>
          </span>
          {canEdit && <button type="button" className="setting-button setting-button--quiet" onClick={onPrepare}>Prepare Spells</button>}
        </div>
      )}
      {(slotLevels.length > 0 || state.pactSlots) && (
        <Section title="Spell Slots" aside="ticked: used">
          <div className="details-slots">
            {slotLevels.map(level => (
              <span key={level} className="details-slots__row">
                <span className="details-slots__level">{ORDINALS[Number(level)].replace(' Level', '')}</span>
                <Pips label={`Level ${level} slots used`} total={state.spellSlots[level].total} filled={state.spellSlots[level].spent}
                  disabled={!canEdit} onChange={spent => setSlot(level, spent)} />
              </span>
            ))}
            {state.pactSlots && (
              <span className="details-slots__row">
                <span className="details-slots__level">Pact ({ORDINALS[state.pactSlots.slotLevel].replace(' Level', '')})</span>
                <Pips label="Pact slots used" total={state.pactSlots.total} filled={state.pactSlots.spent} disabled={!canEdit}
                  onChange={spent => onChange({ pactSlots: { ...state.pactSlots!, spent } }, { spentPactSlots: spent })} />
              </span>
            )}
          </div>
        </Section>
      )}
      {spells.length > 0 && (
        <Filters value={filter} onChange={setFilter}
          options={[['all', 'All'], ...levels.map(l => [String(l), l === 0 ? 'Cantrips' : ORDINALS[l].replace(' Level', '')] as [string, string])]} />
      )}
      {levels.filter(l => filter === 'all' || String(l) === filter).map(level => (
        <Section key={level} title={ORDINALS[level]}>
          <SpellTable spells={spells.filter(spell => spell.level === level)} openInfo={openInfo} onInfo={onInfo} />
        </Section>
      ))}
      {spells.length === 0 && (
        <p className="details-empty">
          {preparation?.mode === 'daily'
            ? 'No spells prepared yet. Use Prepare Spells to choose today’s spells.'
            : 'Spells picked in the Character Wizard will appear here.'}
        </p>
      )}
    </>
  );
}

// The line under a spell's name in the side panel, such as "1st Level · Evocation · Concentration".
function spellMeta(spell: SheetSpell, tags: string): string {
  return [ORDINALS[spell.level]?.replace('Cantrips', 'Cantrip'), tags, spell.castingTime, spell.range, spell.duration].filter(Boolean).join(' · ');
}

function SpellTable({ spells, ...info }: {
  spells: SheetSpell[],
  openInfo: string | null,
  onInfo: (info: SheetInfo | null) => void,
}) {
  return (
    <table className="details-table details-table--spells">
      <thead><tr><th>Name</th><th>Time</th><th>Range</th><th>Duration</th></tr></thead>
      <tbody>
        {spells.map(spell => {
          const tags = [spell.school && spell.school[0].toUpperCase() + spell.school.slice(1), spell.concentration && 'Concentration', spell.ritual && 'Ritual',
            spell.alwaysPrepared && 'Always prepared', !spell.prepared && 'Not prepared']
            .filter(Boolean).join(' · ');
          return (
            <tr key={spell.id} className={spell.prepared ? undefined : 'details-table__row--muted'}>
              <td>
                <InfoButton {...info} info={{ id: spell.id, title: spell.name, meta: spellMeta(spell, tags), text: spell.description ?? '' }} />
                <span className="details-table__sub">{tags}</span>
              </td>
              <td>{spell.castingTime ?? '—'}</td>
              <td>{spell.range ?? '—'}</td>
              <td>{spell.duration ?? '—'}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

type FeatureFilter = 'all' | 'class' | 'species' | 'feat';

function FeaturesTab({ character, canEdit, onChange, openInfo, onInfo }: {
  character: CharacterSummary,
  canEdit: boolean,
  onChange: PlayChange,
  openInfo: string | null,
  onInfo: (info: SheetInfo | null) => void,
}) {
  const [filter, setFilter] = useState<FeatureFilter>('all');
  const groups: [FeatureFilter, string, SheetFeature[]][] = [
    ['class', 'Class Features', character.features.filter(feature => feature.source === 'class' || feature.source === 'subclass')],
    ['species', 'Species Traits', character.features.filter(feature => feature.source === 'species')],
    ['feat', 'Feats', character.features.filter(feature => feature.source === 'feat')],
  ];
  return (
    <>
      <Filters<FeatureFilter> value={filter} onChange={setFilter}
        options={[['all', 'All'], ['class', 'Class Features'], ['species', 'Species Traits'], ['feat', 'Feats']]} />
      {groups.filter(([id]) => filter === 'all' || filter === id).map(([id, title, list]) => (
        <Section key={id} title={title}>
          {list.length === 0 ? <p className="details-empty">None.</p> : (
            <ul className="details-features">
              {list.map(feature => <FeatureEntry key={feature.id} feature={feature} state={character.state} canEdit={canEdit} onChange={onChange} meta={sourceLabel(feature)}
                openInfo={openInfo} onInfo={onInfo} />)}
            </ul>
          )}
        </Section>
      ))}
    </>
  );
}

const CHARACTERISTICS: [string, string][] = [
  ['alignment', 'Alignment'], ['gender', 'Gender'], ['eyes', 'Eyes'], ['height', 'Height'], ['faith', 'Faith'],
  ['hair', 'Hair'], ['skin', 'Skin'], ['age', 'Age'], ['weight', 'Weight'], ['lifestyle', 'Lifestyle'],
];

function detailText(details: Record<string, unknown>, key: string): string {
  const value = details[key];
  return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
}

// The character's own writing, or a muted hint saying where to add it.
function Writing({ text, empty }: {
  text: string,
  empty: string,
}) {
  return text ? <p className="details-writing">{text}</p> : <p className="details-empty">{empty}</p>;
}

const BackgroundTab = suspended(function BackgroundTab({ character }: { character: CharacterSummary }) {
  const details = (character.draft.details ?? {}) as Record<string, unknown>;
  const backgroundId = typeof character.draft.background === 'string' ? character.draft.background : '';
  const background = useEntry('origins', backgroundId);
  const [filter, setFilter] = useState<'all' | 'background' | 'characteristics' | 'appearance'>('all');
  const add = 'None yet.';
  return (
    <>
      <Filters value={filter} onChange={setFilter}
        options={[['all', 'All'], ['background', 'Background'], ['characteristics', 'Characteristics'], ['appearance', 'Appearance']]} />
      {(filter === 'all' || filter === 'background') && (
        <Section title={background?.name ? `Background: ${background.name}` : 'Background'}>
          {background?.description ? <RulesText>{background.description}</RulesText> : <p className="details-empty">No background picked.</p>}
        </Section>
      )}
      {(filter === 'all' || filter === 'characteristics') && (
        <Section title="Characteristics">
          <dl className="details-grid">
            {CHARACTERISTICS.map(([key, label]) => (
              <div key={key}><dt>{label}</dt><dd>{detailText(details, key) || <span className="muted">—</span>}</dd></div>
            ))}
          </dl>
          {([['personalityTraits', 'Personality Traits'], ['ideals', 'Ideals'], ['bonds', 'Bonds'], ['flaws', 'Flaws']] as const).map(([key, label]) => (
            <div key={key} className="details-sub">
              <h4>{label}</h4>
              <Writing text={detailText(details, key)} empty={add} />
            </div>
          ))}
        </Section>
      )}
      {(filter === 'all' || filter === 'appearance') && (
        <Section title="Appearance"><Writing text={detailText(details, 'appearance')} empty={add} /></Section>
      )}
    </>
  );
});

function NotesTab({ character }: { character: CharacterSummary }) {
  const details = (character.draft.details ?? {}) as Record<string, unknown>;
  const sections: [string, string][] = [
    ['organizations', 'Organizations'], ['allies', 'Allies'], ['enemies', 'Enemies'], ['backstory', 'Backstory'], ['other', 'Other'],
  ];
  const [filter, setFilter] = useState('all');
  return (
    <>
      <Filters value={filter} onChange={setFilter}
        options={[['all', 'All'], ['organizations', 'Orgs'], ['allies', 'Allies'], ['enemies', 'Enemies'], ['backstory', 'Backstory'], ['other', 'Other']]} />
      {sections.filter(([key]) => filter === 'all' || filter === key).map(([key, title]) => (
        <Section key={key} title={title}>
          <Writing text={detailText(details, key)} empty="None yet." />
        </Section>
      ))}
      {character.notes != null && (filter === 'all' || filter === 'other') && (
        <Section title="Private Notes" aside="only you see these">
          <Writing text={character.notes} empty="None yet." />
        </Section>
      )}
    </>
  );
}

// The sheet's tabbed Details panel for actions, spells, inventory, features, background and notes.
// Rules text opens beside the sheet, and limited-use features and spell slots are tracked here.
export function DetailsPanel({ error, inventory, ...props }: {
  character: CharacterSummary,
  canEdit: boolean,
  onChange: PlayChange,
  // The feature or spell whose text is open beside the sheet.
  openInfo: string | null,
  // Opens that text beside the sheet, or closes it when given null.
  onInfo: (info: SheetInfo | null) => void,
  // Opens the Prepare Spells panel beside the sheet.
  onPrepare?: () => void,
  error: string | null,
  // The Inventory tab's scrolls and what can be done with them.
  inventory: {
    scrolls: CharacterScrolls | null | 'loading' | 'failed',
    isOwner: boolean,
    onUseScroll: (scrollId: string) => void,
    onGiveScroll: () => void,
    onScrollsChanged: () => void,
  },
}) {
  const [tab, setTab] = useState<TabId>('actions');
  const body: Record<TabId, ReactNode> = {
    actions: <ActionsTab {...props} />,
    spells: <SpellsTab {...props} />,
    inventory: <InventoryTab scrolls={inventory.scrolls} isOwner={inventory.isOwner} onUse={inventory.onUseScroll}
      onGive={inventory.onGiveScroll} onChanged={inventory.onScrollsChanged} />,
    features: <FeaturesTab {...props} />,
    background: <BackgroundTab {...props} />,
    notes: <NotesTab {...props} />,
    extras: <p className="details-empty details-empty--center">Extras that you add will show here.</p>,
  };
  return (
    <section className="sheet-box sheet-box--details details" aria-label="Details">
      <div className="details-tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" id={`details-tab-${id}`} aria-selected={tab === id} aria-controls="details-body"
            className={`details-tab${tab === id ? ' details-tab--on' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      <div className="details-body" id="details-body" role="tabpanel" aria-labelledby={`details-tab-${tab}`}>
        {body[tab]}
      </div>
      {error && <p className="setting-error details-error" role="alert">{error}</p>}
    </section>
  );
}
