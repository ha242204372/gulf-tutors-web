import {useState} from 'react'
import {currentPalette, palettes, showPalette, type PaletteId} from '../lib/palette'

/** Admin only: the colours every visitor sees. */
export function PaletteSetting({ar}: {ar: boolean}) {
 const tr = (en: string, a: string) => (ar ? a : en)
 const [chosen, setChosen] = useState<PaletteId>(currentPalette)
 const [busy, setBusy] = useState(false)
 const [note, setNote] = useState<{ok: boolean; text: string}>()

 async function choose(id: PaletteId) {
  const before = chosen
  setChosen(id)
  showPalette(id)
  setBusy(true)
  setNote(undefined)
  try {
   const r = await fetch('/api/site', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({palette: id})})
   if (!r.ok) throw Error()
   setNote({ok: true, text: tr('Saved. Every visitor now sees these colours.', 'تم الحفظ. يرى جميع الزوار هذه الألوان الآن.')})
  } catch {
   setChosen(before)
   showPalette(before)
   setNote({ok: false, text: tr('The colours could not be saved. Try again.', 'تعذر حفظ الألوان. حاول مجدداً.')})
  } finally {
   setBusy(false)
  }
 }

 return <section>
  <h2>{tr('Site colours', 'ألوان الموقع')}</h2>
  <p>{tr('Your choice changes the whole site for everyone. Visitors cannot change it.', 'اختيارك يغيّر الموقع كله للجميع، ولا يمكن للزوار تغييره.')}</p>
  <div className="palettes" role="group" aria-label={tr('Site colours', 'ألوان الموقع')}>
   {palettes.map((p) => <button key={p.id} type="button" disabled={busy} aria-pressed={chosen === p.id} onClick={() => void choose(p.id)}>
    <span className={'swatch swatch-' + p.id} aria-hidden="true"><i /><i /><i /><i /></span>
    <span>{ar ? p.ar : p.en}{chosen === p.id && ' ✓'}</span>
   </button>)}
  </div>
  {note && <p role={note.ok ? 'status' : 'alert'}>{note.text}</p>}
 </section>
}
