import {BadgeCheck, CalendarCheck, ClipboardList, ShieldCheck} from 'lucide-react'
import {useApp} from '../context/AppContext'

const icons = [ShieldCheck, BadgeCheck, ClipboardList, CalendarCheck]
const links = ['#safety', '#safety', '#report', '#tutors']

/** Four promises right under the opening. Each one links to the part of the page that explains it. */
export function TrustBar() {
 const {t} = useApp()
 return <section aria-label={t.trust.heading} className="border-b border-[var(--vz-border)] bg-[var(--vz-surface)]">
  <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 px-4 py-3 sm:px-6 lg:grid-cols-4">{t.trust.bar.map((x, i) => {
   const Icon = icons[i]
   return <li key={x.title}><a href={links[i]} className="flex min-h-16 items-center gap-3 py-2 text-[var(--vz-text)] hover:underline">
    <Icon aria-hidden="true" className="h-7 w-7 shrink-0 text-[var(--vz-accent-2)]" /><span><b className="block leading-snug">{x.title}</b><small className="block text-[13px] leading-5 text-[var(--vz-text-2)]">{x.body}</small></span></a></li>
  })}</ul>
 </section>
}
