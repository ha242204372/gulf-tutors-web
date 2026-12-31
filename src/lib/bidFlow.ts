import type {RequestRow} from '../components/Market'

// One place that decides where a request stands and what happens next.
// The dashboard, the request list and the request page all read it, so they always agree.
export type Bid = RequestRow['offers'][number]
export type Tr = (en: string, ar: string) => string
export type Next = {text: string; label?: string; href?: string; tone: 'act' | 'wait' | 'done' | 'off'}

export const answered = (b: Bid) => !!(b.accepted || b.declined || b.notSelected)
export const isLive = (b: Bid) => !!b.awarded && !answered(b) && Date.parse(b.acceptBy || '') > Date.now()
export const isLapsed = (b: Bid) => !!b.awarded && !answered(b) && !isLive(b)
export const bookedBid = (r: RequestRow) => r.offers.find((b) => b.booked)
export const liveAward = (r: RequestRow) => r.offers.find(isLive)
export const isOver = (r: RequestRow) => !!r.cancelled || r.state === 'closed'
export const isStale = (r: RequestRow) => ['pending', 'open'].includes(r.state) && !bookedBid(r) && Date.parse(r.first_slot) <= Date.now()

/** What the admin reads after publishing: who can see the request now, or why nobody can. */
export function published(r: RequestRow, tr: Tr) {
 if (isStale(r)) return tr('Published, but the first lesson time has passed. Tutors see it once the parent picks a new time.', 'نُشر الطلب، لكن وقت أول حصة انتهى. سيراه المعلمون بعد أن يختار ولي الأمر وقتاً جديداً.')
 if (r.reach === 0) return tr('Published, but no approved tutor teaches this yet, so nobody can bid.', 'نُشر الطلب، لكن لا يوجد معلم معتمد لهذه المادة بعد، فلا يمكن لأحد تقديم عرض.')
 return tr('Published. Tutors who can see it and bid: ', 'نُشر الطلب. عدد المعلمين الذين يمكنهم رؤيته وتقديم عرض: ') + r.reach
}

export function stages(tr: Tr) {
 return [tr('Request', 'الطلب'), tr('Bids', 'العروض'), tr('Tutor chosen', 'اختيار المعلم'), tr('Free assessment', 'التقييم المجاني'), tr('Payment', 'الدفع'), tr('Lessons', 'الحصص')]
}
/** Index in stages() of the step the request is on now. */
export function stage(r: RequestRow) {
 const b = bookedBid(r)
 if (b) return b.paid ? 5 : b.assessed ? 4 : 3
 if (r.state === 'pending') return 0
 return liveAward(r) ? 2 : 1
}

