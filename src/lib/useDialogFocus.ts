import {useEffect, type RefObject} from 'react'

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,video[controls],[contenteditable="true"],[tabindex]:not([tabindex="-1"])'

/** While a dialog is open: focus moves into it, Tab stays inside it, and closing returns focus to where it was. */
export function useDialogFocus(dialog: RefObject<HTMLElement | null>, open: boolean) {
 useEffect(() => {
  const box = dialog.current
  if (!open || !box) return
  const trigger = document.activeElement as HTMLElement | null
  if (!box.contains(trigger)) box.focus({preventScroll: true})
  const onKey = (event: KeyboardEvent) => {
   if (event.key !== 'Tab') return
   // A second dialog opened on top of this one looks after its own focus.
   const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]')
   if (dialogs[dialogs.length - 1] !== box) return
   const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0)
   const first = items[0], last = items[items.length - 1], now = document.activeElement
   if (!first) { event.preventDefault(); box.focus(); return }
   const outside = !box.contains(now)
   if (event.shiftKey ? now === first || now === box || outside : now === last || outside) {
    event.preventDefault()
    ;(event.shiftKey ? last : first).focus()
   }
  }
  document.addEventListener('keydown', onKey)
  return () => {
   document.removeEventListener('keydown', onKey)
   // Leave focus alone when something else has taken it, such as the sign-in page.
   const now = document.activeElement
   if (trigger?.isConnected && (!now || now === document.body || box.contains(now))) trigger.focus({preventScroll: true})
  }
 }, [open, dialog])
}
