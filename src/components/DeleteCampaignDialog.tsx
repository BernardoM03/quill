import { deleteCampaign, shortCampaignId } from '../api/campaigns'
import TypeToConfirmDialog from './TypeToConfirmDialog'

// Confirms deleting a campaign by typing its short id.
// Either deletes it itself and calls onDeleted, or (with onConfirm) leaves the deleting,
// busy state and error to the parent, e.g. a route action submitted through a fetcher.
export default function DeleteCampaignDialog({ id, name, onClose, ...rest }: {
  id: string
  name: string
  onClose: () => void
} & (
  | { onDeleted: () => void }
  | { onConfirm: () => Promise<unknown>, busy: boolean, error: string | null }
)) {
  const confirm = 'onConfirm' in rest
    ? { onConfirm: rest.onConfirm, busy: rest.busy, error: rest.error }
    : { onConfirm: () => deleteCampaign(id).then(rest.onDeleted) }
  return (
    <TypeToConfirmDialog
      title={`Delete “${name}”?`}
      phrase={shortCampaignId(id)}
      confirmLabel="Delete Campaign"
      busyLabel="Deleting…"
      onClose={onClose}
      {...confirm}
    />
  )
}
