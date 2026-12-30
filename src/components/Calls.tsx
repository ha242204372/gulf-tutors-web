import {useEffect, useState, type FormEvent, type ReactNode} from 'react'
import {MessageCircle, Phone} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {when, type Tr} from '../lib/bidFlow'
import type {Student} from '../lib/student'
import {joinPhone} from '../lib/whatsapp'
import {useTr} from './BidFlow'
import {Chips} from './Chips'
import {PostRequest} from './Market'
import {PhoneField} from './PhoneField'
import {studentLine, subjectName} from './Students'

export type Call = {
 id: string; phone: string; best_time: string; note?: string | null; state: string; tries: number; last_try?: string | null; created_at: string
 // The rest is sent to the team only.
 ended_at?: string | null; team_note?: string | null; request_id?: string | null; email?: string; display_name?: string | null; learners?: Student[]
}
type Lists = {calls: Call[]; past?: Call[]}

const callTimes = ['any', 'morning', 'afternoon', 'evening']
const callTime = (id: string, tr: Tr) => ({
 any: tr('Any time', 'أي وقت'),
 morning: tr('Morning', 'صباحاً'),
 afternoon: tr('Afternoon (3 to 6 pm)', 'بعد الظهر (٣ إلى ٦ م)'),
 evening: tr('Evening (6 to 9 pm)', 'مساءً (٦ إلى ٩ م)'),
} as Record<string, string>)[id] || id
// A number from the Emirates is on Dubai time and pays in dirhams.
const zoneOf = (c: Call) => (c.phone.startsWith('+971') ? 'Dubai' : 'Riyadh')

async function send(body: object) {
 const r = await fetch('/api/calls', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})
 return r.status
}

/** The waiting calls (for a parent, at most their own), or undefined until the first answer. */
export function useCalls(on = true, every = 15000) {
 const [lists, set] = useState<Lists>(), [failed, fail] = useState(false)
 async function load() {
  try {
   const r = await fetch('/api/calls')
   if (!r.ok) throw Error()
   set(await r.json()); fail(false)
  } catch { fail(true) }
 }
 useEffect(() => {
  if (!on) return
  void load()
  const timer = setInterval(() => { if (!document.hidden) void load() }, every)
  return () => clearInterval(timer)
 }, [on])
 return {lists, failed, load}
}

/** Offers a call where a parent may be stuck, or says that one is coming. */
export function CallOffer({call}: {call?: Call}) {
 const tr = useTr()
 return <div className="bf-card bf-call">
  <div><h3>{call ? tr('We will call you', 'سنتصل بك') : tr('Prefer to talk?', 'تفضل التحدث معنا؟')}</h3>
   <p className="bf-mute">{call ? <><bdi dir="ltr">{call.phone}</bdi> · {callTime(call.best_time, tr)}</> : tr('Our advisor calls you and writes the request with you. You still choose the tutor.', 'يتصل بك مستشارنا ويكتب الطلب معك، ويبقى اختيار المعلم لك.')}</p></div>
  <a className="bf-btn quiet" href="#dashboard/call">{!call && <Phone size={17} aria-hidden="true"/>}{call ? tr('Change', 'تغيير') : tr('Call me', 'اتصلوا بي')}</a>
 </div>
}

