import {useEffect,useState} from 'react'
type Poll={id:string,prompt:string,options:string[],results?:number[],mine:number|null,closed:boolean}
export function Polls({id,learner,teacher,ar}:{id:string,learner:string,teacher:boolean,ar:boolean}){
 const [poll,set]=useState<Poll>(),[error,fail]=useState(false)
 const t=(en:string,a:string)=>ar?a:en
 async function run(action:string,body:object={}){
  try{
   const r=await fetch('/api/groups',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,learner,action,...body})})
   if(!r.ok)throw Error()
   set((await r.json()).current)
   if(action!=='polls')fail(false)
  }catch{fail(true)}
 }
 useEffect(()=>{void run('polls');const timer=setInterval(()=>run('polls'),3000);return()=>clearInterval(timer)},[])
 return <section className="class-poll"><b>{t('Class poll','استطلاع الصف')}</b>
 {error&&<p>{t('Could not update poll','تعذر التحديث')}</p>}
 {poll&&<><p>{poll.prompt}</p>{poll.options.map((x,i)=><button key={i} disabled={teacher||poll.closed||poll.mine!==null} onClick={()=>run('vote',{answer:i,poll:poll.id})}>{poll.mine===i?'✓ ':''}{x} {poll.results&&' · '+poll.results[i]}</button>)}
 {teacher&&!poll.closed&&<button onClick={()=>run('closePoll',{poll:poll.id})}>{t('Share results','عرض النتائج')}</button>}</>}
 {!poll&&!teacher&&<p>{t('No poll yet','لا يوجد استطلاع')}</p>}
 {teacher&&(!poll||poll.closed)&&<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void run('poll',{prompt:f.get('prompt'),options:f.getAll('option').filter(Boolean)})}}>
 <input required maxLength={240} name="prompt" placeholder={t('Question','السؤال')}/>
 {[1,2,3,4].map(n=><input key={n} name="option" required={n<=2} maxLength={100} placeholder={t('Choice ','الخيار ')+n}/>)}
 <button>{t('Launch poll','بدء الاستطلاع')}</button></form>}
 </section>
}
