import type { Badge, OpenTime, VettingStep } from '../data/tutors'

export type ApiTutorRow = {
  id: string
  slug: string
  is_demo?: boolean
  full_name: string
  full_name_ar: string | null
  comments?:string[]
  video_id?:string
  intro_file?:string
  rating?:{average:number|null,count:number}
  bio_en?:string
  bio_ar?:string
  years_experience?:number
  origin_country: string
  origin_country_ar: string | null
  gender: 'female' | 'male'
  languages: string[]
  exam_highlight_en: string | null
  exam_highlight_ar: string | null
  monthly_price_aed: string | number
  monthly_price_sar: string | number
  grades: string[]
  initials: string | null
  accent: string | null
  curricula: { curriculum: string; subjects: string[] }[]
  checks?: VettingStep[]
  badges?: Badge[]
  open_times?: OpenTime[]
}

// 'unlinked': a tutor application was saved, but the person has no tutor account yet.
export type SubmitResult = 'saved' | 'unlinked' | 'unavailable' | 'error'

async function request<T>(path: string, init?: RequestInit): Promise<T | null> {
  try {
    const response = await fetch(path, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    })
    if (!response.ok) return null
    return (await response.json()) as T
  } catch {
    return null
  }
}

async function submit(path: string, payload: Record<string, unknown>): Promise<SubmitResult> {
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
    if (response.status === 404 || response.status === 405 || response.status === 501) {
      return 'unavailable'
    }
    if (!response.ok) return 'error'
    if(response.status!==201 || !response.headers.get('content-type')?.includes('application/json'))return 'unavailable'
    const saved = (await response.json()) as { application?: { linked?: boolean } }
    return saved.application?.linked === false ? 'unlinked' : 'saved'
  } catch {
    return 'unavailable'
  }
}

export async function fetchApiTutors(): Promise<ApiTutorRow[] | null> {
  const data = await request<{ tutors: ApiTutorRow[] }>('/api/tutors')
  return data?.tutors ?? null
}

export async function postBooking(payload: Record<string, unknown>): Promise<SubmitResult> {
  return submit('/api/bookings', payload)
}

export async function postTutorApplication(payload: Record<string, unknown>): Promise<SubmitResult> {
  return submit('/api/tutor-applications', payload)
}
