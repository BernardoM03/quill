import { useEffect, useRef, useState, type ReactNode } from 'react'

import './DeleteCampaignDialog.css'

// A modal yes/no question for reversible actions, while irreversible ones use TypeToConfirmDialog.
// Cancel starts focused so Enter or a stray click doesn't confirm.
// If onConfirm rejects, its server message shows and the dialog stays open.
// Passing busy (e.g. from a fetcher) hands busy, error and closing to the parent instead.
export default function ConfirmDialog({ title, confirmLabel, busyLabel, danger = false, onConfirm, onClose, children, ...controlled }: {
  title: string
  confirmLabel: string
  busyLabel: string
  danger?: boolean
  onConfirm: () => Promise<unknown>
  onClose: () => void
  children?: ReactNode
  busy?: boolean
  error?: string | null
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [ownBusy, setBusy] = useState(false)
  const [ownError, setError] = useState<string | null>(null)
  const isControlled = controlled.busy !== undefined
  const busy = isControlled ? controlled.busy! : ownBusy
  const error = isControlled ? controlled.error ?? null : ownError

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  function handleConfirm() {
    if (isControlled) {
      onConfirm()
      return
    }
    setBusy(true)
    setError(null)
    onConfirm()
      .then(() => dialogRef.current?.close())
      .catch(err => {
        setError(err.response?.data?.error ?? `Could not ${confirmLabel.toLowerCase()}.`)
        setBusy(false)
      })
  }

  return (
    <dialog ref={dialogRef} className="delete-dialog" onClose={onClose}>
      <h2 className="delete-dialog__title">{title}</h2>
      {children && <div className="delete-dialog__body">{children}</div>}
      {error && <p className="delete-dialog__error">{error}</p>}
      <div className="delete-dialog__actions">
        <button type="button" className="setting-button setting-button--quiet" autoFocus disabled={busy}
          onClick={() => dialogRef.current?.close()}>
          Cancel
        </button>
        <button type="button" className={`setting-button${danger ? ' setting-button--danger' : ''}`} disabled={busy}
          onClick={handleConfirm}>
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
