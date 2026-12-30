import type {Tr} from './bidFlow'

// One place that decides who has to do what in a class, and when.
// Private lessons and group courses follow the same rules: the tutor starts the class, then the student joins.
export type ClassRow = {
 id: string; kind: 'one' | 'group'; starts_at: string; ends_at: string; started_at: string | null
 teacher: boolean; tutor: string | null; student: string | null
 // Private lessons only
 student_joined_at?: string | null; paid?: boolean; family?: string | null; student_grade?: string; curriculum_slug?: string
 // Group courses only
 batch_id?: string; learner_id?: string | null; title?: string; title_ar?: string | null; ended?: boolean
}
export type ClassList = {now: string; early: number; wait: number; video: boolean; classes: ClassRow[]}
export type Role = 'parent' | 'tutor' | 'admin'
// soon: the room is still closed. open: the tutor can start. live: the tutor is in. over: the hour has passed.
export type Phase = 'soon' | 'open' | 'live' | 'over'

const MINUTE = 60000
export function phase(c: ClassRow, now: number, early: number): Phase {
 const start = Date.parse(c.starts_at)
 if (now >= Date.parse(c.ends_at)) return 'over'
 if (c.started_at) return 'live'
 return now < start - early * MINUTE ? 'soon' : 'open'
}

export type ClassStep = {text: string; tone: 'act' | 'wait' | 'late'; enter?: 'start' | 'join'; absent?: 'tutorAbsent' | 'studentAbsent'; report?: boolean; tag?: string}
export function classStep(c: ClassRow, role: Role, now: number, list: Pick<ClassList, 'early' | 'wait'>, tr: Tr, clock: (iso: string | number) => string): ClassStep {
 const start = Date.parse(c.starts_at), p = phase(c, now, list.early), one = c.kind === 'one'
 const opens = clock(start - list.early * MINUTE), late = now >= start + list.wait * MINUTE
 const missing = one && !c.student_joined_at

 if (role === 'tutor') {
  if (p === 'soon') return {tone: 'wait', text: tr('You can start this class from ', 'يمكنك بدء الحصة من الساعة ') + opens + '.'}
  if (p === 'open') return {tone: 'act', enter: 'start', text: now < start ? tr('The room is ready. Start the class so the student can join.', 'الفصل جاهز. ابدأ الحصة ليتمكن الطالب من الدخول.') : tr('The student is waiting for you to start.', 'الطالب بانتظار أن تبدأ الحصة.')}
  if (p === 'live') return {tone: 'act', enter: 'start', absent: missing && late ? 'studentAbsent' : undefined, text: !one || !missing ? tr('Class is on.', 'الحصة جارية.') : late ? tr('The student has not come yet.', 'لم يحضر الطالب بعد.') : tr('You started the class. Waiting for the student.', 'بدأت الحصة. بانتظار الطالب.')}
  if (!c.started_at) return {tone: 'late', text: tr('This class was not started. The family can say you did not come. Message support if there was a problem.', 'لم تبدأ هذه الحصة. يمكن للأسرة الإبلاغ عن غيابك. راسل الدعم إن حدثت مشكلة.')}
  if (missing) return {tone: 'late', absent: 'studentAbsent', text: tr('The student did not join this class.', 'لم ينضم الطالب إلى هذه الحصة.')}
  return {tone: 'act', report: true, text: tr('Class finished. Write the report for the family.', 'انتهت الحصة. اكتب التقرير للأسرة.')}
 }

 if (role === 'parent') {
  if (p === 'soon') return {tone: 'wait', text: tr('The tutor starts the class. The Join button appears here.', 'المعلم يبدأ الحصة، ويظهر زر الدخول هنا.')}
  if (p === 'open') return late && one
   ? {tone: 'late', absent: 'tutorAbsent', text: tr('The tutor has not started the class yet.', 'لم يبدأ المعلم الحصة بعد.')}
   : {tone: 'wait', text: tr('Waiting for the tutor to start. Keep this page open.', 'بانتظار أن يبدأ المعلم. أبقِ هذه الصفحة مفتوحة.')}
  if (p === 'live') return {tone: 'act', enter: 'join', text: tr('The tutor is in class. Join now.', 'المعلم في الفصل. ادخل الآن.')}
  if (!c.started_at) return {tone: 'late', absent: 'tutorAbsent', text: tr('The tutor did not start this class.', 'لم يبدأ المعلم هذه الحصة.')}
  return {tone: 'wait', text: tr('Class finished. The tutor is writing the report.', 'انتهت الحصة. المعلم يكتب التقرير.')}
 }

 // The admin sees many classes at once, so each one also has a short label.
 const missed = tr('Missed', 'فائتة'), away = tr('Student absent', 'الطالب غائب'), live = tr('Live', 'مباشرة الآن')
 if (p === 'soon') return {tone: 'wait', tag: tr('Upcoming', 'قادمة'), text: tr('Not started yet.', 'لم تبدأ بعد.')}
 if (p === 'open') return now < start ? {tone: 'wait', tag: tr('Waiting', 'بانتظار المعلم'), text: tr('Room open. Waiting for the tutor.', 'الفصل مفتوح. بانتظار المعلم.')} : {tone: 'late', tag: tr('Late', 'متأخرة'), text: tr('The tutor is late. Call the tutor.', 'المعلم متأخر. اتصل به.')}
 if (p === 'live') return missing && late ? {tone: 'late', tag: away, text: tr('The tutor is in class. The student has not come.', 'المعلم في الفصل. لم يحضر الطالب.')} : {tone: 'act', tag: live, text: tr('Class is on.', 'الحصة جارية.')}
 return {tone: 'late', tag: !c.started_at ? missed : missing ? away : tr('Report due', 'بانتظار التقرير'), text: !c.started_at ? tr('The tutor did not start this class.', 'لم يبدأ المعلم هذه الحصة.') : missing ? tr('The student did not join.', 'لم ينضم الطالب.') : tr('Waiting for the tutor’s report.', 'بانتظار تقرير المعلم.')}
}