/** The parent's page: ask for a call, change it, or cancel it. */
export function CallMe({phone, students}: {phone?: string | null; students: number}) {
 const tr = useTr(), {language} = useApp()
 const {lists, failed, load} = useCalls()
 const [editing, edit] = useState(false), [time, pick] = useState('any'), [busy, wait] = useState(false), [error, fail] = useState('')
 const call = lists?.calls[0]
 async function act(body: object) {
  wait(true); fail('')
  try {
   const status = await send(body)
   if (status === 429) fail(tr('You changed this too many times today. Try again tomorrow.', 'غيّرت الطلب مرات كثيرة اليوم. حاول غداً.'))
   else if (status !== 200 && status !== 409) fail(tr('Could not save. Try again.', 'تعذر الحفظ. حاول مجدداً.'))
   else { await load(); edit(false); window.scrollTo(0, 0) }
  } catch { fail(tr('Could not connect. Try again.', 'تعذر الاتصال. حاول مجدداً.')) } finally { wait(false) }
 }
 function submit(e: FormEvent<HTMLFormElement>) {
  e.preventDefault()
  const d = new FormData(e.currentTarget), full = joinPhone(String(d.get('code')), String(d.get('phone')))
  if (!full) { fail(tr('Check the phone number. Example: 50 123 4567', 'تحقق من رقم الهاتف. مثال: \u206650 123 4567\u2069')); document.getElementById('vz-phone')?.focus(); return }
  void act({action: 'ask', phone: full, time, note: d.get('note')})
 }
 const problem = error && <p role="alert" className="bf-error">{error}</p>
 if (!lists) return <div className="marketplace job-page bf"><p role="status">{failed ? tr('Could not connect. Trying again.', 'تعذر الاتصال. نحاول مجدداً.') : tr('Loading…', 'جارٍ التحميل…')}</p></div>
 if (call && !editing) return <div className="marketplace job-page bf">
  <div className="bf-card act" role="status">
   <h2>{tr('We will call you', 'سنتصل بك')}</h2>
   <dl className="bf-facts"><div><dt>{tr('Number', 'الرقم')}</dt><dd><bdi dir="ltr">{call.phone}</bdi></dd></div><div><dt>{tr('Best time', 'أفضل وقت')}</dt><dd>{callTime(call.best_time, tr)}</dd></div>{call.note && <div><dt>{tr('Your note', 'ملاحظتك')}</dt><dd dir="auto">{call.note}</dd></div>}</dl>
   {!!call.tries && call.last_try && <p style={{marginTop: 14}}>{tr('We called and could not reach you: ', 'اتصلنا ولم نتمكن من الوصول إليك: ')}{when(call.last_try, language, zoneOf(call))}. {tr('We will try again. Check the number above.', 'سنحاول مجدداً. تأكد من الرقم أعلاه.')}</p>}
   {problem}
   <div className="bf-actions"><button type="button" className="bf-btn quiet" onClick={() => { pick(call.best_time); edit(true) }}>{tr('Change', 'تغيير')}</button>
    <button type="button" className="bf-link" disabled={busy} onClick={() => { if (confirm(tr('Cancel the call?', 'إلغاء المكالمة؟'))) void act({action: 'cancel'}) }}>{tr('I no longer need a call', 'لم أعد بحاجة إلى مكالمة')}</button></div>
  </div>
  <CallSteps/>
  {!students && <div className="bf-card"><div className="bf-next" style={{marginTop: 0}}><span>{tr('Make the call shorter: add the class and subjects now.', 'لمكالمة أقصر: أضف الصف والمواد الآن.')}</span><a className="bf-btn quiet" href="#dashboard/family">{tr('Add a student', 'أضف طالباً')}</a></div></div>}
 </div>
 return <div className="marketplace job-page bf">
  <form className="bf-card bf-form" onSubmit={submit} onChange={() => { if (error) fail('') }}>
   <p>{tr('Our advisor calls you and writes the request with you. It is free, and you still choose the tutor.', 'يتصل بك مستشارنا ويكتب الطلب معك. الخدمة مجانية، ويبقى اختيار المعلم لك.')}</p>
   <PhoneField className="bf-phone" label={tr('Phone number', 'رقم الهاتف')} hint={tr('Only our team sees it. Tutors do not.', 'يراه فريقنا فقط، ولا يراه المعلمون.')} value={call?.phone || phone} required/>
   <Chips name="time" legend={tr('Best time to call', 'أفضل وقت للاتصال')} value={time} change={pick} options={callTimes.map((v) => [v, callTime(v, tr)])}/>
   <label><span>{tr('What do you need help with? (optional)', 'بماذا نساعدك؟ (اختياري)')}</span><textarea name="note" rows={2} maxLength={300} defaultValue={call?.note || ''} placeholder={tr('Maths for my daughter, exam in May', 'رياضيات لابنتي، والاختبار في مايو')}/></label>
   {problem}
   <div className="bf-actions"><button className="bf-btn" disabled={busy}><Phone size={17} aria-hidden="true"/>{call ? tr('Save', 'حفظ') : tr('Call me', 'اتصلوا بي')}</button>
    {call ? <button type="button" className="bf-link" onClick={() => edit(false)}>{tr('Back', 'رجوع')}</button> : <a className="bf-link" href="#jobs/new">{tr('Write the request myself', 'أكتب الطلب بنفسي')}</a>}</div>
  </form>
 </div>
}

