import {Preferences} from './Growth'
import {useState} from 'react'
import {PhoneField} from './PhoneField'
import {joinPhone} from '../lib/whatsapp'
import type {Data} from './Workspace'
export function AccountSettings({user,ar,refresh}:{user:NonNullable<Data['user']>,ar:boolean,refresh:()=>Promise<void>}){
 const t=(en:string,a:string)=>ar?a:en
 const [avatar,photo]=useState(user.avatar||null),[busy,wait]=useState(false),[message,note]=useState('')
 async function upload(f:File){
  wait(true);note('')
  try{
   if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>5000000)throw Error()
   const bitmap=await createImageBitmap(f)
   const size=Math.min(bitmap.width,bitmap.height)
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=192
   canvas.getContext('2d')!.drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,192,192)
   bitmap.close()
   const data=canvas.toDataURL('image/jpeg',0.82)
   if(data.length>80000)throw Error()
   photo(data)
  }catch{note(t('Select a JPG, PNG or WebP under 5 MB.','اختر صورة أصغر من ٥ ميغابايت.'))}finally{wait(false)}
 }
 async function save(form:HTMLFormElement,action:string){
  const values=Object.fromEntries(new FormData(form))
  if(action==='password'&&(values.password!==values.confirm||values.password===values.current)){
   note(t('Use a different password and make sure both entries match.','اختر كلمة مرور جديدة وتأكد من تطابق الإدخالين.'));return
  }
  // Left empty, the saved number stays as it is.
  const phone=action==='profile'&&values.phone?joinPhone(String(values.code),String(values.phone)):undefined
  if(phone===''){note(t('Check the WhatsApp number.','تحقق من رقم واتساب.'));return}
  wait(true);note('')
  try{
   const body=action==='profile'?{action,name:values.name,avatar,whatsapp:phone}:{action,current:values.current,password:values.password}
   const r=await fetch('/api/settings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
   if(!r.ok){note(r.status===401?t('Check your current password or sign in again.','تحقق من كلمة المرور أو سجل الدخول مجدداً.'):r.status===429?t('Try again in one minute.','حاول بعد دقيقة.'):t('Changes could not be saved.','تعذر الحفظ.'));return}
   if(action==='password')form.reset()
   await refresh()
   note(action==='profile'?t('Profile saved','تم حفظ الملف'):t('Password updated. Other sessions signed out.','تم التحديث وتسجيل الخروج من الجلسات الأخرى.'))
  }catch{note(t('Connection interrupted.','انقطع الاتصال.'))}finally{wait(false)}
 }
 return <><div role="status" className="font-semibold text-[var(--vz-accent-2)]">{message}</div>
 <div className="grid gap-5 md:grid-cols-2">
 <section className="min-w-0 rounded-3xl border border-[var(--vz-border)] bg-[var(--vz-surface)] p-6">
 <div className="flex items-center gap-4"><div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--vz-accent)] text-2xl font-bold text-[var(--vz-accent-text)]">{avatar?<img src={avatar} alt={t('Preview','معاينة')}/>:user.email[0].toUpperCase()}</div>
 <div className="min-w-0"><h2>{t('Private profile','الملف الخاص')}</h2><small className="break-all">{user.email}</small></div></div>
 <form onSubmit={e=>{e.preventDefault();void save(e.currentTarget,'profile')}}>
 <label>{t('Display name','الاسم المعروض')}<input name="name" defaultValue={user.display_name||''} maxLength={48}/></label>
 {user.role==='parent'&&<PhoneField key={user.whatsapp} value={user.whatsapp} label={t('WhatsApp number','رقم واتساب')} hint={t('Only our team sees it. Tutors do not.','يراه فريقنا فقط، ولا يراه المعلمون.')}/>}
 <label>{t('Profile picture','الصورة الشخصية')}<input className="max-w-full" type="file" disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f)void upload(f);e.target.value=''}}/></label>
 {avatar&&<button type="button" disabled={busy} onClick={()=>photo(null)}>{t('Remove picture','حذف الصورة')}</button>}
 <button disabled={busy}>{t('Save profile','حفظ الملف')}</button></form></section>
 <section className="rounded-3xl border border-[var(--vz-border)] bg-[var(--vz-surface)] p-6"><h2>{t('Change password','تغيير كلمة المرور')}</h2>
 {user.demoMode?<p>{t('Password changes are disabled on shared demo accounts.','تغيير كلمة المرور غير متاح في الحسابات التجريبية.')}</p>:
 <form onSubmit={e=>{e.preventDefault();void save(e.currentTarget,'password')}}>
 {['current','password','confirm'].map((k,i)=><label key={k}>{[t('Current password','كلمة المرور الحالية'),t('New password · 10+ characters','كلمة مرور جديدة · ١٠ أحرف على الأقل'),t('Confirm password','تأكيد كلمة المرور')][i]}<input type="password" required name={k} minLength={10} maxLength={200} autoComplete={i?'new-password':'current-password'}/></label>)}
 <small>{t('This signs you out on other devices.','سيتم تسجيل الخروج من الأجهزة الأخرى.')}</small><button disabled={busy}>{t('Update password','تحديث كلمة المرور')}</button></form>}</section></div><Preferences ar={ar} parent={user.role==='parent'} verified={!!user.verified_at} demo={!!user.demoMode} opted={!!user.wa} refresh={refresh}/></>
}
