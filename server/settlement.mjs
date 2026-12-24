const check=(v,status=409)=>{if(!v)throw Object.assign(Error(),{status})}
export function settlement(db){
 let running=false
 async function tick(){
  if(running)return
  running=true
  try{await db.query('SELECT settle_lessons()')}catch{console.error('Settlement check failed. Verify migration 030.')}finally{running=false}
 }
 setInterval(tick,60000).unref()
 void tick()
}
export async function change(db,u,id,action,reason){
 const c=await db.connect()
 const sql=(s,a)=>c.query(s,a)
 try{
  await sql('BEGIN')
  const {rows:[f]}=await sql(`SELECT f.*,b.teacher_account,b.account_id,b.intro_time,o.environment,o.currency
   FROM lesson_funds f JOIN assessment_bookings b ON b.id=f.booking_id JOIN package_orders o ON o.id=f.order_id
   WHERE f.booking_id=$1 AND o.status='paid' AND f.state NOT IN ('cancelled','legacy') FOR UPDATE OF f`,[id])
  check(f)
  if(action==='disputed'){
   check(f.account_id===u.id,403)
   check(f.state!=='held'||Date.now()>=+f.intro_time)
   check(!reason||typeof reason==='string'&&reason.trim().length>=5&&reason.length<=350,400)
   check((await sql(`UPDATE lesson_funds SET state='disputed',issue=$2 WHERE booking_id=$1 AND
    (state='held' OR (state='audit' AND completed_at+interval '24 hours'>clock_timestamp()))`,[id,reason||'Lesson issue'])).rowCount)
   await sql("UPDATE tutor_earnings SET state='disputed' WHERE booking_id=$1",[id])
   await sql("INSERT INTO alerts(owner_id,kind) SELECT id,'support' FROM accounts WHERE role='admin'")
  }else if(action==='review'||action==='void'){
   check(f.state==='disputed')
   await sql("UPDATE lesson_funds SET state=$2,resolved_by=$3 WHERE booking_id=$1",[id,action==='void'?'refund_pending':f.completed_at?'audit':'held',u.id])
   await sql('UPDATE tutor_earnings SET state=$2 WHERE booking_id=$1',[id,action])
  }else if(action==='requested'){
   check(f.teacher_account===u.id,403)
   check(f.state==='released'&&f.currency==='SAR')
   const {rows}=await sql(`SELECT s.booking_id,s.tutor_minor FROM lesson_splits s JOIN tutor_earnings e USING(booking_id)
    WHERE s.tutor_id=$1 AND s.environment=$2 AND s.currency='SAR' AND e.state='review'
    ORDER BY s.booking_id FOR UPDATE OF e`,[u.id,f.environment])
   check(rows.some(r=>r.booking_id===id)&&rows.reduce((n,x)=>n+x.tutor_minor,0)>=20000)
   await sql(`WITH changed AS (UPDATE tutor_earnings SET state='requested' WHERE booking_id=ANY($1::uuid[]) RETURNING booking_id)
    INSERT INTO earning_events(booking_id,actor_id,decision) SELECT booking_id,$2,'requested' FROM changed`,[rows.map(r=>r.booking_id),u.id])
  }else{
   check(action==='approved'&&f.state==='released')
   check((await sql("UPDATE tutor_earnings SET state='approved' WHERE booking_id=$1 AND state='requested'",[id])).rowCount)
  }
  if(action!=='requested')await sql(`INSERT INTO earning_events(booking_id,actor_id,decision)
   SELECT booking_id,$2,$3 FROM tutor_earnings WHERE booking_id=$1`,[id,u.id,action])
  await sql('COMMIT')
 }catch(e){await sql('ROLLBACK');throw e}finally{c.release()}
}