function CallSteps() {
 const tr = useTr()
 return <ol className="bf-how bf-how3">{[
  [tr('We call you', 'نتصل بك'), tr('Tell us the subject, class, budget and times that suit you.', 'أخبرنا بالمادة والصف والميزانية والأوقات المناسبة.')],
  [tr('We write the request', 'نكتب الطلب'), tr('It appears under My requests, and approved tutors send bids.', 'يظهر ضمن طلباتي، ويرسل المعلمون المعتمدون عروضهم.')],
  [tr('You choose the tutor', 'أنت تختار المعلم'), tr('Compare prices and plans. The first assessment is free.', 'قارن الأسعار والخطط. التقييم الأول مجاني.')],
 ].map(([name, text]) => <li key={name}><b>{name}</b><p>{text}</p></li>)}</ol>
}

/** The team's page: who to call, and the request form to fill in during the call. */
export function Calls({id}: {id?: string}) {
 const tr = useTr(), {language} = useApp()
 const {lists, failed, load} = useCalls()
 const [busy, wait] = useState(false), [notice, say] = useState<ReactNode>(''), [closing, close] = useState('')
 // Kept while the form is open, so a refresh cannot take it away in the middle of a call.
 const [open, hold] = useState<Call>()
 useEffect(() => { if (!id) hold(undefined); else if (open?.id !== id) { const c = lists?.calls.find((v) => v.id === id); if (c) { say(''); hold(c) } } }, [id, lists])
 async function act(body: object, done: string) {
  wait(true); say('')
  try {
   const status = await send(body)
   say(status === 200 ? done : status === 409 ? tr('This call was already dealt with or cancelled.', 'تمت معالجة هذه المكالمة أو إلغاؤها.') : tr('Could not save. Try again.', 'تعذر الحفظ. حاول مجدداً.'))
   if (status === 200) close('')
   await load()
  } catch { say(tr('Could not connect. Try again.', 'تعذر الاتصال. حاول مجدداً.')) } finally { wait(false) }
 }
 const status = notice && <p role="status" className="bf-note">{notice}</p>
 if (id && open) return <WriteRequest key={open.id} call={open} done={(made) => { say(made); void load(); location.hash = '#dashboard/calls'; window.scrollTo(0, 0) }}/>
 return <div className="marketplace job-page bf">{status}
  {!lists ? <p role="status">{failed ? tr('Could not connect. Trying again.', 'تعذر الاتصال. نحاول مجدداً.') : tr('Loading…', 'جارٍ التحميل…')}</p> : <>
   {id && <p className="bf-note">{tr('This call is no longer waiting.', 'لم تعد هذه المكالمة بالانتظار.')}</p>}
   {!lists.calls.length && <p>{tr('Nobody is waiting for a call.', 'لا أحد بانتظار مكالمة.')}</p>}
   {lists.calls.map((c) => <article key={c.id} className="bf-card">
    <CallHead call={c}/>
    <div className="bf-actions"><a className="bf-btn" href={'#dashboard/calls/' + c.id}>{tr('Write the request', 'اكتب الطلب')}</a>
     <button type="button" className="bf-btn quiet" disabled={busy} onClick={() => void act({action: 'missed', id: c.id}, tr('Saved. The parent was told that you called.', 'تم الحفظ وإبلاغ ولي الأمر بأنك اتصلت.'))}>{tr('No answer', 'لم يرد')}</button>
     <button type="button" className="bf-link" aria-expanded={closing === c.id} onClick={() => close(closing === c.id ? '' : c.id)}>{tr('Close without a request', 'إغلاق دون طلب')}</button></div>
    {closing === c.id && <form className="bf-form" style={{marginTop: 14}} onSubmit={(e) => { e.preventDefault(); void act({action: 'close', id: c.id, note: new FormData(e.currentTarget).get('note')}, tr('Call closed.', 'أُغلقت المكالمة.')) }}>
     <label><span>{tr('Why? (optional, team only)', 'لماذا؟ (اختياري، للفريق فقط)')}</span><input name="note" maxLength={300}/></label><div><button className="bf-btn" disabled={busy}>{tr('Close the call', 'أغلق المكالمة')}</button></div></form>}
   </article>)}
   {!!lists.past?.length && <details><summary>{tr('Finished calls', 'المكالمات المنتهية')} · {lists.past.length}</summary>
    <div className="bf-rows bf-past">{lists.past.map((c) => { const result = <><span className="bf-when">{c.ended_at && when(c.ended_at, language, 'Riyadh')}</span><span>{c.display_name || c.email}<small dir="auto">{c.team_note}</small></span><span className="bf-tag">{c.state === 'done' ? tr('Request written', 'كُتب الطلب') : c.state === 'cancelled' ? tr('Cancelled by the parent', 'ألغاها ولي الأمر') : tr('No request', 'دون طلب')}</span></>
     return c.request_id ? <a key={c.id} href={'#jobs/' + c.request_id}>{result}</a> : <div key={c.id}>{result}</div> })}</div></details>}
  </>}
 </div>
}

