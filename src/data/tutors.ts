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
/** When a tutor has open times in the next 30 days, in Riyadh time. */
export const openTimes = ['week', 'daytime', 'evening', 'weekend'] as const
export type OpenTime = (typeof openTimes)[number]

export type Tutor = {
  checks?: VettingStep[]
  open?: OpenTime[]
  comments?:string[]
  video_id?:string
  intro_file?:string
  rating?:{average:number|null,count:number}
  bio?:string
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

export const tutors: Tutor[] = [
  {
    id: 'ayesha-rahman',
    name: { en: 'Ayesha Rahman', ar: 'عائشة رحمن' },
    initials: 'AR',
    origin: { en: 'Pakistan', ar: 'باكستان' },
    languages: { en: 'English, Urdu', ar: 'الإنجليزية، الأردية' },
    gender: 'female',
    curricula: ['igcse', 'ib'],
    subjects: ['maths', 'physics'],
    grades: ['g9-10', 'g11-12'],
    result: { en: '96% A/A* IGCSE Maths pass rate', ar: 'نسبة نجاح 96٪ بدرجة A/A* في رياضيات IGCSE' },
    monthlyFromAed: 799,
    monthlyFromSar: 819,
    accent: 'var(--vz-accent)',
  },
  {
    id: 'omar-elsayed',
    name: { en: 'Omar El-Sayed', ar: 'عمر السيد' },
    initials: 'OE',
    origin: { en: 'Egypt', ar: 'مصر' },
    languages: { en: 'Arabic, English', ar: 'العربية، الإنجليزية' },
    gender: 'male',
    curricula: ['qudurat'],
    subjects: ['qudurat-quant', 'tahsili', 'maths'],
    grades: ['g11-12', 'university'],
    result: { en: 'Avg. +14 Qudurat points after 8 weeks', ar: 'متوسط ارتفاع 14 درجة في القدرات بعد 8 أسابيع' },
    monthlyFromAed: 749,
    monthlyFromSar: 769,
    accent: 'var(--vz-accent)',
  },
  {
    id: 'fatima-hassan',
    name: { en: 'Fatima Al-Hassan', ar: 'فاطمة الحسن' },
    initials: 'FH',
    origin: { en: 'Jordan', ar: 'الأردن' },
    languages: { en: 'Arabic, English', ar: 'العربية، الإنجليزية' },
    gender: 'female',
    curricula: ['quran'],
    subjects: ['quran', 'arabic'],
    grades: ['g6-8', 'g9-10', 'g11-12', 'adult'],
    result: { en: 'Ijazah-track Tajweed; 120+ GCC students', ar: 'تجويد على مسار الإجازة؛ أكثر من 120 طالباً في الخليج' },
    monthlyFromAed: 699,
    monthlyFromSar: 719,
    accent: 'var(--vz-accent)',
  },
  {
    id: 'james-whitaker',
    name: { en: 'James Whitaker', ar: 'جيمس ويتاكر' },
    initials: 'JW',
    origin: { en: 'United Kingdom', ar: 'المملكة المتحدة' },
    languages: { en: 'English', ar: 'الإنجليزية' },
    gender: 'male',
    curricula: ['ib', 'igcse'],
    subjects: ['maths', 'physics', 'chemistry'],
    grades: ['g9-10', 'g11-12'],
    result: { en: 'IB HL Maths: 86% scored 6 or 7', ar: 'رياضيات IB المستوى العالي: 86٪ حصلوا على 6 أو 7' },
    monthlyFromAed: 899,
    monthlyFromSar: 919,
    accent: 'var(--vz-accent)',
  },
  {
    id: 'mariam-nasser',
    name: { en: 'Mariam Nasser', ar: 'مريم ناصر' },
    initials: 'MN',
    origin: { en: 'Egypt', ar: 'مصر' },
    languages: { en: 'Arabic, English, French', ar: 'العربية، الإنجليزية، الفرنسية' },
    gender: 'female',
    curricula: ['igcse'],
    subjects: ['english', 'arabic'],
    grades: ['g6-8', 'g9-10', 'g11-12'],
    result: { en: 'IGCSE English: 91% A*–B in last cohort', ar: 'لغة إنجليزية IGCSE: 91٪ بين A* و B في آخر دفعة' },
    monthlyFromAed: 779,
    monthlyFromSar: 799,
    accent: 'var(--vz-accent)',
  },
  {
    id: 'hassan-raza',
    name: { en: 'Hassan Raza', ar: 'حسن رضا' },
    initials: 'HR',
    origin: { en: 'Pakistan', ar: 'باكستان' },
    languages: { en: 'English, Urdu', ar: 'الإنجليزية، الأردية' },
    gender: 'male',
    curricula: ['igcse', 'ib'],
    subjects: ['chemistry', 'biology'],
    grades: ['g9-10', 'g11-12'],
    result: { en: '94% A/A* IGCSE Chemistry pass rate', ar: 'نسبة نجاح 94٪ بدرجة A/A* في كيمياء IGCSE' },
    monthlyFromAed: 819,
    monthlyFromSar: 839,
    accent: 'var(--vz-accent)',
  },
  {
    id: 'layla-haddad',
    name: { en: 'Layla Haddad', ar: 'ليلى حداد' },
    initials: 'LH',
    origin: { en: 'Jordan', ar: 'الأردن' },
    languages: { en: 'Arabic, English', ar: 'العربية، الإنجليزية' },
    gender: 'female',
    curricula: ['ib', 'igcse'],
    subjects: ['english', 'biology'],
    grades: ['g9-10', 'g11-12'],
    result: { en: 'IB English A: median grade 6', ar: 'اللغة الإنجليزية IB: الدرجة الوسيطة 6' },
    monthlyFromAed: 849,
    monthlyFromSar: 869,
    accent: 'var(--vz-accent)',
  },
  {
    id: 'yusuf-karim',
    name: { en: 'Yusuf Karim', ar: 'يوسف كريم' },
    initials: 'YK',
    origin: { en: 'Pakistan', ar: 'باكستان' },
    languages: { en: 'English, Arabic, Urdu', ar: 'الإنجليزية، العربية، الأردية' },
    gender: 'male',
    curricula: ['qudurat', 'igcse'],
    subjects: ['qudurat-quant', 'maths', 'physics'],
    grades: ['g11-12', 'university'],
    result: { en: 'Tahsili science drills with weekly parent reports', ar: 'تدريبات علوم التحصيلي مع تقارير أسبوعية لولي الأمر' },
    monthlyFromAed: 759,
    monthlyFromSar: 779,
    accent: 'var(--vz-accent)',
  },
  {
    id: 'sarah-mitchell',
    name: { en: 'Sarah Mitchell', ar: 'سارة ميتشل' },
    initials: 'SM',
    origin: { en: 'United Kingdom', ar: 'المملكة المتحدة' },
    languages: { en: 'English', ar: 'الإنجليزية' },
    gender: 'female',
    curricula: ['igcse', 'ib'],
    subjects: ['maths'],
    grades: ['g6-8', 'g9-10', 'g11-12'],
    result: { en: 'A Level Maths: 89% A*–A over 3 exam seasons', ar: 'رياضيات A Level: 89٪ بين A* و A خلال 3 مواسم امتحانات' },
    monthlyFromAed: 929,
    monthlyFromSar: 949,
    accent: 'var(--vz-accent)',
  },
  {
    id: 'noura-farouk',
    name: { en: 'Noura Farouk', ar: 'نورة فاروق' },
    initials: 'NF',
    origin: { en: 'Egypt', ar: 'مصر' },
    languages: { en: 'Arabic, English', ar: 'العربية، الإنجليزية' },
    gender: 'female',
    curricula: ['qudurat', 'quran'],
    subjects: ['qudurat-verbal', 'arabic', 'quran'],
    grades: ['g9-10', 'g11-12', 'adult'],
    result: { en: 'Qudurat verbal: structured weekly mock reviews', ar: 'القدرات اللفظي: مراجعة أسبوعية منظمة للنماذج' },
    monthlyFromAed: 729,
    monthlyFromSar: 749,
    accent: 'var(--vz-accent)',
  },
]
