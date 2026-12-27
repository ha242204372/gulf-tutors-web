// Theme library. Each theme is a set of CSS variables in index.css under [data-theme="<id>"].
// Keep the ids here and in index.css in step. Swatches are only for the picker.
export type ThemeId = 'navy' | 'coral' | 'orange' | 'gold' | 'lavender' | 'rose' | 'sky' | 'royal' | 'sand' | 'emerald' | 'violet'

export type ThemeInfo = {
 id: ThemeId
 name: {en: string; ar: string}
 dark: boolean
 swatch: [string, string] // [page background, accent]
}

export const THEMES: ThemeInfo[] = [
 {id: 'navy', name: {en: 'Navy & Aqua', ar: 'كحلي وأكوا'}, dark: false, swatch: ['#ffffff', '#233d78']},
 {id: 'coral', name: {en: 'Coral - Warm & Friendly', ar: 'مرجاني - دافئ وودود'}, dark: false, swatch: ['#FFF9F7', '#B6434B']},
 {id: 'orange', name: {en: 'Orange - Energetic Learning', ar: 'برتقالي - تعلم نشيط'}, dark: false, swatch: ['#FFFBF5', '#A74F08']},
 {id: 'gold', name: {en: 'Soft Gold - Premium Education', ar: 'ذهبي ناعم - تعليم فاخر'}, dark: false, swatch: ['#FFFDF6', '#856000']},
 {id: 'lavender', name: {en: 'Lavender - Modern EdTech', ar: 'لافندر - تعليم حديث'}, dark: false, swatch: ['#FBF9FF', '#7051A5']},
 {id: 'rose', name: {en: 'Rose - Caring & Supportive', ar: 'وردي - داعم ومطمئن'}, dark: false, swatch: ['#FFF8FB', '#A53F67']},
 {id: 'sky', name: {en: 'Sky Blue - Academic Excellence', ar: 'أزرق سماوي - تفوق أكاديمي'}, dark: false, swatch: ['#F7FBFF', '#25699C']},
 {id: 'royal', name: {en: 'Royal Cambridge', ar: 'كامبردج الملكي'}, dark: false, swatch: ['#f8fafc', '#1d4ed8']},
 {id: 'sand', name: {en: 'Warm Sand', ar: 'الرمل الدافئ'}, dark: false, swatch: ['#f7f4ef', '#b45309']},
 {id: 'emerald', name: {en: 'Academic Green', ar: 'الأخضر الأكاديمي'}, dark: false, swatch: ['#f5faf7', '#0f7a5a']},
 {id: 'violet', name: {en: 'Royal Violet', ar: 'البنفسجي الملكي'}, dark: false, swatch: ['#f7f5fb', '#6d28d9']},
]

// Saved choices from before the library existed still work.
const LEGACY: Record<string, ThemeId> = {light: 'navy', dark: 'navy', midnight: 'navy', graphite: 'navy'}

export function resolveTheme(value: string | null | undefined): ThemeId {
 const id = value && (LEGACY[value] ?? value)
 return THEMES.some((t) => t.id === id) ? (id as ThemeId) : 'navy'
}
