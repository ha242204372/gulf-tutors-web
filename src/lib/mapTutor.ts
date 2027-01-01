import type { CurriculumId, GradeId, SubjectId, Tutor } from '../data/tutors'
import type { ApiTutorRow } from './api'

const curriculumIds: CurriculumId[] = ['igcse', 'cbse', 'american', 'ib', 'qudurat', 'quran']
const subjectIds: SubjectId[] = [
  'maths',
  'physics',
  'chemistry',
  'biology',
  'english',
  'arabic',
  'quran',
  'qudurat-quant',
  'qudurat-verbal',
  'tahsili',
]
const gradeIds: GradeId[] = ['g6-8', 'g9-10', 'g11-12', 'university', 'adult']

function isCurriculum(value: string): value is CurriculumId {
  return curriculumIds.includes(value as CurriculumId)
}

function isSubject(value: string): value is SubjectId {
  return subjectIds.includes(value as SubjectId)
}

function isGrade(value: string): value is GradeId {
  return gradeIds.includes(value as GradeId)
}

export function mapApiTutor(row: ApiTutorRow): Tutor {
  const curricula = row.curricula.map((item) => item.curriculum).filter(isCurriculum)
  const subjects = [...new Set(row.curricula.flatMap((item) => item.subjects))].filter(isSubject)
  const languages = row.languages.join(', ')

  return {
    id: row.slug,
    comments:row.comments,video_id:row.video_id,intro_file:row.intro_file,rating:row.rating,bio:row.bio_en,bioAr:row.bio_ar,sample:row.is_demo, experience:row.years_experience,
    name: { en: row.full_name, ar: row.full_name_ar || row.full_name },
    initials: row.initials || row.full_name.slice(0, 2).toUpperCase(),
    origin: { en: row.origin_country, ar: row.origin_country_ar || row.origin_country },
    languages: { en: languages, ar: languages },
    gender: row.gender,
    curricula,
    subjects,
    grades: row.grades.filter(isGrade),
    checks: row.checks,
    badges: row.badges,
    open: row.open_times,
    result: {
      en: row.exam_highlight_en || '',
      ar: row.exam_highlight_ar || row.exam_highlight_en || '',
    },
    monthlyFromAed: Number(row.monthly_price_aed),
    monthlyFromSar: Number(row.monthly_price_sar),
    accent: 'var(--vz-accent)',
  }
}
