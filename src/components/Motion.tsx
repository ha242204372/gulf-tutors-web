import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {ArrowUp} from 'lucide-react'
import {useApp} from '../context/AppContext'
import './motion.css'

const PULL = 80, REACH = 8, TILT = 4
const limit = (n: number, max: number) => Math.max(-max, Math.min(max, n))
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Movement for the public pages: scroll reveal, magnetic button, spotlight, tilt and the cursor ring. Mark an element with
 * data-reveal, data-magnetic, data-spotlight or data-tilt. The pointer effects need a mouse, and nothing runs for people who asked for less motion.
 */
export function Motion({page}: {page: string}) {
 const ring = useRef<HTMLDivElement>(null)

 useLayoutEffect(() => {
  if (calm()) return
  const timers: number[] = []
  const seen = new IntersectionObserver((entries) => entries.forEach(({isIntersecting, target}) => {
   if (!isIntersecting) return
   seen.unobserve(target)
   target.setAttribute('data-reveal', 'in')
   timers.push(window.setTimeout(() => target.setAttribute('data-reveal', ''), 900))
  }), {rootMargin: '0px 0px -10% 0px'})
  // Only what is still below the screen waits. Anything already in view is left alone.
  const waiting = [...document.querySelectorAll('[data-reveal]')].filter((el) => el.getBoundingClientRect().top > innerHeight * .9)
  waiting.forEach((el) => { el.setAttribute('data-reveal', 'wait'); seen.observe(el) })
  return () => { seen.disconnect(); timers.forEach(clearTimeout); waiting.forEach((el) => el.setAttribute('data-reveal', '')) }
 }, [page])

 useEffect(() => {
  const mouse = matchMedia('(hover: hover) and (pointer: fine)')
  const pulled = new Map<HTMLElement, [number, number]>()
  let frame = 0, last = 0, fresh = false, x = 0, y = 0, rx = 0, ry = 0, over: Element | null = null, tilted: HTMLElement | null = null, lit: HTMLElement | null = null

  function flatten() { tilted?.removeAttribute('data-tilting'); tilted = null }
  function dim() { lit?.removeAttribute('data-lit'); lit = null }
  function release(el: HTMLElement) { el.style.translate = ''; pulled.delete(el) }
  function rest() {
   cancelAnimationFrame(frame); frame = 0; over = null
   flatten(); dim(); [...pulled.keys()].forEach(release)
   ring.current?.removeAttribute('data-on')
  }
  function draw(now: number) {
   frame = 0
   const passed = Math.min(now - last, 100)
   last = now
   // Forms and booking open as dialogs. Nothing moves around them.
   if (!over || document.querySelector('[role=dialog]')) return rest()
   if (fresh) { fresh = false; react(over) }
   follow(over, passed)
  }
  function react(over: Element) {
   const card = over.closest<HTMLElement>('[data-tilt]')
   if (card !== tilted) flatten()
   if (card) {
    // The size of the flat card. A tilted one measures differently and would shake.
    const box = card.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight
    card.style.setProperty('--ry', limit((x - box.left - box.width / 2) / w * 2, 1) * TILT + 'deg')
    card.style.setProperty('--rx', limit((y - box.top - box.height / 2) / h * -2, 1) * TILT + 'deg')
    card.setAttribute('data-tilting', '')
    tilted = card
   }

   const band = over.closest<HTMLElement>('[data-spotlight]')
   if (band !== lit) dim()
   if (band) {
    const box = band.getBoundingClientRect()
    band.style.setProperty('--mx', x - box.left + 'px')
    band.style.setProperty('--my', y - box.top + 'px')
    band.setAttribute('data-lit', '')
    lit = band
   }

   document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const box = el.getBoundingClientRect(), [px, py] = pulled.get(el) ?? [0, 0]
    const dx = x - (box.left - px + box.width / 2), dy = y - (box.top - py + box.height / 2)
    if (el.closest('[inert]') || Math.abs(dx) > box.width / 2 + PULL || Math.abs(dy) > box.height / 2 + PULL) { if (pulled.has(el)) release(el); return }
    const move: [number, number] = [limit(dx * .2, REACH), limit(dy * .3, REACH)]
    pulled.set(el, move)
    el.style.translate = `${move[0]}px ${move[1]}px`
   })
  }
  /** The ring trails the pointer by the same time on a slow screen as on a fast one. */
  function follow(over: Element, passed: number) {
   const el = ring.current
   if (!el) return
   if (!el.hasAttribute('data-on')) { rx = x; ry = y }
   const step = 1 - Math.exp(-passed / 65)
   rx += (x - rx) * step; ry += (y - ry) * step
   // translate, not transform: the ring grows with scale, and scale would move a transformed ring away from the pointer.
   el.style.translate = `${rx}px ${ry}px`
   el.toggleAttribute('data-on', !over.closest('input,select,textarea'))
   el.toggleAttribute('data-over', !!over.closest('a,button,label,summary'))
   if (Math.abs(x - rx) + Math.abs(y - ry) > .3) frame = requestAnimationFrame(draw)
  }
  function moved(event: PointerEvent) {
   if (event.pointerType !== 'mouse' || !mouse.matches || calm()) return rest()
   x = event.clientX; y = event.clientY; over = event.target as Element; fresh = true
   frame ||= requestAnimationFrame(draw)
  }
  // The page moves under a pointer that stays where it is.
  function scrolled() {
   if (!over) return
   over = document.elementFromPoint(x, y); fresh = true
   frame ||= requestAnimationFrame(draw)
  }
  document.addEventListener('pointermove', moved, {passive: true})
  document.documentElement.addEventListener('pointerleave', rest)
  window.addEventListener('scroll', scrolled, {passive: true})
  return () => {
   document.removeEventListener('pointermove', moved)
   document.documentElement.removeEventListener('pointerleave', rest)
   window.removeEventListener('scroll', scrolled)
   rest()
  }
 }, [])

 return <div ref={ring} className="site-cursor" aria-hidden="true" />
}

/** Appears after one screen of scrolling. On a touch screen it would cover the cards, so there it shows only while scrolling back up. */
export function BackToTop() {
 const ar = useApp().language === 'ar'
 const [away, setAway] = useState(true)
 useEffect(() => {
  const touch = matchMedia('(hover: none)')
  let last = scrollY
  const check = () => { setAway(scrollY < innerHeight || (touch.matches && scrollY >= last)); last = scrollY }
  check()
  window.addEventListener('scroll', check, {passive: true})
  return () => window.removeEventListener('scroll', check)
 }, [])
 function rise() {
  window.scrollTo({top: 0})
  // The button is about to disappear, so keyboard focus goes to the top too.
  document.querySelector<HTMLElement>('.site-header a')?.focus({preventScroll: true})
 }
 return <button type="button" className="to-top" data-away={away || undefined} onClick={rise} aria-label={ar ? 'العودة إلى الأعلى' : 'Back to top'}><ArrowUp size={20} aria-hidden="true" /></button>
}
