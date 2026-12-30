export type Home = '' | 'uae' | 'saudi' | 'pakistan' | 'other'

/** The country a tutor typed, in English or Arabic, as one of the places we have guidance for. */
export function homeOf(country: string): Home {
 if (/emirates|uae|u\.a\.e|dubai|abu dhabi|sharjah|الإمارات|الامارات|دبي/i.test(country)) return 'uae'
 if (/saudi|ksa|k\.s\.a|السعودية/i.test(country)) return 'saudi'
 if (/pakistan|باكستان/i.test(country)) return 'pakistan'
 return country.trim() ? 'other' : ''
}
