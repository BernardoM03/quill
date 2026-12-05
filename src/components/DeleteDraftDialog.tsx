import { deleteDraft } from '../api/drafts'
import ConfirmDialog from './ConfirmDialog'


export default function DeleteDraftDialog({ id, name, onClose, onDeleted }: {
  id: string
  name: string
  onClose: () => void
  onDeleted: () => void
}) {

  
  return (
    <ConfirmDialog
      title="Delete this draft?"
      confirmLabel="Delete Draft"
      busyLabel="Deleting…"
      danger
      onConfirm={() => deleteDraft(id).then(onDeleted)}
      onClose={onClose}
    >
      <p>{name || 'This unnamed character'} and everything chosen for it so far will be gone.</p>
    </ConfirmDialog>
  )
}
