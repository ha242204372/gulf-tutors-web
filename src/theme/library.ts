// Theme library. Each theme is a set of CSS variables in index.css under [data-theme="<id>"].
// Keep the ids here and in index.css in step. Swatches are only for the picker.
export type ThemeId = 'royal' | 'midnight' | 'sand' | 'emerald' | 'violet' | 'graphite'

export type ThemeInfo = {
 id: ThemeId
 name: {en: string; ar: string}
 dark: boolean
 swatch: [string, string] // [page background, accent]
}

export const THEMES: ThemeInfo[] = [
 {id: 'royal', name: {en: 'Royal Cambridge', ar: 'كامبردج الملكي'}, dark: false, swatch: ['#f8fafc', '#1d4ed8']},
 {id: 'sand', name: {en: 'Warm Sand', ar: 'الرمل الدافئ'}, dark: false, swatch: ['#f7f4ef', '#b45309']},
 {id: 'emerald', name: {en: 'Academic Green', ar: 'الأخضر الأكاديمي'}, dark: false, swatch: ['#f5faf7', '#0f7a5a']},
 {id: 'violet', name: {en: 'Royal Violet', ar: 'البنفسجي الملكي'}, dark: false, swatch: ['#f7f5fb', '#6d28d9']},
 {id: 'midnight', name: {en: 'Midnight Teal', ar: 'الفيروزي الليلي'}, dark: true, swatch: ['#0b1a24', '#2caa95']},
 {id: 'graphite', name: {en: 'Graphite', ar: 'الجرافيت'}, dark: true, swatch: ['#0f1115', '#60a5fa']},
]

// Saved choices from before the library existed still work.
const LEGACY: Record<string, ThemeId> = {light: 'royal', dark: 'midnight'}

export function resolveTheme(value: string | null | undefined): ThemeId {
 const id = value && (LEGACY[value] ?? value)
 return THEMES.some((t) => t.id === id) ? (id as ThemeId) : 'royal'
}