/** The whole path, one line per step, with the side that acts. Shown on the Lessons page. */
export function pathSteps(tr: Tr, early: number, wait: number) {
 const parent = tr('Parent', 'ولي الأمر'), tutor = tr('Tutor', 'المعلم'), student = tr('Student', 'الطالب'), team = tr('Our team', 'فريقنا')
 return {
  one: [
   [parent, tr('Book a free assessment: choose a tutor and one of the tutor’s open times.', 'احجز تقييماً مجانياً: اختر المعلم وأحد مواعيده المتاحة.')],
   [tutor, tr(`Start the class. The button opens ${early} minutes before the time.`, `ابدأ الحصة. يظهر الزر قبل الموعد بـ ${early} دقائق.`)],
   [student, tr('Join from the parent’s account once the tutor has started. The parent can watch.', 'ادخل من حساب ولي الأمر بعد أن يبدأ المعلم. ويمكن لولي الأمر المشاهدة.')],
   [tutor, tr('Write a short report after the class.', 'اكتب تقريراً قصيراً بعد الحصة.')],
   [parent, tr('Pay for a package, then book the lesson times. Every lesson runs the same way.', 'ادفع قيمة الباقة ثم احجز مواعيد الحصص. تسير كل حصة بالطريقة نفسها.')],
  ],
  group: [
   [team, tr('Publish the course with its tutor, dates, seats and price.', 'ننشر الدورة مع المعلم والمواعيد والمقاعد والسعر.')],
   [parent, tr('Press Enrol now, choose the student and pay. The seat is then confirmed.', 'اضغط «سجّل الآن» واختر الطالب وادفع، فيتأكد المقعد.')],
   [tutor, tr('Start each weekly class.', 'ابدأ كل حصة أسبوعية.')],
   [student, tr('Join each class here. Raise a hand to speak.', 'ادخل إلى كل حصة من هنا، وارفع يدك للتحدث.')],
  ],
  missed: tr(`If the tutor does not start within ${wait} minutes, the parent presses “Tutor did not come”. A paid lesson goes back to the package and our team is told.`, `إذا لم يبدأ المعلم خلال ${wait} دقيقة يضغط ولي الأمر «لم يحضر المعلم»، فتعود الحصة المدفوعة إلى الباقة ويصل بلاغ إلى فريقنا.`) + ' ' + tr(`If the student does not come within ${wait} minutes, the tutor presses “Student did not come”. A paid lesson counts as used and the tutor is paid.`, `إذا لم يحضر الطالب خلال ${wait} دقيقة يضغط المعلم «لم يحضر الطالب»، فتُحتسب الحصة المدفوعة ويُدفع أجر المعلم.`),
 } as {one: [string, string][]; group: [string, string][]; missed: string}
}
