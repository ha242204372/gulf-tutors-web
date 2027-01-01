import {useEffect, useState} from 'react'
import {createPortal} from 'react-dom'
import {ChevronLeft, ChevronRight, Printer} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {brand, type Language} from '../config/brand'
import {messages} from '../i18n/messages'
import type {SubjectId} from '../data/tutors'
import type {Student} from '../lib/student'
import {shareUrl} from '../lib/whatsapp'
import {api, type Clip} from './clipApi'
import type {Work} from './Homework'
import {Logo} from './Logo'
import {Replays} from './ReplayList'
import './progress.css'
import './weekly.css'

type Row = {id: string; learner_id?: string; homework?: Work | null; intro_time?: string; subject?: string; attendance?: string; strengths?: string; next_steps?: string; status: string; paired: boolean}
type Summary = {en: string; ar: string}
type Card = {summary?: string; name?: string; dates: string; attended: string; homework: string; score: string; trend?: string; topics: string; strengths: string[]; next: string[]; upcoming?: string; exam?: string; example?: boolean; running?: boolean}

const DAY = 86400000
/** The Sunday that starts the week of a lesson, in Riyadh time (always three hours ahead of UTC). */
const weekOf = (time: number) => {
 const day = Math.floor((time + 3 * 3600000) / DAY) * DAY
 return day - new Date(day).getUTCDay() * DAY
}
const digits = (value: number | string, language: Language) => language === 'ar' ? String(value).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]) : String(value)
const locale = (language: Language) => language === 'ar' ? 'ar-EG' : 'en-GB'

function ReportCard({card, language}: {card: Card; language: Language}) {
 const r = messages[language].report
 const facts = [[r.attended, card.attended], [r.homework, card.homework], [r.score, card.score, card.trend]]
 const lines = [[r.topics, card.topics], [r.strengths, card.strengths.join(' · ')], [r.next, card.next.join(' · ')], [r.upcoming, card.upcoming], [r.exam, card.exam]]
 return <article className="weekly" lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'}>
  <header><div><b>{card.name || r.title}</b><small>{card.dates}</small></div>{card.example ? <em>{r.example}</em> : card.running && <em>{r.running}</em>}</header>
  {card.summary && <p className="weekly-ai"><b>{r.summary}</b><span dir="auto">{card.summary}</span></p>}
  <dl>{facts.map(([name, value, note]) => <div key={name}><dt>{name}</dt><dd>{value}{note && <small>{note}</small>}</dd></div>)}</dl>
  {lines.map(([name, value]) => value && <p key={name}><b>{name}</b><span dir="auto">{value}</span></p>)}
 </article>
}

/** The report as a message, in one language. */
function asText(card: Card, language: Language) {
 const r = messages[language].report
 return [
  `*${[r.title, card.example ? r.example : card.name].filter(Boolean).join(' · ')}*`, card.dates,
  ...(card.summary ? [`${r.summary}: ${card.summary}`] : []),
  `${r.attended}: ${card.attended}`, `${r.homework}: ${card.homework}`, `${r.score}: ${card.score}${card.trend ? ` (${card.trend})` : ''}`,
  ...[[r.topics, card.topics], [r.strengths, card.strengths.join(' · ')], [r.next, card.next.join(' · ')], [r.upcoming, card.upcoming], [r.exam, card.exam]].flatMap(([name, value]) => value ? [`${name}: ${value}`] : []),
 ].join('\n')
}

/** WhatsApp gets both languages, the one on screen first. Printing shows this report alone. */
function Actions({make, language}: {make: (language: Language) => Card; language: Language}) {
 const r = messages[language].report
 const [printing, print] = useState(false)
 useEffect(() => {
  if (!printing) return
  const done = () => print(false)
  window.addEventListener('afterprint', done)
  window.print()
  return () => window.removeEventListener('afterprint', done)
 }, [printing])
 const both = [language, language === 'ar' ? 'en' : 'ar'] as Language[]
 return <div className="weekly-actions">
  <a href={shareUrl([...both.map((l) => asText(make(l), l)), brand.name[language]].join('\n\n'))} target="_blank" rel="noreferrer">{r.share}</a>
  <button type="button" onClick={() => print(true)}><Printer size={16} aria-hidden="true"/>{r.print}</button>
  {printing && createPortal(<div className="lp-paper weekly-paper"><Logo className="mb-4 h-10"/><ReportCard card={make(language)} language={language}/></div>, document.body)}
 </div>
}

