export type CurriculumId = 'igcse' | 'cbse' | 'american' | 'ib' | 'qudurat' | 'quran'
export type SubjectId =
  | 'maths'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'english'
  | 'arabic'
  | 'quran'
  | 'qudurat-quant'
  | 'qudurat-verbal'
  | 'tahsili'

export type GradeId =
  | 'g6-8'
  | 'g9-10'
  | 'g11-12'
  | 'university'
  | 'adult'

/** The four checks our team makes on a tutor, in the order families see them. */
export const vettingSteps = ['identity', 'degree', 'audit', 'demo'] as const
export type VettingStep = (typeof vettingSteps)[number]
/** Trust badges. The server decides who has which (server/trust.mjs). */
export type Badge = 'verified' | 'top' | 'permit' | 'freelance' | 'background' | 'female'
/** When a tutor has open times in the next 30 days, in Riyadh time. */
export const openTimes = ['week', 'daytime', 'evening', 'weekend'] as const
export type OpenTime = (typeof openTimes)[number]

export type Tutor = {
  checks?: VettingStep[]
  badges?: Badge[]
  open?: OpenTime[]
  comments?:string[]
  video_id?:string
  intro_file?:string
  rating?:{average:number|null,count:number}
  bio?:string
  bioAr?:string
  /** A demo profile. Never shown with a verified badge. */
  sample?:boolean
  /** Shown only while no tutor is published. It is not on the server, so it has no page, calendar or booking. */
  preview?:boolean
  /** The time a visitor picked on a sample calendar. It goes into the assessment request. */
  wanted?:string
  experience?:number
  id: string
  name: { en: string; ar: string }
  initials: string
  origin: { en: string; ar: string }
  languages: { en: string; ar: string }
  gender: 'female' | 'male'
  curricula: CurriculumId[]
  subjects: SubjectId[]
  grades: GradeId[]
  result: { en: string; ar: string }
  monthlyFromAed: number
  monthlyFromSar: number
  accent: string
}

export const curricula: CurriculumId[] = ['igcse', 'cbse', 'american', 'ib', 'qudurat', 'quran']

export const subjectsByCurriculum: Record<CurriculumId, SubjectId[]> = {
  igcse: ['maths', 'physics', 'chemistry', 'biology', 'english', 'arabic'],
  cbse: ['maths', 'physics', 'chemistry', 'biology', 'english'],
  american: ['maths', 'physics', 'chemistry', 'biology', 'english'],
  ib: ['maths', 'physics', 'chemistry', 'biology', 'english'],
  qudurat: ['qudurat-quant', 'qudurat-verbal', 'tahsili', 'maths', 'physics', 'chemistry', 'biology'],
  quran: ['quran', 'arabic'],
}

export const gradesByCurriculum: Record<CurriculumId, GradeId[]> = {
  igcse: ['g6-8', 'g9-10', 'g11-12'],
  cbse: ['g6-8', 'g9-10', 'g11-12'],
  american: ['g6-8', 'g9-10', 'g11-12'],
  ib: ['g9-10', 'g11-12'],
  qudurat: ['g11-12', 'university'],
  quran: ['g6-8', 'g9-10', 'g11-12', 'adult'],
}

/** Countries offered in the tutor search, as saved on a profile, with the Arabic name. */
export const tutorCountries = [['Pakistan', 'باكستان'], ['Egypt', 'مصر'], ['Jordan', 'الأردن'], ['Saudi Arabia', 'السعودية'], ['United Kingdom', 'المملكة المتحدة']] as const
