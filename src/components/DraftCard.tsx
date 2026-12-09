import { useState } from 'react'
import { Link, useRevalidator } from 'react-router-dom'

import { deleteDraft, type DraftSummary } from '../api/drafts'
import ConfirmDialog from './ConfirmDialog'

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
          {/* Species and class get definitions; the campaign name doesn't. */}
          <span data-terms>{[draft.species, draft.class].filter(Boolean).join(' · ')}</span>
          {where && `${draft.species || draft.class ? ' · ' : ''}${where}`}
        </span>
      </div>

      <Link to={wizard} className="setting-button">Continue</Link>

      <button type="button" className="setting-button setting-button--quiet" onClick={() => setConfirming(true)}>
        Delete
      </button>

      {confirming && (
        <ConfirmDialog
          title="Delete this draft?"
          confirmLabel="Delete Draft"
          busyLabel="Deleting…"
          danger
          onConfirm={() => deleteDraft(draft.id).then(revalidate)}
          onClose={() => setConfirming(false)}
        >
          <p>{draft.name || 'This unnamed character'} and everything chosen for it so far will be gone.</p>
        </ConfirmDialog>
      )}

    </li>
  )
}
