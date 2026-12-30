import type {Tr} from './bidFlow'

/** A child on a parent account. Students added before profiles existed have only a nickname. */
export type Student = {
 id: string
 nickname: string
 curriculum?: string | null
 other_curriculum?: string | null
 grade?: string | null
 subjects?: string[]
 /** The next exam on this student's open requests. */
 exam?: {date: string; target?: string | null; subject?: string | null} | null
 other_subject?: string | null
 study_times?: string[]
}

export const studyTimes = ['morning', 'afternoon', 'evening', 'weekend']
export function timeName(id: string, tr: Tr) {
 return ({
  morning: tr('Morning', 'صباحاً'),
  afternoon: tr('After school (3 to 6 pm)', 'بعد المدرسة (٣ إلى ٦ م)'),
  evening: tr('Evening (6 to 9 pm)', 'مساءً (٦ إلى ٩ م)'),
  weekend: tr('Weekend', 'عطلة نهاية الأسبوع'),
 } as Record<string, string>)[id] || id
}

/** Enough is known to fill in a request. */
export const isComplete = (s?: Student) => !!(s?.curriculum && s.grade && s.subjects?.length)