/** Recordings of the week. The server lists one only when both sides agreed to it. */
function Recordings({lessons, ar}: {lessons: Row[]; ar: boolean}) {
 const {t} = useApp()
 const [found, set] = useState<string[]>([])
 const ids = lessons.map((b) => b.id).join()
 useEffect(() => {
  let alive = true
  void Promise.all(ids.split(',').map((id) => api(id, 'list').then((v) => v.agreed && v.items.some((c: Clip) => c.finished) ? [id] : []).catch(() => []))).then((v) => { if (alive) set(v.flat()) })
  return () => { alive = false }
 }, [ids])
 if (!found.length) return null
 return <details className="weekly-clips"><summary>{t.report.recording}</summary>{found.map((id) => <Replays key={id} id={id} ar={ar}/>)}</details>
}

/** The AI summary of each student's finished week, as it arrives. The report does not wait for it. */
function useSummaries(week: number | undefined, learners: string) {
 const [found, set] = useState<Record<string, Summary>>({})
 useEffect(() => {
  if (week === undefined || week >= weekOf(Date.now())) return
  let alive = true
  // The text is written while the page is open, so the page asks again: every 10 seconds, for 10 minutes at most.
  const ask = (id: string, left: number): Promise<void> => fetch('/api/report-summary', {
   method: 'POST', headers: {'Content-Type': 'application/json'}, signal: AbortSignal.timeout(20000),
   body: JSON.stringify({learner: id || null, week: new Date(week).toISOString().slice(0, 10)}),
  }).then((r) => r.ok ? r.json() : null).then((v) => {
   if (!alive) return
   if (v?.summary) set((old) => ({...old, [week + id]: v.summary}))
   else if (v?.pending && left > 0) setTimeout(() => { if (alive) void ask(id, left - 1) }, 10000)
  }).catch(() => {})
  for (const id of learners.split(',')) void ask(id, 60)
  return () => { alive = false }
 }, [week, learners])
 return found
}

