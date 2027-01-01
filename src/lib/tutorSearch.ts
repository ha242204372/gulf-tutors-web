import type {Language} from '../config/brand'
import {sampleTutors} from '../data/sampleTutors'
import type {Tutor} from '../data/tutors'
import {messages} from '../i18n/messages'
import type {Entry} from './search'

/** The tutors the site shows: the published ones, or the sample cards while the server lists none. */
export const visibleTutors = (published: Tutor[]): Tutor[] => (published.length ? published : sampleTutors)

/** The element id of a tutor's card on the home page, and its address without the "#". */
export const tutorCardId = (id: string) => `tutor-${id}`

/** What the site search knows about each tutor. Choosing a result opens that tutor's card. */
export function tutorEntries(tutors: Tutor[], language: Language): Omit<Entry, 'keys'>[] {
 const t = messages[language]
 return tutors.map((tu) => ({
  id: tutorCardId(tu.id),
  group: language === 'ar' ? 'المعلمون' : 'Tutors',
  title: tu.name[language],
  subtitle: [tu.subjects.map((s) => t.subjects[s]).join(' · '), tu.curricula.map((c) => t.curricula[c]).join(' · '), tu.origin[language]].filter(Boolean).join(' · '),
  // Words in the other language find the tutor too: "رياضيات" on the English page, "math" on the Arabic one.
  also: (['en', 'ar'] as const).map((l) => [tu.name[l], tu.origin[l], ...tu.curricula.map((c) => messages[l].curricula[c])].join(' ')).join(' '),
  // "IB Maths & Sciences" is also the curriculum of a chemistry tutor, so the tutors who teach the subject come first.
  main: tu.subjects.flatMap((s) => [s, messages.en.subjects[s], messages.ar.subjects[s]]).join(' '),
  href: '#' + tutorCardId(tu.id),
  target: tutorCardId(tu.id),
  rank: 2,
 }))
}
