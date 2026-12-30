import {useState} from 'react'
import {useApp} from '../context/AppContext'
import {dayKey, weekDays, type WeekItem} from '../lib/home'
import {useTr} from './BidFlow'

/** The next seven days. Pick a day to see its classes. */
export function WeekStrip({items, zone, failed}: {items: WeekItem[]; zone: string; failed: boolean}) {
 const tr = useTr(), {language} = useApp(), ar = language === 'ar', locale = ar ? 'ar-SA-u-ca-gregory' : 'en-GB'
 const days = weekDays(zone), on = (day: string) => items.filter((v) => dayKey(v.at, zone) === day)
 const [picked, pick] = useState('')
 const day = days.includes(picked) ? picked : days.find((d) => on(d).length) || days[0]
 const text = (d: string, options: Intl.DateTimeFormatOptions) => new Date(d + 'T12:00:00Z').toLocaleDateString(locale, {timeZone: 'UTC', ...options})
 const list = on(day)
 return <section className="dh-panel dh-week" aria-label={tr('Next 7 days', 'الأيام السبعة القادمة')}>
  <div className="bf-line"><h2>{tr('Next 7 days', 'الأيام السبعة القادمة')}</h2><a className="bf-link" href="#dashboard/bookings">{tr('All lessons', 'كل الحصص')}</a></div>
  <div className="dh-days">{days.map((d) => {
   const n = on(d).length
   return <button type="button" key={d} aria-pressed={d === day} aria-label={text(d, {weekday: 'long', day: 'numeric', month: 'long'}) + ', ' + n + ' ' + tr('classes', 'حصص')} onClick={() => pick(d)}><small>{text(d, {weekday: 'short'})}</small><b>{text(d, {day: 'numeric'})}</b><i aria-hidden="true">{n || ''}</i></button>
  })}</div>
  <p className="dh-day">{day === days[0] ? tr('Today', 'اليوم') : text(day, {weekday: 'long', day: 'numeric', month: 'long'})}<span>{zone === 'Dubai' ? tr('Dubai time', 'بتوقيت دبي') : tr('Riyadh time', 'بتوقيت الرياض')}</span></p>
  {list.length ? <ol className="dh-agenda">{list.map((v) => <li key={v.id}><time dateTime={v.at}>{new Date(v.at).toLocaleTimeString(locale, {timeZone: 'Asia/' + zone, hour: '2-digit', minute: '2-digit'})}</time><div><b>{v.title}</b><span>{v.note}</span></div></li>)}</ol>
   : <p className="dh-none">{items.length ? tr('No class on this day.', 'لا توجد حصص في هذا اليوم.') : tr('No class in the next 7 days.', 'لا توجد حصص في الأيام السبعة القادمة.')}</p>}
  {failed && <p role="alert" className="dh-none">{tr('Group classes could not be loaded.', 'تعذر تحميل الحصص الجماعية.')}</p>}
 </section>
}
