import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useApp } from '../context/AppContext'
import { useDialogFocus } from '../lib/useDialogFocus'

const EXIT_MS = 200

type ModalProps = {
  /** Frosted glass instead of plain white. */
  glass?: boolean
  wide?: boolean
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

export function Modal({ open, title, onClose, children,wide,glass }: ModalProps) {
  const ar = useApp().language === 'ar'
  const titleId = useId()
  const box = useRef<HTMLDivElement>(null)
  useDialogFocus(box, open)
  // The parent passes a new function on every draw. Keep the latest without running the effect again.
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close.current()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open])

  // A closed dialog stays for a moment to fade out, with the content it had. It takes no clicks, no focus and no keys by then.
  const [gone, setGone] = useState(!open)
  const last = useRef({ title, children })
  if (open) last.current = { title, children }
  useLayoutEffect(() => {
    if (open) return setGone(false)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setGone(true)
    const id = setTimeout(() => setGone(true), EXIT_MS)
    return () => clearTimeout(id)
  }, [open])

  if (!open && gone) return null

  return (
    <div inert={!open} data-leaving={open ? undefined : true} className="modal fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <button
        type="button"
        className="modal-shade absolute inset-0 bg-navy-deep/70 backdrop-blur-sm"
        aria-hidden="true"
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal={open}
        aria-labelledby={titleId}
        className={"modal-box relative z-10 outline-none max-h-[92vh] w-full overflow-y-auto rounded-t-3xl p-6 shadow-2xl sm:rounded-3xl sm:p-8 "+(glass?"glass-modal ":"bg-[var(--vz-surface)] ")+(wide?"sm:max-w-5xl":"sm:max-w-lg")}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-xl font-semibold text-[var(--vz-text)]">
            {last.current.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={ar ? 'إغلاق' : 'Close'}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--vz-border)] text-lg text-[var(--vz-text-2)] hover:bg-[var(--vz-surface-2)]"
          >
            ×
          </button>
        </div>
        {last.current.children}
      </div>
    </div>
  )
}
