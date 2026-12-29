import type {ReactNode} from 'react'
import {useApp} from '../context/AppContext'
import type {RequestRow} from './Market'
import {bookedBid, isOver, nextStep, stage, stages, when, type Tr} from '../lib/bidFlow'
import './bidflow.css'

export function useTr(): Tr {
 const {language} = useApp()
 return (en, ar) => (language === 'ar' ? ar : en)
}

/** Names for a request, including the free text families type under "Other". */
export function useNames() {
 const {t} = useApp()
 return {
  subject: (r: RequestRow) => ((r.subject as string) === 'other' ? r.other_subject || '' : t.subjects[r.subject] || r.subject),
  curriculum: (r: RequestRow) => r.board || ((r.curriculum as string) === 'other' ? r.other_curriculum || '' : t.curricula[r.curriculum] || r.curriculum),
  grade: (r: RequestRow) => t.grades[r.grade] || r.grade,
 }
}

export function Steps({row}: {row: RequestRow}) {
 const tr = useTr(), now = stage(row), off = isOver(row)
 return <ol className={'bf-steps' + (off ? ' off' : '')} aria-label={tr('Progress', 'التقدم')}>
  {stages(tr).map((name, i) => <li key={name} className={i < now ? 'past' : i === now ? 'now' : ''} aria-current={!off && i === now ? 'step' : undefined}>{name}</li>)}
 </ol>
}

/** One request with where it stands and the single next thing to do. */
export function RequestCard({row, role, student, zone, extra}: {row: RequestRow; role: string; student?: string; zone: string; extra?: ReactNode}) {
 const tr = useTr(), {language} = useApp(), names = useNames()
 const next = nextStep(row, role, tr, (iso) => when(iso, language, zone))
 const mine = row.offers.find((b) => b.mine)
 const price = role === 'tutor' ? mine?.amount : bookedBid(row)?.amount
 return <article className={'bf-card' + (next.tone === 'act' && (role !== 'tutor' || mine) ? ' act' : '')}>
  <div className="bf-line">
   <div><h3>{names.subject(row)} · {names.curriculum(row)}</h3>
    <p className="bf-mute">{[student, names.grade(row), row.sessions + ' ' + tr('lessons', 'حصص'), row.city, row.female_only && tr('Female tutor', 'معلمة'), role === 'tutor' && !mine && when(row.first_slot, language, zone)].filter(Boolean).join(' · ')}</p></div>
   <div className="bf-price">{row.currency} {(price ?? row.budget).toLocaleString('en-US')}<small>{price ? tr('for the plan', 'للخطة') : tr('highest budget', 'الميزانية القصوى')} · {row.currency} {+((price ?? row.budget) / row.sessions).toFixed(0)} / {tr('lesson', 'حصة')}</small></div>
  </div>
  {(role !== 'tutor' || mine) && <Steps row={row}/>}
  <div className="bf-next"><span>{next.text}</span><div className="bf-line">{extra}{next.href && <a className={'bf-btn' + (next.tone === 'act' ? '' : ' quiet')} href={next.href}>{next.label}</a>}</div></div>
 </article>
}

/** The four steps, shown on the home page and to families with no request yet. */
export function HowBidding({heading = true}: {heading?: boolean}) {
 const tr = useTr()
 const steps = [
  [tr('Post your request', 'أضف طلبك'), tr('Choose the subject, grade, budget and first lesson time. Posting is free.', 'اختر المادة والصف والميزانية وموعد أول حصة. الإضافة مجانية.')],
  [tr('Tutors send bids', 'المعلمون يقدمون العروض'), tr('Approved tutors reply with a price and a four-week plan for your child.', 'يرد معلمون معتمدون بسعر وخطة من أربعة أسابيع لطفلك.')],
  [tr('Choose one tutor', 'اختر معلماً واحداً'), tr('Compare the bids and choose. The tutor has 36 hours to accept.', 'قارن العروض واختر. لدى المعلم ٣٦ ساعة للقبول.')],
  [tr('Start with a free assessment', 'ابدأ بتقييم مجاني'), tr('Meet the tutor online first. Pay for the plan only if you want to go on.', 'قابل المعلم عبر الإنترنت أولاً. ادفع للخطة فقط إذا رغبت بالمتابعة.')],
 ]
 return <section id="how" className={heading ? 'mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6' : ''}>
  {heading && <h2 className="text-3xl font-bold tracking-tight text-[var(--vz-text)]">{tr('How it works', 'كيف يعمل')}</h2>}
  <ol className="bf-how">{steps.map(([name, text]) => <li key={name}><b>{name}</b><p>{text}</p></li>)}</ol>
 </section>
}