export function when(iso: string, language: string, zone: string) {
 return new Date(iso).toLocaleString(language === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', {timeZone: 'Asia/' + zone, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})
}

export function nextStep(r: RequestRow, role: string, tr: Tr, at: (iso: string) => string): Next {
 const page = '#jobs/' + r.id
 const booked = bookedBid(r), award = liveAward(r)
 if (r.cancelled) return {tone: 'off', text: tr('The assessment was cancelled.', 'تم إلغاء التقييم.')}

 if (role === 'tutor') {
  const mine = r.offers.find((b) => b.mine)
  if (!mine) return r.state === 'open' ? {tone: 'act', text: tr('Open for bids', 'متاح للعروض'), label: tr('Place a bid', 'قدّم عرضاً'), href: page} : {tone: 'off', text: tr('Closed', 'مغلق')}
  if (mine.paid) return {tone: 'done', text: tr('The family paid. Teach the lessons they book.', 'دفعت الأسرة. درّس الحصص التي تحجزها.'), label: tr('Open lessons', 'افتح الحصص'), href: '#dashboard/bookings'}
  if (mine.booked && mine.assessed) return {tone: 'wait', text: tr('Assessment done. Waiting for the family to pay for the plan.', 'انتهى التقييم. بانتظار دفع الأسرة للخطة.')}
  if (mine.booked) return {tone: 'act', text: tr('Free assessment: ', 'التقييم المجاني: ') + at(r.first_slot), label: tr('Open lesson', 'افتح الحصة'), href: '#dashboard/bookings'}
  if (isLive(mine)) return {tone: 'act', text: tr('You were chosen. Answer before ', 'تم اختيارك. أجب قبل ') + at(mine.acceptBy!), label: tr('Accept or decline', 'اقبل أو ارفض'), href: page}
  if (mine.declined) return {tone: 'off', text: tr('You declined', 'رفضت العرض')}
  if (r.state === 'closed') return {tone: 'off', text: tr('The request was closed', 'أُغلق الطلب')}
  if (mine.notSelected) return {tone: 'off', text: tr('Another tutor was chosen', 'تم اختيار معلم آخر')}
  if (isLapsed(mine)) return {tone: 'off', text: tr('You did not answer in time. The family can still choose you again.', 'انتهت المهلة. يمكن للأسرة اختيارك مجدداً.')}
  return {tone: 'wait', text: mine.shortlisted ? tr('You are on the shortlist', 'أنت في القائمة المختصرة') : tr('Bid sent. Waiting for the family.', 'أُرسل العرض. بانتظار الأسرة.')}
 }

 if (r.state === 'closed') return {tone: 'off', text: tr('This request is closed.', 'هذا الطلب مغلق.')}
 const parent = role === 'parent'
 if (booked) {
  if (booked.paid) return {tone: 'done', text: tr('Plan paid. Your lessons are ready to book.', 'تم دفع الخطة. حصصك جاهزة للحجز.'), label: tr('Book lessons', 'احجز الحصص'), href: '#dashboard/package/' + booked.paid}
  if (booked.assessed) return {tone: 'act', text: tr('Assessment done. Pay for the plan to start lessons.', 'انتهى التقييم. ادفع للخطة لبدء الحصص.'), label: tr('Review and pay', 'راجع وادفع'), href: '#dashboard/orders/' + booked.id}
  return {tone: 'act', text: tr('Free assessment with ', 'التقييم المجاني مع ') + booked.name + ': ' + at(r.first_slot), label: tr('Open lesson', 'افتح الحصة'), href: '#dashboard/bookings'}
 }
 if (award) return {tone: 'wait', text: award.name + ' ' + tr('has until', 'لديه حتى') + ' ' + at(award.acceptBy!) + ' ' + tr('to accept.', 'للقبول.'), label: tr('View', 'عرض'), href: page}
 if (isStale(r)) return {tone: 'act', text: tr('The lesson time has passed. Pick a new one to keep getting bids.', 'انتهى وقت الحصة. اختر وقتاً جديداً لاستقبال العروض.'), label: parent ? tr('Pick a new time', 'اختر وقتاً جديداً') : tr('View', 'عرض'), href: page}
 if (r.state === 'pending') return parent
  ? {tone: 'wait', text: tr('We are checking your request. Then tutors can bid.', 'نراجع طلبك ثم يبدأ المعلمون بتقديم العروض.'), label: tr('View', 'عرض'), href: page}
  : {tone: 'act', text: tr('Check this request, then publish it to tutors.', 'راجع الطلب ثم انشره للمعلمين.'), label: tr('Review', 'مراجعة'), href: page}
 const n = r.offers.length
 if (!n && role === 'admin' && r.reach === 0) return {tone: 'act', text: tr('Published, but no approved tutor teaches this yet, so nobody can bid.', 'نُشر الطلب، لكن لا يوجد معلم معتمد لهذه المادة بعد، فلا يمكن لأحد تقديم عرض.'), label: tr('View', 'عرض'), href: page}
 if (!n) return {tone: 'wait', text: tr('Live. Waiting for the first bid.', 'منشور. بانتظار أول عرض.'), label: tr('View', 'عرض'), href: page}
 const refused = r.offers.some((b) => b.declined || isLapsed(b))
 const short = r.offers.filter((b) => b.shortlisted && !b.declined).length
 if (refused) return {tone: 'act', text: tr('The tutor did not accept. Choose another bid.', 'لم يقبل المعلم. اختر عرضاً آخر.'), label: tr('See bids', 'شاهد العروض'), href: page}
 if (short) return {tone: 'act', text: short + ' ' + tr('on your shortlist. Choose one tutor.', 'في قائمتك. اختر معلماً واحداً.'), label: tr('Choose a tutor', 'اختر المعلم'), href: page}
 return {tone: 'act', text: n + ' ' + (n === 1 ? tr('bid to look at.', 'عرض للمراجعة.') : tr('bids to compare.', 'عروض للمقارنة.')), label: tr('Compare bids', 'قارن العروض'), href: page}
}
