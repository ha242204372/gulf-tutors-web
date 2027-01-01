import {useCallback, useEffect, useState} from 'react'
import type {Tr} from './bidFlow'
import {homeOf} from './country'

export type Kind = 'identity' | 'degree' | 'teaching' | 'iban' | 'video'
export type TutorDocument = {id: string; kind: Kind; mime: string; label: string; size: number; state: 'submitted' | 'verified' | 'returned'; reason: string | null; note: string | null; created_at: string; reviewed_at: string | null}
export type Stage = 'documents' | 'review' | 'demo' | 'approve' | 'publish' | 'published'
export type Onboarding = {id: string; status: string; linked: boolean; published: boolean; demo: string | null; stage: Stage; documents: TutorDocument[]}

export const required: Kind[] = ['identity', 'degree', 'teaching', 'iban']
export const kinds: Kind[] = [...required, 'video']
// The same limits as server/onboarding.mjs, so a file that is too big is refused before it is sent.
const MB = 1048576
export const maxBytes = (kind: Kind) => (kind === 'video' ? 40 : 8) * MB
export const accepts = (kind: Kind) => (kind === 'video' ? 'video/mp4,video/webm' : 'image/jpeg,image/png,application/pdf')
const VIDEO_SECONDS = 120

export const documentName = (kind: Kind, tr: Tr) => ({
 identity: tr('ID or passport', 'الهوية أو جواز السفر'),
 degree: tr('Degree', 'الشهادة الجامعية'),
 teaching: tr('Proof of teaching', 'إثبات الخبرة التدريسية'),
 iban: tr('Bank letter with IBAN', 'خطاب بنكي يحمل الآيبان'),
 video: tr('Intro video', 'فيديو تعريفي'),
})[kind]

export function documentHint(kind: Kind, country: string, tr: Tr) {
 const home = homeOf(country)
 return {
  identity: home === 'uae' ? tr('Emirates ID or passport. All corners visible, no glare.', 'الهوية الإماراتية أو جواز السفر. كل الزوايا ظاهرة ودون انعكاس.')
   : home === 'saudi' ? tr('National ID, Iqama or passport. All corners visible, no glare.', 'الهوية الوطنية أو الإقامة أو جواز السفر. كل الزوايا ظاهرة ودون انعكاس.')
   : home === 'pakistan' ? tr('CNIC or passport. All corners visible, no glare.', 'بطاقة CNIC أو جواز السفر. كل الزوايا ظاهرة ودون انعكاس.')
   : tr('National ID or passport. All corners visible, no glare.', 'الهوية الوطنية أو جواز السفر. كل الزوايا ظاهرة ودون انعكاس.'),
  degree: tr('Your latest degree. The name must match your ID.', 'أحدث شهادة لديك. يجب أن يطابق الاسم هويتك.'),
  teaching: tr('An experience letter, contract or teaching certificate.', 'خطاب خبرة أو عقد أو شهادة تدريس.'),
  iban: tr('Used only for this check. To be paid, add your bank details under Earnings later.', 'يُستخدم لهذا الفحص فقط. لاستلام أرباحك أضف بياناتك البنكية لاحقاً في صفحة الأرباح.'),
  video: tr('Introduce yourself in up to 2 minutes. Speak clearly, in good light.', 'عرّف بنفسك في دقيقتين كحد أقصى، بصوت واضح وإضاءة جيدة.'),
 }[kind]
}

export const reasons = (tr: Tr): Record<string, string> => ({
 blurry: tr('The picture is not clear', 'الصورة غير واضحة'),
 expired: tr('The document has expired', 'انتهت صلاحية الوثيقة'),
 name: tr('The name does not match the ID', 'الاسم لا يطابق الهوية'),
 subject: tr('It does not support the subjects you chose', 'لا يدعم المواد المختارة'),
 audio: tr('The sound is not clear', 'الصوت غير واضح'),
 short: tr('The video is too short', 'الفيديو قصير جداً'),
 other: tr('Other', 'سبب آخر'),
})

export const timeline = (tr: Tr) => [tr('Applied', 'تم التقديم'), tr('Documents submitted', 'إرسال المستندات'), tr('Under review', 'قيد المراجعة'), tr('Demo lesson', 'الحصة التجريبية'), tr('Approved', 'مقبول'), tr('Published', 'منشور')]
/** The step that is happening now. Six means all are done. */
export const position = (stage: Stage) => ({documents: 1, review: 2, demo: 3, approve: 4, publish: 5, published: 6})[stage]
/** One short label for the admin's list of users. */
export const adminStep = (step: Stage | 'rejected', tr: Tr) => ({
 documents: tr('Waiting for documents', 'بانتظار المستندات'), review: tr('Documents to review', 'مستندات للمراجعة'), demo: tr('Demo lesson next', 'التالي: الحصة التجريبية'),
 approve: tr('Set the status to Accepted', 'غيّر الحالة إلى مقبول'), publish: tr('Ready to publish', 'جاهز للنشر'), published: tr('Published', 'منشور'), rejected: tr('Application rejected', 'الطلب مرفوض'),
})[step]
/** What the tutor reads. It starts with the account and leaves out the steps that only our team works with. */
export const tutorSteps = (tr: Tr) => [tr('Account created', 'تم إنشاء الحساب'), tr('Documents', 'المستندات'), tr('Admin review', 'مراجعة الإدارة'), tr('Demo lesson', 'الحصة التجريبية'), tr('Published', 'منشور')]
export const tutorPosition = (stage?: Stage) => ({documents: 1, review: 2, demo: 3, approve: 4, publish: 4, published: 5})[stage || 'documents']
/** The application a tutor's pages are about. */
export const ownRow = (rows?: Onboarding[]) => rows?.find((r) => r.published) || rows?.find((r) => r.status !== 'rejected') || rows?.[0]
export const openApplication = () => window.dispatchEvent(new Event('apply-open'))

