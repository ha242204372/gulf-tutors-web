// Search engine for the site: an index built once, word-prefix matching, ranked results.
// Text is normalised once when the index is built, so each keystroke only looks up small token lists.
export type Entry = {id: string; group: string; title: string; subtitle?: string; /** More words to match, such as the names in the other language. Not shown. */ also?: string; /** Words that count more than the rest, such as the subjects a tutor teaches. Not shown. */ main?: string; href: string; target?: string; keys: string[]; rank: number}
export type Hit = Entry & {score: number}

export function normalise(value: string): string {
 return value
  .toLowerCase()
  .normalize('NFKD')
  .replace(/[\u064B-\u065F]/g, '') // Arabic diacritics
  .replace(/[أإآ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/[^\p{L}\p{N}\s]/gu, ' ')
  .trim()
}

export function tokens(value: string): string[] {
 return normalise(value).split(/\s+/).filter(Boolean)
}

/** The word without the Arabic article, so "الرياضيات" and "رياضيات" find each other. */
const bare = (word: string) => (word.length > 4 && word.startsWith('ال') ? word.slice(2) : word)

export function buildIndex(entries: Omit<Entry, 'keys'>[]): Entry[] {
 return entries.map((e) => ({...e, keys: [...new Set(tokens(`${e.title} ${e.subtitle ?? ''} ${e.group} ${e.also ?? ''} ${e.main ?? ''}`).map(bare))]}))
}

// Prefix match on any token. Every query word must match somewhere; title matches rank first, then main words.
export function search(index: Entry[], query: string, limit = 30): Hit[] {
 const words = tokens(query).map(bare)
 if (!words.length) return []
 const hits: Hit[] = []
 for (const e of index) {
  let score = e.rank
  const main = tokens(e.main ?? '').map(bare)
  let ok = true
  for (const w of words) {
   const inTitle = tokens(e.title).some((k) => bare(k).startsWith(w))
   const inKeys = inTitle || e.keys.some((k) => k.startsWith(w))
   if (!inKeys) { ok = false; break }
   score += inTitle ? 10 : main.some((k) => k.startsWith(w)) ? 6 : 3
  }
  if (ok) hits.push({...e, score})
 }
 return hits.sort((a, b) => b.score - a.score).slice(0, limit)
}

// Highlights the matched words in a title (returns plain segments, no HTML).
export function highlight(title: string, query: string): {text: string; hit: boolean}[] {
 const words = tokens(query)
 if (!words.length) return [{text: title, hit: false}]
 const pattern = new RegExp('(' + words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi')
 return title.split(pattern).filter(Boolean).map((text) => ({text, hit: words.includes(normalise(text))}))
}
