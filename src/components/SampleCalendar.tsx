import {useMemo, useState} from 'react'
import {useApp} from '../context/AppContext'
import {Planner, slotRange, zoneOffset} from './Planner'

const HOUR = 3600000, DAY = 24 * HOUR

/** "Sunday 3 January · 16:00 – 17:00 · Riyadh time" */
export function spokenTime(time: string, zone: string, ar: boolean) {
 const day = new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en-GB', {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/' + zone}).format(new Date(time))
 return day + ' · ' + slotRange(time, zone) + ' · ' + (zone === 'Dubai' ? (ar ? 'بتوقيت دبي' : 'Dubai time') : ar ? 'بتوقيت الرياض' : 'Riyadh time')
}

/** Sunday to Thursday, 16:00 to 21:00 Riyadh time, from tomorrow for 60 days. */
function exampleTimes() {
 const shift = zoneOffset('Riyadh') * HOUR, today = Math.floor((Date.now() + shift) / DAY) * DAY
 return Array.from({length: 60}, (_, i) => today + (i + 1) * DAY)
  .filter((day) => new Date(day).getUTCDay() < 5)
  .flatMap((day) => [16, 17, 18, 19, 20].map((hour) => ({starts_at: new Date(day + hour * HOUR - shift).toISOString()})))
}

/** The calendar on a sample profile. Nothing is booked here: the chosen time goes into a free assessment request to our team. */
export function SampleCalendar({onRequest}: {onRequest: (time: string) => void}) {
 const {language, currency} = useApp()
 const ar = language === 'ar', tr = (en: string, arab: string) => (ar ? arab : en)
 const [zone, setZone] = useState(currency === 'AED' ? 'Dubai' : 'Riyadh'), [time, choose] = useState('')
 const slots = useMemo(exampleTimes, [])
 return <div className="grid gap-3 text-start">
  <p className="leading-7 text-[var(--vz-text-2)]">{tr('These are example times. Pick the time that suits you, and we will look for a real tutor for it.', 'هذه مواعيد للمثال. اختر الموعد الذي يناسبك وسنبحث لك عن معلم حقيقي فيه.')}</p>
  <Planner slots={slots} zone={zone} z={setZone} ar={ar} value={time} onPick={choose} foot={time
   ? <div className="pl-reserve"><div className="pl-sum"><small>{tr('Your time', 'موعدك')}</small><b>{spokenTime(time, zone, ar)}</b></div><button type="button" className="pl-main" onClick={() => onRequest(time)}>{tr('Request a free assessment', 'اطلب تقييماً مجانياً')}</button></div>
   : <p>{tr('Choose a day, then a time.', 'اختر اليوم ثم الوقت.')}</p>}/>
 </div>
}