/** Hours since the last required document arrived. */
export const waitingHours = (row: Onboarding) => Math.floor((Date.now() - Math.max(...row.documents.filter((d) => d.kind !== 'video').map((d) => Date.parse(d.created_at)))) / 3600000)

/** `version` is anything that changes when the answer may have changed. */
export function useOnboarding(active: boolean, version?: unknown) {
 const [rows, set] = useState<Onboarding[]>(), [failed, fail] = useState(false)
 const reload = useCallback(async () => {
  try {
   const r = await fetch('/api/tutor-onboarding')
   if (!r.ok) throw Error()
   set((await r.json()).rows); fail(false)
  } catch { fail(true) }
 }, [])
 useEffect(() => { if (active) void reload() }, [active, version, reload])
 return {rows, failed, reload}
}

async function post(body: object) {
 const r = await fetch('/api/tutor-documents', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}).catch(() => null)
 if (!r?.ok) throw Error(r ? String(r.status) : 'offline')
 return r.json()
}

function seconds(file: File) {
 return new Promise<number>((ok, no) => {
  const video = document.createElement('video'), url = URL.createObjectURL(file)
  const end = (finish: () => void) => { clearTimeout(timer); URL.revokeObjectURL(url); finish() }
  const timer = setTimeout(() => end(() => no(Error('unreadable'))), 15000)
  video.preload = 'metadata'
  video.onloadedmetadata = () => end(() => (Number.isFinite(video.duration) ? ok(video.duration) : no(Error('unreadable'))))
  video.onerror = () => end(() => no(Error('unreadable')))
  video.src = url
 })
}

const base64 = (part: Blob) => new Promise<string>((ok, no) => {
 const reader = new FileReader()
 reader.onload = () => ok(String(reader.result).split(',')[1])
 reader.onerror = () => no(Error('unreadable'))
 reader.readAsDataURL(part)
})

/** Sends one document in parts. Throws an Error whose message is a word or a status for uploadProblem(). */
export async function sendDocument(application: string, kind: Kind, file: File, progress: (share: number) => void) {
 if (!accepts(kind).split(',').includes(file.type)) throw Error('415')
 if (!file.size) throw Error('unreadable')
 if (file.size > maxBytes(kind)) throw Error('413')
 // The server checks type and size. Only the browser can tell how long a video is.
 if (kind === 'video' && await seconds(file) > VIDEO_SECONDS + 1) throw Error('long')
 const {id} = await post({action: 'start', application, kind, mime: file.type, size: file.size, label: file.name, consent: true})
 for (let at = 0, index = 0; at < file.size; at += MB, index++) {
  await post({action: 'chunk', id, index, data: await base64(file.slice(at, at + MB))})
  progress(Math.min(1, (at + MB) / file.size))
 }
}

export function uploadProblem(error: unknown, kind: Kind, tr: Tr) {
 const code = error instanceof Error ? error.message : ''
 const video = kind === 'video'
 if (code === '415') return video ? tr('Choose an MP4 or WebM video.', 'اختر فيديو بصيغة MP4 أو WebM.') : tr('Choose a PDF, JPEG or PNG file.', 'اختر ملف PDF أو JPEG أو PNG.')
 if (code === '413') return video ? tr('This video is larger than 40 MB. Record it in 720p or make it shorter.', 'حجم الفيديو أكبر من ٤٠ ميغابايت. سجّله بدقة 720p أو اجعله أقصر.') : tr('This file is larger than 8 MB. Choose a smaller one.', 'حجم الملف أكبر من ٨ ميغابايت. اختر ملفاً أصغر.')
 if (code === 'long') return tr('This video is longer than 2 minutes. Cut it and try again.', 'مدة الفيديو أكثر من دقيقتين. اختصره وحاول مجدداً.')
 if (code === 'unreadable') return tr('This file could not be read. Save it again as MP4, PDF or JPEG.', 'تعذرت قراءة الملف. احفظه مجدداً بصيغة MP4 أو PDF أو JPEG.')
 if (code === '409') return tr('This document changed in the meantime. Refresh the page.', 'تغيّر هذا المستند. حدّث الصفحة.')
 if (code === '429') return tr('Too many uploads now. Wait a few minutes and try again.', 'عمليات رفع كثيرة الآن. انتظر بضع دقائق وحاول مجدداً.')
 if (code === '401' || code === '403') return tr('Sign in as the tutor who applied, then try again.', 'سجل الدخول بحساب المعلم صاحب الطلب ثم حاول مجدداً.')
 return tr('The upload stopped. Check your connection and try again.', 'توقف الرفع. تحقق من الاتصال وحاول مجدداً.')
}
