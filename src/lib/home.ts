import type {Data} from '../components/Workspace'

// What the dashboard home shows, worked out from the lessons the page already has.
export type HomeRow = Data['bookings'][number]
export type ColumnKey = 'give' | 'student' | 'mark' | 'todo' | 'tutor' | 'done'
export type Column = {key: ColumnKey; act: boolean; rows: HomeRow[]}
/** One lesson or group class on the week strip. */
export type WeekItem = {id: string; at: string; title: string; note: string}

const DAY = 86400000
/** Due dates are days in Riyadh, the same as on the server. */
export const today = () => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10)
export const dueIn = (due: string, now: string) => Math.round((Date.parse(due.slice(0, 10)) - Date.parse(now)) / DAY)
const time = (b: HomeRow) => Date.parse(b.intro_time || '') || 0
const recent = (b: HomeRow, days: number) => Date.now() - time(b) < days * DAY
/** Homework can be given, answered and marked only after the report closed the lesson. */
const ready = (b: HomeRow) => b.paired && b.status === 'closed' && !!b.strengths

export function boardColumns(rows: HomeRow[], teacher: boolean): Column[] {
 const done = rows.filter(ready), given = done.filter((b) => b.homework)
 const byDue = (a: HomeRow, b: HomeRow) => a.homework!.due_date.localeCompare(b.homework!.due_date)
 const open = given.filter((b) => b.homework!.answer === null).sort(byDue)
 const answered = given.filter((b) => b.homework!.answer !== null && b.homework!.score === null).sort(byDue)
 const marked = given.filter((b) => b.homework!.score !== null && recent(b, 30)).sort((a, b) => time(b) - time(a))
 return teacher ? [
  // Homework is optional, so a lesson leaves this column after two weeks.
  {key: 'give', act: true, rows: done.filter((b) => !b.homework && recent(b, 14)).sort((a, b) => time(b) - time(a))},
  {key: 'student', act: false, rows: open},
  {key: 'mark', act: true, rows: answered},
  {key: 'done', act: false, rows: marked},
 ] : [
  {key: 'todo', act: true, rows: open},
  {key: 'tutor', act: false, rows: answered},
  {key: 'done', act: false, rows: marked},
 ]
}
/** The column a phone opens first: work to mark or answer, then anything else to do, then the first with a card. */
export const shownColumn = (columns: Column[]) => (columns.find((c) => ['mark', 'todo'].includes(c.key) && c.rows.length) || columns.find((c) => c.act && c.rows.length) || columns.find((c) => c.rows.length) || columns[0]).key

/** The next seven days as YYYY-MM-DD in the chosen city, starting today. */
export const dayKey = (at: string | number, zone: string) => new Date(at).toLocaleDateString('en-CA', {timeZone: 'Asia/' + zone})
export const weekDays = (zone: string) => Array.from({length: 7}, (_, i) => dayKey(Date.now() + i * DAY, zone))
/** Lessons that are booked and not over yet. */
export const coming = (rows: HomeRow[]) => rows.filter((b) => b.paired && b.status === 'scheduled' && !b.strengths && !b.no_show && time(b) + 3600000 > Date.now()).sort((a, b) => time(a) - time(b))
/** Lessons that ran and still need the tutor's report. */
export const unreported = (rows: HomeRow[]) => rows.filter((b) => b.paired && b.status === 'scheduled' && !!b.started_at && !b.strengths && !b.no_show && time(b) + 3600000 <= Date.now())
/** Average mark of the last 30 days, or nothing when no homework was marked. */
export function averageMark(rows: HomeRow[]) {
 const marks = rows.filter((b) => b.homework?.score != null && recent(b, 30)).map((b) => b.homework!.score!)
 return marks.length ? Math.round(marks.reduce((a, b) => a + b, 0) / marks.length) : undefined
}
