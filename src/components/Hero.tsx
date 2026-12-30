import {useApp} from '../context/AppContext'

/** The home page opening. The bids are an example, and are labelled as one. */
export function Hero() {
 const {language} = useApp()
 const tr = (en: string, ar: string) => (language === 'ar' ? ar : en)
 const bids = [
  [tr('Tutor A', 'المعلم أ'), tr('9 years teaching', '٩ سنوات خبرة'), '640'],
  [tr('Tutor B', 'المعلم ب'), tr('6 years teaching', '٦ سنوات خبرة'), '580'],
  [tr('Tutor C', 'المعلم ج'), tr('12 years teaching', '١٢ سنة خبرة'), '720'],
 ]
 return <section id="top" className="hero">
  <div>
   <h1>{tr('Tutors bid. You choose.', 'المعلمون يقدمون العروض وأنت تختار.')}</h1>
   <p className="hero-text">{tr('Post what your child needs. Approved tutors send a price and a plan. The first assessment is free.', 'اكتب ما يحتاجه طفلك. يرسل معلمون معتمدون السعر والخطة. التقييم الأول مجاني.')}</p>
   <div className="hero-cta">
    <a href="#jobs/new">{tr('Post a request', 'أضف طلباً')}</a>
    <a href="#tutors">{tr('Browse tutors', 'تصفح المعلمين')}</a>
   </div>
   <p className="hero-tutor">{tr('Prefer to talk?', 'تفضل التحدث معنا؟')} <a href="#dashboard/call">{tr('Ask our advisor to call you', 'اطلب اتصالاً من مستشارنا')}</a></p>
   <p className="hero-tutor hero-next">{tr('Are you a tutor?', 'هل أنت معلم؟')} <a href="#apply">{tr('Bid on family requests', 'قدّم عروضك على طلبات الأسر')}</a></p>
  </div>
  <div className="hero-bids">
   <p>{tr('Maths, Grade 10', 'رياضيات، الصف العاشر')}</p>
   <small>{tr('Example: three bids for 8 lessons', 'مثال: ثلاثة عروض لثماني حصص')}</small>
   <ul>{bids.map(([name, note, price]) => <li key={price}><div><strong>{name}</strong><small>{note}</small></div><b dir="ltr">SAR {price}</b></li>)}</ul>
  </div>
 </section>
}
