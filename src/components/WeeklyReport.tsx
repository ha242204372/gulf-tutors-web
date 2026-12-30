import {useState} from 'react'
import {ChevronLeft, ChevronRight} from 'lucide-react'
import {useApp} from '../context/AppContext'
import type {SubjectId} from '../data/tutors'
import type {Work} from './Homework'
import './weekly.css'

type Row = {id: string; learner_id?: string; homework?: Work | null; intro_time?: string; subject?: string; attendance?: string; strengths?: string; next_steps?: string; status: string; paired: boolean}
type Card = {name?: string; dates: string; attended: string; homework: string; score: string; topics: string; strengths: string[]; next: string[]; upcoming?: string; example?: boolean; running?: boolean}

const DAY = 86400000
/** The Sunday that starts the week of a lesson, in Riyadh time (always three hours ahead of UTC). */
const weekOf = (time: number) => {
 const day = Math.floor((time + 3 * 3600000) / DAY) * DAY
 return day - new Date(day).getUTCDay() * DAY
}

function ReportCard({card}: {card: Card}) {
 const {t} = useApp(), r = t.report
 const facts = [[r.attended, card.attended], [r.homework, card.homework], [r.score, card.score]]
 return <article className="weekly">
  <header><div><b>{card.name || r.title}</b><small>{card.dates}</small></div>{card.example ? <em>{r.example}</em> : card.running && <em>{r.running}</em>}</header>
  <dl>{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
  {card.topics && <p><b>{r.topics}</b>{card.topics}</p>}
  {card.strengths.length > 0 && <p dir="auto"><b>{r.strengths}</b>{card.strengths.join(' · ')}</p>}
  {card.next.length > 0 && <p dir="auto"><b>{r.next}</b>{card.next.join(' · ')}</p>}
  {card.upcoming && <p><b>{r.upcoming}</b>{card.upcoming}</p>}
 </article>
}

/** One card per student for a chosen week, made from the lessons, attendance, homework and lesson reports already saved. */
export function WeeklyReport({rows, students}: {rows: Row[]; students: {id: string; nickname: string}[]}) {
 const {t, language, currency} = useApp(), ar = language === 'ar', r = t.report
 const zone = currency === 'AED' ? 'Asia/Dubai' : 'Asia/Riyadh'
 const now = Date.now(), current = weekOf(now)
 const lessons = rows.filter((b) => b.paired && b.intro_time && b.status !== 'cancelled')
 const held = lessons.filter((b) => b.strengths || b.attendance || Date.parse(b.intro_time!) + 3600000 <= now)
 const weeks = [...new Set(held.map((b) => weekOf(Date.parse(b.intro_time!))))].sort((a, b) => b - a)
 // Opens on the last full week, which is the one the Sunday notification is about.
 const [picked, pick] = useState<number>()
 const week = picked ?? weeks.find((w) => w < current) ?? weeks[0]
 if (week === undefined) return <section><h2>{r.title}</h2><p>{r.none}</p></section>
 const day = (v: number) => new Date(v).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', {day: 'numeric', month: 'short', timeZone: 'UTC'})
 const number = (v: number | string) => ar ? String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]) : String(v)
 const dates = `${day(week)} – ${day(week + 6 * DAY)}`
 const at = weeks.indexOf(week)
 const inWeek = held.filter((b) => weekOf(Date.parse(b.intro_time!)) === week)
 const cards = [...students, {id: '', nickname: ''}].flatMap(({id, nickname}) => {
  const mine = inWeek.filter((b) => (b.learner_id || '') === id)
  if (!mine.length) return []
  const marked = mine.filter((b) => b.attendance), work = mine.filter((b) => b.homework), graded = work.filter((b) => b.homework!.score != null)
  const coming = lessons.filter((b) => (b.learner_id || '') === id && b.status === 'scheduled' && Date.parse(b.intro_time!) > now).sort((a, b) => a.intro_time!.localeCompare(b.intro_time!))[0]
  return [<ReportCard key={id} card={{
   name: nickname, dates, running: week === current,
   attended: marked.length ? number(`${marked.filter((b) => b.attendance !== 'absent').length} / ${mine.length}`) : '—',
   homework: work.length ? number(`${work.filter((b) => b.homework!.answer).length} / ${work.length}`) : '—',
   score: graded.length ? number(Math.round(graded.reduce((n, b) => n + b.homework!.score!, 0) / graded.length)) + '%' : '—',
   topics: [...new Set(mine.map((b) => b.subject && (t.subjects[b.subject as SubjectId] || b.subject)))].filter(Boolean).join(' · '),
   strengths: [...new Set(mine.flatMap((b) => b.strengths || []))], next: [...new Set(mine.flatMap((b) => b.next_steps || []))],
   upcoming: coming && new Date(coming.intro_time!).toLocaleString(ar ? 'ar-EG' : 'en-GB', {timeZone: zone, weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}),
  }}/>]
 })
 return <section>
  <div className="weekly-bar"><h2>{r.title}</h2><div>
   <button type="button" disabled={at >= weeks.length - 1} onClick={() => pick(weeks[at + 1])} aria-label={r.previous}><ChevronLeft className="rtl:rotate-180"/></button><span>{dates}</span>
   <button type="button" disabled={at <= 0} onClick={() => pick(weeks[at - 1])} aria-label={r.following}><ChevronRight className="rtl:rotate-180"/></button></div></div>
  <div className="weekly-list">{cards}</div>
 </section>
}

/** The same card with made-up content, labelled as an example. */
export function WeeklyExample() {
 const {language} = useApp(), ar = language === 'ar'
 return <ReportCard card={ar ? {
  example: true, dates: 'الأحد إلى السبت', attended: '٢ / ٢', homework: '٢ / ٢', score: '٨٤%', topics: 'الرياضيات',
  strengths: ['يحل معادلات الخطوتين دون مساعدة'], next: ['الكسور في المسائل اللفظية'], upcoming: 'الاثنين ٥:٠٠ مساءً',
 } : {
  example: true, dates: 'Sunday to Saturday', attended: '2 / 2', homework: '2 / 2', score: '84%', topics: 'Mathematics',
  strengths: ['Solves two-step equations without help'], next: ['Fractions in word problems'], upcoming: 'Monday, 5:00 pm',
 }}/>
}
