import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';

import type { CharacterSummary, PlayState } from '../../api/characters';
import { Glyph } from '../Glyph';
import { getCharacterScrolls, type CharacterScrolls, type SpellScroll } from '../../api/spells';
import { CharacterPortrait } from '../portrait/CharacterPortrait';
import { AbilityBoxes } from './AbilityScores';
import { ConditionsDialog } from './ConditionsDialog';
import { LongRestDialog, ShortRestDialog } from './RestDialogs';
import { DefensesPanel } from './DefensesPanel';
import { DetailsPanel } from './DetailsPanel';
import { InfoPanel, type SheetInfo } from './InfoPanel';
import { PrepareSpellsPanel } from './PrepareSpellsPanel';
import { GiveScrollPanel, UseScrollPanel } from './ScrollPanels';
import { SheetInfoContext } from './sheetInfoContext';
import { DefensesConditionsBox, HitPointsBox, type PlayChange } from './SheetPlay';
import { HeadlineStats, ProficienciesBox, SavingThrowsBox, SensesBox, SheetBox, SkillsBox } from './SheetStats';
import './Sheet.css';

const STATUS_LABELS: Record<string, string> = {
  draft: 'Not submitted', pending: 'Awaiting approval', rejected: 'Sent back',
};

// The smallest the name shrinks to, as a share of its CSS size, before it wraps instead.
const NAME_MIN_SCALE = 0.55;

// The character's name on one line: the font shrinks from its CSS size just enough to fit the
// header, refitting when the header resizes and once web fonts load (Caslon is wider than its fallback).
function FitName({ name }: { name: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const heading = ref.current;
    if (!heading) return;
    let cancelled = false;
    const fit = () => {
      if (cancelled) return;
      heading.style.fontSize = '';
      heading.classList.remove('sheet-header__heading--wrap');
      const full = parseFloat(getComputedStyle(heading).fontSize);
      const ratio = heading.clientWidth / heading.scrollWidth;
      if (ratio >= 1) return;
      // Width grows in step with font size, so one measurement gives the size that fits.
      const size = Math.floor(full * ratio * 10) / 10;
      const min = full * NAME_MIN_SCALE;
      heading.style.fontSize = `${Math.max(size, min)}px`;
      if (size < min) heading.classList.add('sheet-header__heading--wrap');
    };
    fit();
    document.fonts?.ready.then(fit);
    const observer = new ResizeObserver(fit);
    observer.observe(heading.parentElement ?? heading);
    return () => { cancelled = true; observer.disconnect(); };
  }, [name]);
  return <h1 ref={ref} title={name}>{name}</h1>;
}

// The owner's header portrait, which picks an image when empty or opens a replace/remove menu.
// Escape or clicking elsewhere closes the menu.
function PortraitControl({ character, portrait }: {
  character: CharacterSummary,
  portrait: PortraitActions,
}) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const has = character.portraitVersion != null;

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const choose = (action: () => void) => { setOpen(false); action(); };

  return (
    <div className="sheet-portrait" ref={wrapper}>
      <button type="button" className="sheet-portrait__button"
        aria-label={has ? 'Change portrait' : 'Upload a portrait'} aria-haspopup={has ? 'menu' : undefined} aria-expanded={has ? open : undefined}
        title={has ? 'Change portrait' : 'Upload a portrait: you’ll frame it as a square, and large photos are shrunk first'}
        onClick={() => (has ? setOpen(o => !o) : portrait.onPick())}>
        <CharacterPortrait characterId={character.id} name={character.name} version={character.portraitVersion} size={64} />
        <span className="sheet-portrait__hint" aria-hidden="true">{has ? 'Change' : 'Upload'}</span>
      </button>
      {open && (
        <div className="sheet-portrait__menu" role="menu">
          <button type="button" role="menuitem" onClick={() => choose(portrait.onPick)}>Replace Portrait</button>
          <button type="button" role="menuitem" className="sheet-portrait__remove" onClick={() => choose(portrait.onRemove)}>Remove</button>
        </div>
      )}
    </div>
  );
}

export interface PortraitActions {
  // Why the last pick or upload failed, shown under the header.
  error: string | null,
  onPick: () => void,
  onRemove: () => void,
}

