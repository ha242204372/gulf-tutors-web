export type CurriculumId = 'igcse' | 'ib' | 'qudurat' | 'quran'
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

export type Tutor = {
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

export const curricula: CurriculumId[] = ['igcse', 'ib', 'qudurat', 'quran']

export const subjectsByCurriculum: Record<CurriculumId, SubjectId[]> = {
  igcse: ['maths', 'physics', 'chemistry', 'biology', 'english', 'arabic'],
  ib: ['maths', 'physics', 'chemistry', 'biology', 'english'],
  qudurat: ['qudurat-quant', 'qudurat-verbal', 'tahsili', 'maths', 'physics', 'chemistry', 'biology'],
  quran: ['quran', 'arabic'],
}

export const gradesByCurriculum: Record<CurriculumId, GradeId[]> = {
  igcse: ['g6-8', 'g9-10', 'g11-12'],
  ib: ['g9-10', 'g11-12'],
  qudurat: ['g11-12', 'university'],
  quran: ['g6-8', 'g9-10', 'g11-12', 'adult'],
}