function CallHead({call: c}: {call: Call}) {
 const tr = useTr(), {t, language} = useApp()
 return <>
  <div className="bf-line"><div><h3>{c.display_name || c.email}</h3><p className="bf-mute">{callTime(c.best_time, tr)} · {tr('asked', 'طلبها')} {when(c.created_at, language, zoneOf(c))}</p></div>
   <div className="bf-line"><a className="bf-link" href={'tel:' + c.phone}><Phone size={17} aria-hidden="true"/><bdi dir="ltr">{c.phone}</bdi></a><a className="bf-link" href={'https://wa.me/' + c.phone.slice(1)} target="_blank" rel="noreferrer"><MessageCircle size={17} aria-hidden="true"/>WhatsApp</a></div></div>
  {c.note && <p style={{marginTop: 10}} dir="auto">{c.note}</p>}
  {!!c.learners?.length && <ul className="bf-kids">{c.learners.map((s) => <li key={s.id}><b>{s.nickname}</b> {[studentLine(s, t), s.subjects?.map((v) => subjectName(v, s, t)).join(tr(', ', '، '))].filter(Boolean).join(' · ')}</li>)}</ul>}
  {!!c.tries && c.last_try && <div className="bf-tags"><span className="bf-tag">{tr('No answer', 'لم يرد')} × {c.tries} · {when(c.last_try, language, zoneOf(c))}</span></div>}
 </>
}

function WriteRequest({call, done}: {call: Call; done: (notice: ReactNode) => void}) {
 const tr = useTr()
 const [zone, setZone] = useState(zoneOf(call)), [busy, wait] = useState(false), [error, fail] = useState('')
 async function act(body: object) {
  wait(true); fail('')
  try {
   const r = await fetch('/api/market', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({...body, call: call.id})})
   if (r.ok) {
    const other = (body as {subject?: string}).subject === 'other'
    done(<>{other ? tr('Request saved. Set its subject under Requests, then publish it.', 'حُفظ الطلب. حدد مادته ضمن الطلبات ثم انشره.') : tr('Request sent to tutors. The parent was told, and chooses the tutor.', 'أُرسل الطلب إلى المعلمين وأُبلغ ولي الأمر، وهو من يختار المعلم.')} <a className="bf-link" href="#jobs">{tr('Open requests', 'افتح الطلبات')}</a></>)
    return
   }
   fail(r.status === 409 ? tr('This call was already dealt with or cancelled.', 'تمت معالجة هذه المكالمة أو إلغاؤها.') : tr('Check the answers. The question for tutors cannot hold phone numbers, emails or links.', 'راجع الإجابات. لا تضف أرقام هواتف أو بريداً أو روابط في سؤال المعلمين.'))
  } catch { fail(tr('Could not connect. Try again.', 'تعذر الاتصال. حاول مجدداً.')) } finally { wait(false) }
  window.scrollTo(0, 0)
 }
 return <div className="marketplace job-page bf">
  <a className="bf-link" href="#dashboard/calls">{tr('←', '→')}&nbsp;{tr('All calls', 'كل المكالمات')}</a>
  <div className="bf-card" style={{marginTop: 10}}><CallHead call={call}/></div>
  {error && <p role="alert" className="bf-error" style={{marginBottom: 14}}>{error}</p>}
  <PostRequest advisor students={call.learners || []} zone={zone} setZone={setZone} busy={busy} act={(b) => void act(b)} msg={fail}/>
 </div>
}
