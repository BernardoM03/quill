import { useState } from 'react'
import { Link, useRevalidator } from 'react-router-dom'

import type { DraftSummary } from '../api/drafts'
import DeleteDraftDialog from './DeleteDraftDialog'

// Once a delete succeeds the home page reloads its data, and this card is gone.
export default function DraftCard({ draft }: { draft: DraftSummary }) {
  const [confirming, setConfirming] = useState(false)
  const { revalidate } = useRevalidator()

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

      <button type="button" className="setting-button setting-button--quiet" onClick={() => setConfirming(true)}>
        Delete
      </button>

      {confirming && (
        <DeleteDraftDialog
          id={draft.id}
          name={draft.name}
          onClose={() => setConfirming(false)}
          onDeleted={revalidate}
        />
      )}

    </li>
  )
}