// The character sheet, laid out like a paper one, stacking hit points and conditions first on narrow screens.
// Hover definitions are off here (data-no-terms), so rules words open in the side panel through SheetTerm instead.
export function CharacterSheet({ character, canEdit, isOwner, stateError, onStateChange, onRested, onCharacterChange, portrait }: {
  character: CharacterSummary,
  // The owner, the admin or the GM: may change the play state.
  canEdit: boolean,
  // The owner or the admin: may edit the build and temporary effects.
  isOwner: boolean,
  stateError: string | null,
  onStateChange: PlayChange,
  // The play state after a short or long rest.
  onRested: (state: PlayState) => void,
  // Merges server-made changes into the character, such as its spells after preparing or using a scroll.
  onCharacterChange: (changes: Partial<CharacterSummary>) => void,
  // Makes the header portrait clickable, which is otherwise just a picture.
  portrait?: PortraitActions,
}) {
  const { stats, state } = character;
  const identity = stats?.identity;
  const none = <span className="muted">—</span>;
  // Character Info: two rows of three.
  const infoCells: [string, ReactNode][] = [
    ['Level', character.level],
    ['Species', identity?.species ?? none],
    ['Class', identity?.class ?? none],
    ['Subclass', identity?.subclass ?? none],
    ['Background', identity?.background ?? none],
    ['Player', <>{character.owner.name} <span className="muted">@{character.owner.username}</span></>],
  ];
  const play = { state, canEdit, onChange: onStateChange };
  // The one side panel open beside the sheet, if any: opening another replaces it.
  // A feature's or spell's rules text is one of them.
  // Scroll panels are `scroll:<id>`.
  const [panel, setPanel] = useState<'short' | 'long' | 'conditions' | 'defenses' | 'prepare' | 'give-scroll' | `scroll:${string}` | SheetInfo | null>(null);
  const info = panel && typeof panel === 'object' ? panel : null;
  const openInfo = info?.id ?? null;
  const infoActions = useMemo(() => ({ openInfo, onInfo: setPanel }), [openInfo]);
  const restProps = { characterId: character.id, state, onRested, onClose: () => setPanel(null) };

  // Spell scrolls, for the owner, admin and GM of a campaign character; the party and the sandbox have none.
  const showsScrolls = !!character.campaignId && character.access !== 'party';
  const [scrolls, setScrolls] = useState<CharacterScrolls | null | 'failed'>(null);
  const loadScrolls = useCallback(() => {
    if (!showsScrolls) return;
    getCharacterScrolls(character.id).then(setScrolls).catch(() => setScrolls('failed'));
  }, [character.id, showsScrolls]);
  useEffect(() => { loadScrolls(); }, [loadScrolls]);
  // The scroll as it was when its panel opened, so the panel can show its result after the scroll leaves the list.
  const [scrollSnapshot, setScrollSnapshot] = useState<SpellScroll | null>(null);
  const openScrollId = typeof panel === 'string' && panel.startsWith('scroll:') ? panel.slice('scroll:'.length) : null;
  const openScroll = openScrollId === null ? null
    : (scrolls && scrolls !== 'failed' ? scrolls.scrolls.find(scroll => scroll.id === openScrollId) : undefined)
      ?? (scrollSnapshot?.id === openScrollId ? scrollSnapshot : null);
  const openScrollPanel = (id: string) => {
    setScrollSnapshot(scrolls && scrolls !== 'failed' ? scrolls.scrolls.find(scroll => scroll.id === id) ?? null : null);
    setPanel(`scroll:${id}`);
  };

  return (
    <SheetInfoContext.Provider value={infoActions}>
    <article className="sheet" data-no-terms aria-label={`${character.name}’s character sheet`}>
      <header className="sheet-header">
        <div className="sheet-box sheet-header__identity">
          <div className="sheet-header__portrait">
            {portrait
              ? <PortraitControl character={character} portrait={portrait} />
              : <CharacterPortrait characterId={character.id} name={character.name} version={character.portraitVersion} size={64} />}
          </div>
          <div className="sheet-header__name">
            <div className="sheet-header__title">
              <FitName name={character.name} />
              <span className="sheet-header__campaign">
                {character.campaignId
                  ? <Link to={`/campaign/${character.campaignId}`}>{character.campaignName}</Link>
                  : 'Character Sandbox'}
                {character.isActive && <span className="sheet-badge">Active</span>}
                {character.campaignId && STATUS_LABELS[character.status] && (
                  <span className="sheet-badge sheet-badge--warning">{STATUS_LABELS[character.status]}</span>
                )}
              </span>
            </div>
          </div>
          {isOwner && (
            <div className="sheet-header__edit">
              <Link to={`/characters/${character.id}/edit`} className="sheet-edit" aria-label="Edit character">
                <Glyph name="anvil" size={26} className="sheet-edit__icon" />
                <span className="sheet-edit__label">Edit</span>
              </Link>
            </div>
          )}
        </div>
        <dl className="sheet-box sheet-header__info">
          {infoCells.map(([label, value]) => (
            <div key={label} className="sheet-info">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </header>
      {panel === 'short' && (
        <ShortRestDialog {...restProps} className={identity?.class ?? null} hitDie={stats?.hitDie ?? null}
          conModifier={character.abilities?.CON?.currentModifier ?? 0} />
      )}
      {panel === 'long' && <LongRestDialog key="long" {...restProps} />}
      {panel === 'defenses' && <DefensesPanel defenses={stats?.defenses ?? null} onClose={() => setPanel(null)} />}
      {panel === 'conditions' && (
        <ConditionsDialog state={state} canEdit={canEdit} onChange={onStateChange} onClose={() => setPanel(null)} />
      )}
      {info && <InfoPanel key={info.id} info={info} onClose={() => setPanel(null)} />}
      {panel === 'prepare' && (
        <PrepareSpellsPanel characterId={character.id} className={identity?.class ?? null} canEdit={canEdit}
          onSaved={onCharacterChange} onClose={() => setPanel(null)} />
      )}
      {panel === 'give-scroll' && (
        <GiveScrollPanel characterId={character.id} characterName={character.name}
          classId={typeof character.draft.class === 'string' ? character.draft.class : null} className={identity?.class ?? null}
          onGiven={loadScrolls} onClose={() => setPanel(null)} />
      )}
      {openScroll && scrolls && scrolls !== 'failed' && (
        <UseScrollPanel key={openScroll.id} scroll={openScroll} approvalRequired={scrolls.approvalRequired}
          keepsSpellbook={character.spellPreparation?.mode === 'spellbook'} spellcastingAbility={stats?.spellcasting?.ability ?? null}
          onUsed={onCharacterChange} onChanged={loadScrolls} onClose={() => setPanel(null)} />
      )}
      {portrait?.error && <p className="setting-error" role="alert">{portrait.error}</p>}

      <div className="sheet-grid">
        {character.abilities
          ? <AbilityBoxes abilities={character.abilities} />
          : <SheetBox area="abilities" title="Ability Scores"><p className="sheet-box__note">Not set yet.</p></SheetBox>}

        <div className={canEdit ? 'sheet-top' : 'sheet-top sheet-top--no-rest'}>
          {canEdit && <>
            <button type="button" className="sheet-box sheet-rest-button sheet-rest-button--short"
              onClick={() => setPanel('short')}>Short Rest</button>
            <button type="button" className="sheet-box sheet-rest-button sheet-rest-button--long"
              onClick={() => setPanel('long')}>Long Rest</button>
          </>}
          {stats && <HeadlineStats stats={stats} />}
          <HitPointsBox {...play} />
          <DefensesConditionsBox {...play} defenses={stats?.defenses ?? null} onOpenConditions={() => setPanel('conditions')}
            onOpenDefenses={() => setPanel('defenses')} />
        </div>

        <div className="sheet-left">
          {stats ? (
            <>
              <div className="sheet-stack">
                <SavingThrowsBox stats={stats} />
                <SensesBox stats={stats} />
                <ProficienciesBox stats={stats} />
              </div>
              <SkillsBox stats={stats} />
            </>
          ) : (
            <SheetBox area="saves" title="Stats"><p className="sheet-box__note">This character was made before the sheet had a build.</p></SheetBox>
          )}
        </div>

        <DetailsPanel character={character} canEdit={canEdit} onChange={onStateChange} error={stateError}
          openInfo={openInfo} onInfo={setPanel} onPrepare={() => setPanel('prepare')}
          inventory={{
            scrolls: showsScrolls ? scrolls ?? 'loading' : null, isOwner,
            onUseScroll: openScrollPanel, onGiveScroll: () => setPanel('give-scroll'), onScrollsChanged: loadScrolls,
          }} />
      </div>
    </article>
    </SheetInfoContext.Provider>
  );
}
