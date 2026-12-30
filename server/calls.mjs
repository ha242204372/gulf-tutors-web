import {allow} from './ratelimit.mjs'
import {phoneOk} from './stage2.mjs'
const need=(ok,status=403)=>{if(!ok)throw Object.assign(Error(),{status})}
const uuid=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const text=v=>v===undefined||v===null||typeof v==='string'&&v.trim().length<=300
// "Call me": a parent asks for a call, an admin rings back. Writing the request itself is the `create` action in market.mjs.
export function calls(app,db){
 const query=async(sql,args)=>(await db.query(sql,args)).rows
 app.get('/api/calls',async(req,res)=>{
  const u=req.user
  need(u,401);need(u.role!=='tutor')
  res.set('Cache-Control','no-store')
  if(u.role==='parent')return res.json({calls:await query("SELECT id,phone,best_time,note,state,tries,last_try,created_at FROM call_requests WHERE owner_id=$1 AND state='waiting'",[u.id])})
  const learners=`(SELECT coalesce(json_agg(json_build_object('id',l.id,'nickname',l.nickname,'curriculum',l.curriculum,'other_curriculum',l.other_curriculum,'grade',l.grade,'subjects',l.subjects,'other_subject',l.other_subject,'study_times',l.study_times) ORDER BY l.created_at),'[]') FROM learners l WHERE l.owner_id=c.owner_id)`
  const list=(where)=>query(`SELECT c.*,a.email,a.display_name,${learners} AS learners FROM call_requests c JOIN accounts a ON a.id=c.owner_id WHERE ${where}`)
  // Those not tried yet come first, then the ones tried longest ago.
  res.json({calls:await list("c.state='waiting' ORDER BY c.last_try NULLS FIRST,c.created_at LIMIT 200"),
   past:await list("c.state<>'waiting' ORDER BY c.ended_at DESC LIMIT 30")})
 })
 app.post('/api/calls',async(req,res)=>{
  const u=req.user,b=req.body||{}
  need(u,401)
  if(b.action==='ask'){
   need(u.role==='parent')
   need(phoneOk(b.phone)&&['any','morning','afternoon','evening'].includes(b.time)&&text(b.note),400)
   need(await allow(query,'call:'+u.id,10,86400000),429)
   await query(`WITH asked AS (INSERT INTO call_requests(owner_id,phone,best_time,note) VALUES($1,$2,$3,$4)
     ON CONFLICT(owner_id) WHERE state='waiting' DO UPDATE SET phone=excluded.phone,best_time=excluded.best_time,note=excluded.note RETURNING id)
    INSERT INTO alerts(owner_id,kind,ref) SELECT a.id,'callAsked',asked.id::text FROM asked,accounts a WHERE a.role='admin' AND a.disabled_at IS NULL ON CONFLICT DO NOTHING`,[u.id,b.phone,b.time,b.note?.trim()||null])
  }else if(b.action==='cancel'){
   need(u.role==='parent')
   need((await query("UPDATE call_requests SET state='cancelled',ended_at=now() WHERE owner_id=$1 AND state='waiting' RETURNING id",[u.id])).length,409)
  }else if(b.action==='missed'){
   need(u.role==='admin');need(uuid.test(b.id),400)
   need((await query(`WITH c AS (UPDATE call_requests SET tries=tries+1,last_try=now(),handled_by=$2 WHERE id=$1 AND state='waiting' RETURNING id,owner_id,tries)
    INSERT INTO alerts(owner_id,kind,ref) SELECT owner_id,'callMissed',id::text||':'||tries FROM c RETURNING id`,[b.id,u.id])).length,409)
  }else if(b.action==='close'){
   need(u.role==='admin');need(uuid.test(b.id)&&text(b.note),400)
   need((await query("UPDATE call_requests SET state='closed',ended_at=now(),handled_by=$2,team_note=$3 WHERE id=$1 AND state='waiting' RETURNING id",[b.id,u.id,b.note?.trim()||null])).length,409)
  }else need(false,400)
  res.json({ok:true})
 })
}
