import {useEffect, useState} from 'react'
import {BadgeCheck, Check, FileCheck2, Lock, ShieldCheck, Star, UserRound} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {vettingSteps, type Badge, type Tutor, type VettingStep} from '../data/tutors'
import {Modal} from './Modal'
import './trust.css'

type Trust = {verified_on: string | null; checks: {kind: VettingStep; checked_on: string}[]; badges: {kind: Badge; checked_on?: string}[]}
const icons = {verified: BadgeCheck, top: Star, permit: FileCheck2, freelance: FileCheck2, background: ShieldCheck, female: UserRound}

/** Name and meaning of each badge. The words say "on file", never "licensed by". */
function useBadges(): Record<Badge, [name: string, meaning: string]> {
 const {language, t} = useApp(), tr = (en: string, ar: string) => language === 'ar' ? ar : en
 return {
  verified: [tr('Verified Tutor', 'معلم موثّق'), tr('Identity, qualifications and demo lesson are all checked.', 'تم التحقق من الهوية والمؤهلات والحصة التجريبية.')],
  top: [tr('Top-Rated', 'الأعلى تقييماً'), tr('At least 5 ratings with an average of 4.5 or more, 10 lessons with a report, and no missed lesson in the last 90 days.', '٥ تقييمات على الأقل بمتوسط ٤٫٥ أو أكثر، و١٠ حصص مع تقرير، ودون أي حصة فائتة خلال آخر ٩٠ يوماً.')],
  permit: [tr('UAE Private Tutor Permit on file', 'تصريح التدريس الخصوصي في الإمارات مسجّل لدينا'), tr('Our team has seen the permit. It has not expired.', 'اطّلع فريقنا على التصريح وهو ساري المفعول.')],
  freelance: [tr('Freelance document on file', 'وثيقة العمل الحر مسجّلة لدينا'), tr('Our team has seen the Saudi freelance document. It has not expired.', 'اطّلع فريقنا على وثيقة العمل الحر السعودية وهي سارية المفعول.')],
  background: [tr('Background Check on file', 'شهادة حسن السيرة مسجّلة لدينا'), tr('Our team has seen a police certificate.', 'اطّلع فريقنا على شهادة صادرة من الشرطة.')],
  female: [t.tutors.female, ''],
 }
}

/** The badges the server gave this tutor. `skip` leaves out one that the page already shows. */
export function TrustBadges({badges, skip}: {badges?: Badge[]; skip?: Badge}) {
 const words = useBadges(), shown = badges?.filter((b) => b !== skip) ?? []
 if (!shown.length) return null
 return <ul className="trust-badges">{shown.map((b) => {
  const Icon = icons[b]
  return <li key={b} className={'glass-pill is-' + b}><Icon aria-hidden="true"/>{words[b][0]}</li>
 })}</ul>
}

/** The top of a tutor's page: name, badges, a tick for each passed check, and the dialog that explains them. */
export function TutorTrust({tutor}: {tutor: Tutor}) {
 const {language, t} = useApp(), ar = language === 'ar', tr = (en: string, arabic: string) => ar ? arabic : en
 const words = useBadges()
 const [open, show] = useState(false), [trust, set] = useState<Trust>(), [failed, fail] = useState(false), [turn, again] = useState(0)
 useEffect(() => {
  if (tutor.sample) return
  let active = true
  fail(false)
  fetch(`/api/tutors/${encodeURIComponent(tutor.id)}/trust`).then((r) => r.ok ? r.json() : Promise.reject()).then((v: Trust) => active && set(v), () => active && fail(true))
  return () => { active = false }
 }, [tutor.id, turn])
 const day = (v: string) => new Date(v + 'T00:00:00Z').toLocaleDateString(ar ? 'ar-EG' : 'en-GB', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'})
 const passed = vettingSteps.filter((k) => tutor.checks?.includes(k))
 const extra = trust?.badges.filter((b) => words[b.kind][1] && b.kind !== 'verified') ?? []
 return <><header className="trust glass-panel">
  <h1>{tutor.name[language]}</h1>
  {tutor.sample ? <p>{tr('Sample profile', 'ملف تجريبي')}</p> : <>
   <TrustBadges badges={tutor.badges}/>
   {passed.length ? <ul className="trust-ticks">{passed.map((k) => <li key={k}><i aria-hidden="true"><Check/></i>{t.vetting.steps[k].title}</li>)}</ul> : <p>{t.vetting.reviewed}</p>}
   {tutor.badges?.includes('verified') && <p className="trust-date">{trust?.verified_on ? tr('Verified on ', 'تم التحقق في ') + day(trust.verified_on) : ' '}</p>}
   <button type="button" className="trust-open" onClick={() => show(true)}><ShieldCheck aria-hidden="true"/>{tr('How we verified this tutor', 'كيف تحققنا من هذا المعلم')}</button>
  </>}
 </header>
 {/* Outside the glass panel: its backdrop-filter would hold a fixed dialog inside the panel. */}
 <Modal glass open={open} onClose={() => show(false)} title={tr('What we checked', 'ما الذي تحققنا منه')}>
  {failed ? <div role="alert"><p>{tr('The checks could not be loaded.', 'تعذر تحميل الفحوصات.')}</p><button type="button" className="trust-open" onClick={() => again(turn + 1)}>{tr('Try again', 'حاول مجدداً')}</button></div>
   : !trust ? <div role="status"><span className="sr-only">{tr('Loading…', 'جارٍ التحميل…')}</span>{vettingSteps.map((k) => <div key={k} className="trust-wait"/>)}</div>
   : <>
    <ul className="trust-list">{vettingSteps.map((k) => {
     const done = trust.checks.find((c) => c.kind === k)
     return <li key={k} className={done ? 'is-done' : ''}><i aria-hidden="true">{done ? <Check/> : '–'}</i><div><b>{t.vetting.steps[k].title}</b><p>{t.vetting.steps[k].body}</p></div><small>{done ? day(done.checked_on) : t.vetting.pending}</small></li>
    })}{extra.map(({kind, checked_on}) => {
     const Icon = icons[kind]
     return <li key={kind} className="is-done"><i aria-hidden="true"><Icon/></i><div><b>{words[kind][0]}</b><p>{words[kind][1]}</p></div>{checked_on && <small>{day(checked_on)}</small>}</li>
    })}</ul>
    <p className="trust-private"><Lock aria-hidden="true"/><span>{tr('Only our admins can open a tutor’s documents. We never show ID numbers, permit numbers or files to families.', 'لا يفتح مستندات المعلم إلا مشرفونا. ولا نعرض للأسر أرقام الهوية أو التصاريح أو الملفات.')}</span></p>
   </>}
 </Modal>
 </>
}
