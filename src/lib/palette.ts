/** The site's colour palette. An admin chooses it in Settings; the colours are in src/palettes.css. */
export const palettes = [
 {id: 'coral', en: 'Coral', ar: 'مرجاني'},
 {id: 'lime', en: 'Electric Lime', ar: 'ليموني ساطع'},
 {id: 'orange', en: 'Orange', ar: 'برتقالي'},
 {id: 'gold', en: 'Soft Gold', ar: 'ذهبي هادئ'},
 {id: 'lavender', en: 'Lavender', ar: 'خزامى'},
 {id: 'rose', en: 'Rose', ar: 'وردي'},
 {id: 'sky', en: 'Sky Blue', ar: 'أزرق سماوي'},
] as const
export type PaletteId = (typeof palettes)[number]['id']

const KEY = 'site-palette'
const known = (v: unknown): v is PaletteId => palettes.some((p) => p.id === v)

export const currentPalette = () => document.documentElement.dataset.palette as PaletteId

export function showPalette(id: PaletteId) {
 document.documentElement.dataset.palette = id
 try {
  localStorage.setItem(KEY, id)
 } catch {
  /* Private browsing: the page still shows the palette. */
 }
}

/** Shows the last known palette at once, then the one the admin has chosen now. */
export function loadPalette() {
 try {
  const saved = localStorage.getItem(KEY)
  if (known(saved)) document.documentElement.dataset.palette = saved
 } catch {
  /* Not available: keep the default from index.html. */
 }
 void fetch('/api/site')
  .then((r) => (r.ok ? r.json() : null))
  .then((v) => known(v?.palette) && showPalette(v.palette))
  .catch(() => undefined)
}
