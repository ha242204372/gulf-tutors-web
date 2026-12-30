import {useEffect, useState, type FormEvent} from 'react'
import {loadSite, numberNames, payNames, type SiteFacts} from '../lib/siteFacts'

/** Admin only: payment methods and licence numbers that the public pages may show. */
export function FactsSetting({ar}: {ar: boolean}) {
 const tr = (en: string, a: string) => (ar ? a : en)
 const [facts, setFacts] = useState<SiteFacts>()
 const [note, setNote] = useState<{ok: boolean; text: string}>()
 useEffect(() => { void loadSite(true).then((v) => v && setFacts({pay: v.pay, numbers: v.numbers})) }, [])

 async function save(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const form = new FormData(event.currentTarget)
  setNote(undefined)
  const body = {pay: form.getAll('pay'), numbers: Object.fromEntries(Object.keys(numberNames).map((k) => [k, String(form.get(k) || '')]))}
  const ok = await fetch('/api/site', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}).then((r) => r.ok, () => false)
  if (ok) void loadSite(true)
  setNote(ok ? {ok, text: tr('Saved. The public pages show this now.', 'تم الحفظ. تظهر هذه البيانات الآن في الصفحات العامة.')} : {ok, text: tr('Not saved. A number has 4 to 40 letters, digits, spaces or dashes.', 'لم يُحفظ. الرقم من 4 إلى 40 حرفاً أو رقماً أو شرطة.')})
 }

 return <section>
  <h2>{tr('Payment methods and licences', 'طرق الدفع والتراخيص')}</h2>
  <p>{tr('Visitors see only what you fill in here. Tick a method only when it is on in your Moyasar account, and enter a number only from the official document.', 'يرى الزوار ما تدخله هنا فقط. اختر طريقة الدفع إذا كانت مفعّلة في حساب ميسر، وأدخل الرقم من الوثيقة الرسمية فقط.')}</p>
  {facts && <form onSubmit={(e) => void save(e)} className="grid gap-4">
   <fieldset className="flex flex-wrap gap-x-5 gap-y-1 border-0 p-0"><legend className="font-semibold">{tr('Payment methods', 'طرق الدفع')}</legend>
    {Object.entries(payNames).map(([id, name]) => <label key={id} className="inline-flex min-h-11 items-center gap-2"><input type="checkbox" name="pay" value={id} defaultChecked={facts.pay.includes(id)} className="h-5 w-5" />{name[ar ? 1 : 0]}</label>)}
   </fieldset>
   {(Object.keys(numberNames) as (keyof typeof numberNames)[]).map((k) => <label key={k} className="grid max-w-md gap-1">{numberNames[k][ar ? 1 : 0]}<input name={k} dir="ltr" className="min-h-11 rounded-xl border border-[var(--vz-border-strong)] bg-[var(--vz-surface)] px-3" maxLength={40} defaultValue={facts.numbers[k]} /></label>)}
   <button className="min-h-11 w-fit rounded-xl bg-[var(--vz-accent)] px-5 font-semibold text-[var(--vz-accent-text)] hover:bg-[var(--vz-accent-hover)]">{tr('Save', 'حفظ')}</button>
  </form>}
  {note && <p role={note.ok ? 'status' : 'alert'}>{note.text}</p>}
 </section>
}
