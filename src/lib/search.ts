// Matching for the global search: case-insensitive, Arabic and English text, every word must match.
export type Hit = {group: string; title: string; subtitle?: string; href: string; text: string}

export function normalise(value: string): string {
 return value
  .toLowerCase()
  .normalize('NFKD')
  .replace(/[\u064B-\u065F]/g, '') // Arabic diacritics
  .replace(/[أإآ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .trim()
}

export function search(hits: Hit[], query: string, limit = 24): Hit[] {
 const words = normalise(query).split(/\s+/).filter(Boolean)
 if (!words.length) return []
 return hits.filter((h) => words.every((w) => h.text.includes(w))).slice(0, limit)
}
