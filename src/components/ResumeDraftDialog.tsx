import { useRef } from 'react'

import { deleteDraft, type DraftSummary } from '../api/drafts'
import ConfirmDialog from './ConfirmDialog'


// Creating another character means discarding the existing draft first.
export default function ResumeDraftDialog({ draft, onDiscarded, onCancel }: {
  draft: DraftSummary
  onDiscarded: () => void
  onCancel: () => void
}) {
  const discarded = useRef(false)
  const where = draft.campaignName ?? (draft.campaignId ? null : 'Character Sandbox')
  const summary = [draft.species, draft.class, where].filter(Boolean).join(' · ')

  return (
    <ConfirmDialog
      title="You have a character in progress"
      confirmLabel="Discard and Start New"
      busyLabel="Discarding…"
      danger
      onConfirm={() => deleteDraft(draft.id).then(() => { discarded.current = true })}
      onClose={() => (discarded.current ? onDiscarded() : onCancel())}
    >
      <p><strong>{draft.name || 'Unnamed character'}</strong>{summary && ` — ${summary}`}</p>
      <p>You can have one unfinished character at a time.</p>
    </ConfirmDialog>
  )
}
