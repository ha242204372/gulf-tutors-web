export type Work={task:string,due_date:string,answer:string|null,feedback:string|null,score:number|null}
type Props={work?:Work|null,id:string,teacher:boolean,ar:boolean,busy:boolean,run:(path:string,body:object)=>Promise<void>}
export function Homework({work:w,id,teacher,ar,busy,run}:Props){
 const t=(en:string,a:string)=>ar?a:en
 const today=new Date(Date.now()+10800000).toISOString().slice(0,10)
 const action=!w?teacher?'assign':'':!w.answer?!teacher?'submit':'':teacher&&w.score===null?'grade':''
 if(!w&&!teacher)return null
 return <div className="my-4 rounded-2xl border border-[var(--vz-border)] bg-[var(--vz-surface-2)] p-4 text-[var(--vz-text)]">
 <b className="text-[var(--vz-accent-2)]">{t('Homework','الواجب')}</b>
 {w&&<div className="space-y-2 break-words whitespace-pre-wrap">
 <div dir="auto">{w.task}</div>
 <small>{!w.answer&&w.due_date<today?t('Overdue','متأخر'):t('Due','موعد التسليم')} · {new Date(w.due_date).toLocaleDateString(ar?'ar-EG':'en-GB',{timeZone:'UTC',dateStyle:'medium'})}</small>
 {w.answer&&<div><b>{t('Submitted answer','الإجابة')}</b><div dir="auto">{w.answer}</div></div>}
 {w.score!==null?<div className="rounded-xl bg-[var(--vz-surface)] p-3"><b className="text-[var(--vz-accent-2)]">{w.score}/100 · {t('Tutor feedback','ملاحظات المعلم')}</b><div dir="auto">{w.feedback}</div></div>:<small className="block">{w.answer?t('Awaiting feedback','بانتظار التصحيح'):t('Awaiting submission','بانتظار الإجابة')}</small>}
 </div>}
 {action&&<form key={action} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void run('calendar',{id,action,text:f.get('text'),due:f.get('due'),score:Number(f.get('score'))})}}>
 {action==='assign'&&<label>{t('Due date','موعد التسليم')}<input type="date" name="due" required min={today}/></label>}
 {action==='grade'&&<label>{t('Score out of 100','الدرجة من ١٠٠')}<input name="score" type="number" min={0} max={100} required/></label>}
 <label>{action==='assign'?t('Instructions','التعليمات'):action==='grade'?t('Feedback','الملاحظات'):t('Your answer','إجابتك')}<textarea name="text" required minLength={action==='submit'?1:5} maxLength={600} rows={3} dir="auto"/></label>
 <small>{t('No contact details or links. Check before submitting.','تجنب معلومات الاتصال والروابط وراجع قبل الإرسال.')}</small>
 <button disabled={busy}>{action==='assign'?t('Assign homework','إرسال الواجب'):action==='grade'?t('Share feedback','مشاركة التقييم'):t('Submit answer','إرسال الإجابة')}</button></form>}
 </div>
}