/** One card per student for a chosen week, made from the lessons, attendance, homework and lesson reports already saved. */
export function WeeklyReport({rows, students}: {rows: Row[]; students: Student[]}) {
 const {t, language, currency} = useApp(), ar = language === 'ar', r = t.report
 const zone = currency === 'AED' ? 'Asia/Dubai' : 'Asia/Riyadh'
 const now = Date.now(), current = weekOf(now)
 const lessons = rows.filter((b) => b.paired && b.intro_time && b.status !== 'cancelled')
 const held = lessons.filter((b) => b.strengths || b.attendance || Date.parse(b.intro_time!) + 3600000 <= now)
 const weeks = [...new Set(held.map((b) => weekOf(Date.parse(b.intro_time!))))].sort((a, b) => b - a)
 // Opens on the last full week, which is the one the Sunday notification is about.
 const [picked, pick] = useState<number>()
 const week = picked ?? weeks.find((w) => w < current) ?? weeks[0]
 const withNotes = [...new Set(held.filter((b) => b.strengths && weekOf(Date.parse(b.intro_time!)) === week).map((b) => b.learner_id || ''))].sort().join()
 const summaries = useSummaries(held.some((b) => b.strengths && weekOf(Date.parse(b.intro_time!)) === week) ? week : undefined, withNotes)
 if (week === undefined) return <section><h2>{r.title}</h2><p>{r.none}</p></section>
 const day = (v: number, l: Language) => new Date(v).toLocaleDateString(locale(l), {day: 'numeric', month: 'short', timeZone: 'UTC'})
 const dates = (l: Language) => `${day(week, l)} – ${day(week + 6 * DAY, l)}`
 const at = weeks.indexOf(week)
 const cards = [...students, {id: '', nickname: ''} as Student].flatMap(({id, nickname, exam}) => {
  const own = held.filter((b) => (b.learner_id || '') === id)
  const during = (w: number) => own.filter((b) => weekOf(Date.parse(b.intro_time!)) === w)
  const mine = during(week)
  if (!mine.length) return []
  const average = (list: Row[]) => {
   const graded = list.filter((b) => b.homework?.score != null)
   return graded.length ? Math.round(graded.reduce((n, b) => n + b.homework!.score!, 0) / graded.length) : null
  }
  const marked = mine.filter((b) => b.attendance), work = mine.filter((b) => b.homework)
  const score = average(mine), before = average(during(week - 7 * DAY))
  const coming = lessons.filter((b) => (b.learner_id || '') === id && b.status === 'scheduled' && Date.parse(b.intro_time!) > now).sort((a, b) => a.intro_time!.localeCompare(b.intro_time!))[0]
  const make = (l: Language): Card => {
   const m = messages[l], subject = (s?: string | null) => s ? m.subjects[s as SubjectId] || s : ''
   const change = score !== null && before !== null ? score - before : null
   return {
    summary: summaries[week + id]?.[l], name: nickname, dates: dates(l), running: week === current,
    attended: marked.length ? digits(`${marked.filter((b) => b.attendance !== 'absent').length} / ${mine.length}`, l) : '—',
    homework: work.length ? digits(`${work.filter((b) => b.homework!.answer).length} / ${work.length}`, l) : '—',
    score: score !== null ? digits(score, l) + '%' : '—',
    trend: change === null ? undefined : change ? (change > 0 ? '▲ ' : '▼ ') + m.report.trend.replace('{n}', digits(Math.abs(change), l)) : m.report.same,
    topics: [...new Set(mine.map((b) => subject(b.subject)))].filter(Boolean).join(' · '),
    strengths: [...new Set(mine.flatMap((b) => b.strengths || []))], next: [...new Set(mine.flatMap((b) => b.next_steps || []))],
    upcoming: coming && new Date(coming.intro_time!).toLocaleString(locale(l), {timeZone: zone, weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}),
    exam: exam ? [subject(exam.subject), new Date(exam.date).toLocaleDateString(locale(l), {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'}), exam.target && `${m.report.target} ${exam.target}`].filter(Boolean).join(' · ') : undefined,
   }
  }
  return [<div key={id}><ReportCard card={make(language)} language={language}/><Actions make={make} language={language}/><Recordings lessons={mine} ar={ar}/></div>]
 })
 return <section>
  <div className="weekly-bar"><h2>{r.title}</h2><div>
   <button type="button" disabled={at >= weeks.length - 1} onClick={() => pick(weeks[at + 1])} aria-label={r.previous}><ChevronLeft className="rtl:rotate-180"/></button><span>{dates(language)}</span>
   <button type="button" disabled={at <= 0} onClick={() => pick(weeks[at - 1])} aria-label={r.following}><ChevronRight className="rtl:rotate-180"/></button></div></div>
  <div className="weekly-list">{cards}</div>
 </section>
}

const example = (language: Language): Card => language === 'ar' ? {
 example: true, dates: 'الأحد إلى السبت', attended: '٢ / ٢', homework: '٢ / ٢', score: '٨٤%', trend: '▲ ' + messages.ar.report.trend.replace('{n}', '٦'), topics: 'الرياضيات',
 strengths: ['يحل معادلات الخطوتين دون مساعدة'], next: ['الكسور في المسائل اللفظية'], upcoming: 'الاثنين ٥:٠٠ مساءً',
} : {
 example: true, dates: 'Sunday to Saturday', attended: '2 / 2', homework: '2 / 2', score: '84%', trend: '▲ ' + messages.en.report.trend.replace('{n}', '6'), topics: 'Mathematics',
 strengths: ['Solves two-step equations without help'], next: ['Fractions in word problems'], upcoming: 'Monday, 5:00 pm',
}

/** The same card with made-up content, labelled as an example. `full` adds the language switch and the share and print buttons. */
export function WeeklyExample({full = false}: {full?: boolean}) {
 const {language} = useApp()
 const [chosen, choose] = useState<Language>()
 const shown = chosen ?? language
 if (!full) return <ReportCard card={example(language)} language={language}/>
 return <div>
  <div className="weekly-switch" role="group" aria-label={messages[language].report.language}>
   {(['en', 'ar'] as const).map((l) => <button key={l} type="button" lang={l} aria-pressed={shown === l} onClick={() => choose(l)}>{l === 'en' ? 'English' : 'العربية'}</button>)}
  </div>
  <ReportCard card={example(shown)} language={shown}/>
  <Actions make={example} language={shown}/>
 </div>
}
