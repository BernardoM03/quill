import { useEffect, useRef, useState, type ReactNode } from 'react'

import './DeleteCampaignDialog.css'

export default function TypeToConfirmDialog({ title, phrase, confirmLabel, busyLabel, onConfirm, onClose, children, ...controlled }: {
  title: string
  phrase: string
  confirmLabel: string
  busyLabel: string
  onConfirm: () => Promise<unknown>
  onClose: () => void
  children?: ReactNode
  busy?: boolean
  error?: string | null
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [typed, setTyped] = useState('')
  const [ownBusy, setBusy] = useState(false)
  const [ownError, setError] = useState<string | null>(null)
  const isControlled = controlled.busy !== undefined
  const busy = isControlled ? controlled.busy! : ownBusy
  const error = isControlled ? controlled.error ?? null : ownError
  const matches = typed.trim() === phrase

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!matches || busy) return
    if (isControlled) {
      onConfirm()
      return
    }

    setBusy(true)
    onConfirm().catch((err) => {
      setError(err.response?.data?.error ?? `Could not ${confirmLabel.toLowerCase()}.`)
      setBusy(false)
    })
  }

  return (
    <dialog ref={dialogRef} className="delete-dialog" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <h2 className="delete-dialog__title">{title}</h2>
        {children}
        <label className="delete-dialog__label">
          <span>Type <code>{phrase}</code> to confirm:</span>
          <input
            className="delete-dialog__input"
            value={typed}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            onChange={event => setTyped(event.target.value)}
          />
        </label>
        {error && <p className="delete-dialog__error">{error}</p>}
        <div className="delete-dialog__actions">
          <button type="button" className="setting-button setting-button--quiet" onClick={() => dialogRef.current?.close()}>
            Cancel
          </button>
          <button type="submit" className="setting-button setting-button--danger" disabled={!matches || busy}>
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}
