import places from '../config/homes.json'

export type Home = '' | 'uae' | 'saudi' | 'pakistan' | 'other'

/** The country a tutor typed, in English or Arabic, as one of the places we have guidance for. The server reads the same list. */
export function homeOf(country: string): Home {
 for (const place of ['uae', 'saudi', 'pakistan'] as const) if (new RegExp(places[place], 'i').test(country)) return place
 return country.trim() ? 'other' : ''
}
