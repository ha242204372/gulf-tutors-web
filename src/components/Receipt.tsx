import {useEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import {QRCodeSVG} from 'qrcode.react'
import {Printer} from 'lucide-react'
import {Logo} from './Logo'
import {Modal} from './Modal'
import './payments.css'
type Doc={number:number,kind:'receipt'|'refund',order_id:string,label:string,amount_minor:number,vat_minor:number,vat_rate?:string,currency:string,seller:string,vat_number?:string,issued_at:string,environment:string,email:string,display_name?:string,receipt_number?:number,qr?:string}
// Shown in both languages, because a Saudi tax invoice must include Arabic.
export function Receipt({id,ar,close}:{id:string,ar:boolean,close:()=>void}){
 const [d,set]=useState<Doc>(),[failed,fail]=useState(false)
 useEffect(()=>{
  let active=true
  fetch('/api/documents/'+id).then(r=>{if(!r.ok)throw Error();return r.json()}).then(v=>{if(active)set(v)}).catch(()=>{if(active)fail(true)})
  return()=>{active=false}
 },[id])
 const money=(n:number)=>d!.currency+' '+(n/100).toFixed(2)
 const refund=d?.kind==='refund'
 const title=!d?(ar?'إيصال':'Receipt'):refund?(d.vat_number?'Credit note · إشعار دائن':'Refund note · إشعار استرداد'):d.vat_number?'Simplified tax invoice · فاتورة ضريبية مبسطة':'Payment receipt · إيصال دفع'
 const rows:[string,string][]=!d?[]:[
  ['Number · الرقم',(d.environment==='test'?'TEST-':'')+String(d.number).padStart(6,'0')],
  ...(refund&&d.receipt_number?[['For receipt · عن الإيصال',(d.environment==='test'?'TEST-':'')+String(d.receipt_number).padStart(6,'0')] as [string,string]]:[]),
  ['Date · التاريخ',new Date(d.issued_at).toLocaleString('en-GB',{timeZone:'Asia/Riyadh',dateStyle:'medium',timeStyle:'short'})],
  ['Seller · البائع',d.seller],
  ...(d.vat_number?[['VAT number · الرقم الضريبي',d.vat_number] as [string,string]]:[]),
  ['Customer · العميل',d.display_name||d.email],
  ['Order · الطلب',d.order_id.slice(0,8)],
  ['Item · البند',d.label],
  ...(d.vat_number?[['Before VAT · قبل الضريبة',money(d.amount_minor-d.vat_minor)],[`VAT ${Number(d.vat_rate)}% · الضريبة`,money(d.vat_minor)]] as [string,string][]:[])]
 return createPortal(<div className="receipt-print"><Modal open title={title} onClose={close}>
  <Logo className="mb-4 h-9"/>
  {failed?<p role="alert">{ar?'تعذر تحميل الإيصال.':'Could not load this receipt. Close it and try again.'}</p>:!d?<p>…</p>:<div className="receipt">
   {d.environment==='test'&&<p className="receipt-test">TEST · No real money was charged · تجريبي</p>}
   <dl>{rows.map(([k,v])=><div key={k}><dt>{k}</dt><dd dir="auto">{v}</dd></div>)}
   <div className="receipt-total"><dt>{refund?'Refunded · المبلغ المسترد':'Total paid · الإجمالي المدفوع'}</dt><dd>{money(d.amount_minor)}</dd></div></dl>
   {d.qr&&<QRCodeSVG value={d.qr} size={132} marginSize={2}/>}
   <button className="receipt-button" onClick={()=>window.print()}><Printer size={17}/>{ar?'طباعة أو حفظ PDF':'Print or save as PDF'}</button>
  </div>}
 </Modal></div>,document.body)
}
