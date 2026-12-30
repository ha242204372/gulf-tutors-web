import {useEffect, useRef, type PointerEvent, type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {ArrowRight, Check, Globe2, GraduationCap} from 'lucide-react'
import {brand} from '../config/brand'
import {useApp} from '../context/AppContext'
import './signin.css'

type Props = {
 /** Shown beside the form on wide screens. */
 pitch: ReactNode
 /** A new value plays the entrance of the form again. */
 step: string
 children: ReactNode
}

/** The full page behind every account form: moving shapes, and one sheet of frosted glass that grows and shrinks with its form. */
export function AuthShell({pitch, step, children}: Props) {
 const {language, setLanguage} = useApp()
 const ar = language === 'ar'
 const page = useRef<HTMLDivElement>(null)
 const sheet = useRef<HTMLDivElement>(null)
 const body = useRef<HTMLDivElement>(null)
 const frame = useRef(0)

 // The page covers the site, so nothing behind it can scroll or take focus.
 useEffect(() => {
  const root = document.getElementById('root')
  const overflow = document.body.style.overflow
  root?.setAttribute('inert', '')
  document.body.style.overflow = 'hidden'
  return () => {
   root?.removeAttribute('inert')
   document.body.style.overflow = overflow
   cancelAnimationFrame(frame.current)
  }
 }, [])

 // CSS cannot animate to an automatic height, so the sheet follows the measured height of its form.
 useEffect(() => {
  const watch = new ResizeObserver(() => {
   if (sheet.current && body.current) sheet.current.style.height = body.current.offsetHeight + 'px'
  })
  if (body.current) watch.observe(body.current)
  return () => watch.disconnect()
 }, [])

 // The braces matter: new browsers return a promise from scrollTo, and React would call it on the way out.
 useEffect(() => { page.current?.scrollTo(0, 0) }, [step])

 // The shapes and the light on the glass follow a mouse. Touch screens keep them still.
 function follow(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return
  const {clientX: x, clientY: y} = event
  cancelAnimationFrame(frame.current)
  frame.current = requestAnimationFrame(() => {
   const box = sheet.current?.getBoundingClientRect()
   const style = page.current?.style
   if (!box || !style) return
   style.setProperty('--px', String((x / innerWidth) * 2 - 1))
   style.setProperty('--py', String((y / innerHeight) * 2 - 1))
   style.setProperty('--lx', x - box.left + 'px')
   style.setProperty('--ly', y - box.top + 'px')
  })
 }

 return createPortal(
  <div className="si" ref={page} onPointerMove={follow}>
   <div className="si-scene" aria-hidden="true"><i className="si-navy" /><i className="si-orb si-orb-a" /><i className="si-orb si-orb-b" /><i className="si-orb si-orb-c" /></div>
   <header className="si-top">
    <a className="si-brand" href="#top"><GraduationCap aria-hidden="true" />{brand.name[language]}</a>
    <button type="button" onClick={() => setLanguage(ar ? 'en' : 'ar')}><Globe2 aria-hidden="true" />{ar ? 'English' : 'العربية'}</button>
   </header>
   <div className="si-stage">
    {pitch}
    <main className="si-sheet" ref={sheet}>
     <div className="si-body" ref={body}><div className="si-step" key={step}>{children}</div></div>
    </main>
   </div>
  </div>,
  document.body,
 )
}

export type Phase = 'idle' | 'busy' | 'ok'

/** The main button: an arrow at rest, a spinner while waiting, a tick when it worked. */
export function SubmitButton({phase, label, wait}: {phase: Phase; label: string; wait: string}) {
 return (
  <button className={'si-submit is-' + phase} disabled={phase !== 'idle'}>
   <span>{phase === 'idle' ? label : wait}</span>
   {phase === 'busy' ? <i className="si-spin" aria-hidden="true" /> : phase === 'ok' ? <Check className="si-tick" aria-hidden="true" /> : <ArrowRight className="si-arrow" aria-hidden="true" />}
  </button>
 )
}
