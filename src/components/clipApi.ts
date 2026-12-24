export type Clip={id:string,created_at:string,finished:boolean,parts:number}
export async function api(id:string,action:string,body:object={}){
 const r=await fetch('/api/clips',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action,...body}),signal:AbortSignal.timeout(action==='transcribe'?95000:10000)})
 if(!r.ok)throw Error()
 return r.json()
}
