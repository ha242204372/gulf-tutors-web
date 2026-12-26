import { useEffect, type ReactNode } from 'react'

type ModalProps = {
  wide?: boolean
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

export function Modal({ open, title, onClose, children,wide }: ModalProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <button
        type="button"
        className="absolute inset-0 bg-navy-deep/70 backdrop-blur-sm"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={"relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-[var(--vz-surface)] p-6 shadow-2xl sm:rounded-3xl sm:p-8 "+(wide?"sm:max-w-5xl":"sm:max-w-lg")}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id="modal-title" className="text-xl font-semibold text-[var(--vz-text)]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[var(--vz-border)] px-3 py-1 text-sm text-[var(--vz-text-2)] hover:bg-[var(--vz-surface-2)]"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
