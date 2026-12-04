import { useState } from 'react';

import { takeBackScroll, type CharacterScrolls } from '../../api/spells';
import { scrollLevel } from './scrollText';
import './Sheet.css';

// The Details panel's Inventory tab: the character's spell scrolls, the only inventory tracked so far.
// The owner opens a scroll to use it; the GM gives scrolls and can take back unused ones.
export function InventoryTab({ scrolls, isOwner, onUse, onGive, onChanged }: {
  // Null for Character Sandbox characters and for the party, who don't see scrolls.
  scrolls: CharacterScrolls | null | 'loading' | 'failed',
  isOwner: boolean,
  onUse: (scrollId: string) => void,
  onGive: () => void,
  onChanged: () => void,
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function takeBack(id: string) {
    setBusy(id);
    setError(null);
    takeBackScroll(id)
      .then(onChanged)
      .catch(() => setError('Could not take back the scroll.'))
      .finally(() => setBusy(null));
  }

  const later = <p className="details-empty">Equipment and coins aren’t tracked yet.</p>;
  if (scrolls === null) {
    return <p className="details-empty details-empty--center">Inventory isn’t tracked yet. Equipment and coins will show here.</p>;
  }
  if (scrolls === 'loading') return <p className="details-empty">Loading…</p>;

  return (
    <>
      <section className="details-section">
        <h3 className="details-section__title">
          Spell Scrolls
          {scrolls !== 'failed' && scrolls.canGive && (
            <span className="details-section__aside">
              <button type="button" className="setting-button setting-button--quiet scroll-list__give" onClick={onGive}>
                Give Spell Scroll
              </button>
            </span>
          )}
        </h3>
        {scrolls === 'failed' && <p className="setting-error">Could not load the scrolls.</p>}
        {scrolls !== 'failed' && scrolls.scrolls.length === 0 && (
          <p className="details-empty">{scrolls.canGive ? 'No spell scrolls yet. Give one with the button above.' : 'No spell scrolls. Your GM can give you some.'}</p>
        )}
        {scrolls !== 'failed' && scrolls.scrolls.length > 0 && (
          <ul className="scroll-list">
            {scrolls.scrolls.map(scroll => (
              <li key={scroll.id} className="scroll-list__item">
                <div className="scroll-list__info">
                  {isOwner ? (
                    <button type="button" className="details-feature__name" aria-haspopup="dialog" onClick={() => onUse(scroll.id)}>
                      {scroll.name}
                    </button>
                  ) : <strong className="scroll-list__name">{scroll.name}</strong>}
                  <span className="details-table__sub">{scrollLevel(scroll)}</span>
                  {scroll.status === 'pending' && (
                    <span className="sheet-badge sheet-badge--warning">
                      Waiting for GM: {scroll.purpose === 'learn' ? 'copy into spellbook' : 'cast'}
                    </span>
                  )}
                  {scroll.status === 'held' && scroll.decision === 'rejected' && (
                    <span className="sheet-badge">GM declined the last request</span>
                  )}
                </div>
                <div className="scroll-list__actions">
                  {isOwner && (
                    <button type="button" className="setting-button setting-button--quiet" onClick={() => onUse(scroll.id)}>
                      {scroll.status === 'pending' ? 'View' : 'Use…'}
                    </button>
                  )}
                  {scrolls.canGive && (
                    <button type="button" className="setting-button setting-button--quiet" disabled={busy === scroll.id}
                      onClick={() => takeBack(scroll.id)}>
                      {busy === scroll.id ? 'Taking…' : 'Take Back'}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {scrolls !== 'failed' && scrolls.approvalRequired && scrolls.scrolls.length > 0 && isOwner && (
          <p className="setting-hint">Your GM approves each scroll before it’s used up.</p>
        )}
        {error && <p className="setting-error">{error}</p>}
      </section>
      {later}
    </>
  );
}
