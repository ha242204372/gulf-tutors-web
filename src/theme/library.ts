// Theme library. Each theme is a set of CSS variables in index.css under [data-theme="<id>"].
// Keep the ids here and in index.css in step. Swatches are only for the picker.
export type ThemeId = 'navy' | 'royal' | 'sand' | 'emerald' | 'violet'

export type ThemeInfo = {
 id: ThemeId
 name: {en: string; ar: string}
 dark: boolean
 swatch: [string, string] // [page background, accent]
}

export const THEMES: ThemeInfo[] = [
 {id: 'navy', name: {en: 'Navy & Aqua', ar: 'كحلي وأكوا'}, dark: false, swatch: ['#ffffff', '#233d78']},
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
