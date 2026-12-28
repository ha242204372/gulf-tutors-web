import {useEffect,useState} from 'react'
import {ChevronLeft,ChevronRight,Pause,Play,CheckCircle2,ArrowUpRight} from 'lucide-react'
import {Orbit} from './Orbit'
import {useApp} from '../context/AppContext'
import {TutorFinder} from './TutorFinder'
import './integrated.css'
type Outcome={who?:string,subject:string,headline:string,detail:string}
export function Hero(){
 const {language}=useApp()
 const ar=language==='ar'
 const tr=(en:string,arabic:string)=>ar?arabic:en
 const examples=[
  {who:tr('For parents','للوالدين'),subject:tr('Cambridge IGCSE Mathematics','رياضيات كامبردج IGCSE'),headline:'D → A*',detail:tr('60 days · SAR 1,800','٦٠ يوماً · ١٨٠٠ ريال')},
  {who:tr('For students','للطلاب'),subject:tr('Qudurat Verbal · Riyadh','القدرات اللفظية · الرياض'),headline:'96%',detail:tr('14 private sessions','١٤ حصة فردية')},
  {who:tr('For adult learners','للكبار'),subject:tr('IB Chemistry HL','كيمياء البكالوريا الدولية'),headline:tr('8 hours','٨ ساعات'),detail:tr('Mastering organic reaction mechanisms','إتقان آليات التفاعلات العضوية')}
 ]
 const [items,set]=useState<Outcome[]>([]),[index,show]=useState(0),[paused,pause]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),[hover,hold]=useState(false)
 const slides=items.length?items:examples,n=index%slides.length,s=slides[n]
 useEffect(()=>{
  let alive=true
  async function load(){try{const r=await fetch('/api/outcomes',{cache:'no-store'});const rows=await r.json();if(alive)set(r.ok&&Array.isArray(rows)?rows:[])}catch{if(alive)set([])}}
  void load();const timer=setInterval(load,30000)
  return ()=>{alive=false;clearInterval(timer)}
 },[])
 useEffect(()=>{if(paused||hover)return;const timer=setInterval(()=>show(i=>i+1),6500);return()=>clearInterval(timer)},[paused,hover])
 return <section id="top" className="mq-intro">
 <div className="intro-shell">
 <div className="intro-columns">
 <div><small>{tr('Specialized academic marketplace · GCC','سوق التعليم المتخصص · الخليج')}</small>
 <h1>{tr('Hire the Best Private Tutors for Any Exam, ','اختر أفضل المعلمين لأي اختبار، ')}<em>{tr('Online.','عن بُعد.')}</em></h1>
 <p>{tr('Tell tutors what you want to achieve. Compare tailored teaching plans, hourly rates and weekly milestones for free.','حدّد أهدافك وقارن خطط التدريس والأسعار والأهداف الأسبوعية مجاناً.')}</p>
 <div className="intro-links"><a href="#jobs/new">{tr('Post an Academic Need - Free','اطلب معلماً مجاناً')} <ArrowUpRight size={18}/></a><a href="#tutors">{tr('Browse Master Tutors','تصفح المعلمين')}</a></div>
 </div>
 <section className="result-slide" aria-label={tr('Learning outcomes','نتائج التعلم')} aria-roledescription="carousel" onMouseEnter={()=>hold(true)} onMouseLeave={()=>hold(false)} onFocus={e=>{if(e.target.matches(':focus-visible'))pause(true)}}>
 {!paused&&<Orbit/>}
 <div><small>{s.who ?? (items.length?tr('Verified outcome','نتيجة موثقة'):tr('Illustrative example','مثال توضيحي'))}</small><span dir="ltr">{n+1} / {slides.length}</span></div>
 <article key={s.headline+s.subject} aria-live={paused?'polite':'off'}><p>{s.subject}</p><strong dir="ltr">{s.headline}</strong><p>{s.detail}</p></article>
 <div dir="ltr"><div className="result-dots">{slides.map((_,i)=><i key={i} className={i===n?'current':''}/>)}</div>
 <div className="slide-buttons"><button aria-label={tr('Previous','السابق')} onClick={()=>show(n+slides.length-1)}><ChevronLeft/></button><button aria-label={paused?tr('Play','تشغيل'):tr('Pause','إيقاف')} onClick={()=>pause(!paused)}>{paused?<Play size={16}/>:<Pause size={16}/>}</button><button aria-label={tr('Next','التالي')} onClick={()=>show(n+1)}><ChevronRight/></button></div></div>
 </section></div></div>
 <div className="intro-trust"><div className="intro-shell">{[tr('Cambridge CAIE, IB, Qudurat & Tahsili','كامبردج، البكالوريا الدولية، القدرات والتحصيلي'),tr('Compare approved tutors and teaching plans','قارن المعلمين المعتمدين وخططهم'),tr('Set your budget in SAR or AED','حدّد ميزانيتك بالريال أو الدرهم'),tr('24-hour paid lesson review window','مراجعة الحصص المدفوعة خلال ٢٤ ساعة')].map(x=><div key={x}><CheckCircle2 size={21}/>{x}</div>)}</div></div>
 <div className="intro-shell" id="finder"><TutorFinder/></div>
 </section>
}
