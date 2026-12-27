// The six Navy & Aqua palettes. One source: the CSS variables for each theme are generated from these values
// in index.css. Primary navy and aqua are shared; the accent and the page tints change per palette.
export type Palette = {
 id: string
 name: {en: string; ar: string}
 primary: string
 secondary: string
 accent: string
 'page-background': string
 'surface-2': string
 'text-heading': string
 'text-body': string
 border: string
 'button-hover': string
 'text-on-primary': string
 'text-on-aqua': string
 'text-on-accent': string
 'rating-star': string
}

export const PALETTES: Palette[] = [
 {id: 'coral', name: {en: 'Coral - Warm & Friendly', ar: 'مرجاني - دافئ وودود'}, primary: '#233D78', secondary: '#00C2A8', accent: '#B6434B', 'page-background': '#FFF9F7', 'surface-2': '#FFF0ED', 'text-heading': '#172C56', 'text-body': '#455568', border: '#E9D9D6', 'button-hover': '#192F60', 'text-on-primary': '#FFFFFF', 'text-on-aqua': '#12223C', 'text-on-accent': '#FFFFFF', 'rating-star': '#B6434B'},
 {id: 'orange', name: {en: 'Orange - Energetic Learning', ar: 'برتقالي - تعلم نشيط'}, primary: '#233D78', secondary: '#00C2A8', accent: '#A74F08', 'page-background': '#FFFBF5', 'surface-2': '#FFF2E0', 'text-heading': '#172C56', 'text-body': '#455568', border: '#EADFCC', 'button-hover': '#1B3268', 'text-on-primary': '#FFFFFF', 'text-on-aqua': '#12223C', 'text-on-accent': '#FFFFFF', 'rating-star': '#A74F08'},
 {id: 'gold', name: {en: 'Soft Gold - Premium Education', ar: 'ذهبي ناعم - تعليم فاخر'}, primary: '#233D78', secondary: '#00C2A8', accent: '#856000', 'page-background': '#FFFDF6', 'surface-2': '#FBF4DD', 'text-heading': '#172C56', 'text-body': '#455568', border: '#E8E0C8', 'button-hover': '#1C3265', 'text-on-primary': '#FFFFFF', 'text-on-aqua': '#12223C', 'text-on-accent': '#FFFFFF', 'rating-star': '#856000'},
 {id: 'lavender', name: {en: 'Lavender - Modern EdTech', ar: 'لافندر - تعليم حديث'}, primary: '#233D78', secondary: '#00C2A8', accent: '#7051A5', 'page-background': '#FBF9FF', 'surface-2': '#F0EBFC', 'text-heading': '#172C56', 'text-body': '#455568', border: '#E1DBEF', 'button-hover': '#252F65', 'text-on-primary': '#FFFFFF', 'text-on-aqua': '#12223C', 'text-on-accent': '#FFFFFF', 'rating-star': '#7051A5'},
 {id: 'rose', name: {en: 'Rose - Caring & Supportive', ar: 'وردي - داعم ومطمئن'}, primary: '#233D78', secondary: '#00C2A8', accent: '#A53F67', 'page-background': '#FFF8FB', 'surface-2': '#FCECF2', 'text-heading': '#172C56', 'text-body': '#455568', border: '#EBD9E0', 'button-hover': '#263164', 'text-on-primary': '#FFFFFF', 'text-on-aqua': '#12223C', 'text-on-accent': '#FFFFFF', 'rating-star': '#A53F67'},
 {id: 'sky', name: {en: 'Sky Blue - Academic Excellence', ar: 'أزرق سماوي - تفوق أكاديمي'}, primary: '#233D78', secondary: '#00C2A8', accent: '#25699C', 'page-background': '#F7FBFF', 'surface-2': '#E8F5FC', 'text-heading': '#172C56', 'text-body': '#455568', border: '#D8E5EF', 'button-hover': '#18346A', 'text-on-primary': '#FFFFFF', 'text-on-aqua': '#12223C', 'text-on-accent': '#FFFFFF', 'rating-star': '#25699C'},
]
