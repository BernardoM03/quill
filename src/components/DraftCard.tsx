import { Link } from 'react-router-dom'

import type { DraftSummary } from '../api/drafts'

// An unfinished draft's row in the home page's character list. Render inside a <ul>.
// onDiscard only asks; the caller confirms and deletes.
export default function DraftCard({ draft, onDiscard }: { draft: DraftSummary, onDiscard: (draft: DraftSummary) => void }) {
  const wizard = `/characters/new?draft=${draft.id}`
  const where = draft.campaignName ?? (draft.campaignId ? null : 'Character Sandbox')
  return (
    <li className="character-row">
      <div className="character-row__info">
        <Link to={wizard} className="character-row__name">{draft.name || 'Unnamed character'}</Link>
        <span className="character-row__campaign">
          {[draft.species, draft.class, where].filter(Boolean).join(' · ')}
        </span>
      </div>
      <Link to={wizard} className="setting-button">Continue</Link>
      <button type="button" className="setting-button setting-button--quiet" onClick={() => onDiscard(draft)}>
        Discard
      </button>
    </li>
  )
}
