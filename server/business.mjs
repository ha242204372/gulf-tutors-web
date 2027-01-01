const requireOk=(ok,status=403)=>{if(!ok)throw Object.assign(Error(),{status})}
const queryText=v=>typeof v==='string'&&v.trim().length>=5&&v.length<=800
export function business(app,db){
 const rows=async(sql,args)=>(await db.query(sql,args)).rows
 app.get('/api/business',async(req,res)=>{
  requireOk(req.user?.role==='admin')
  const {currency,mode}=req.query
  requireOk(['SAR','AED'].includes(currency)&&['live','test'].includes(mode),400)
  const args=[currency,mode]
  const [rate]=await rows('SELECT id,rate FROM fee_history ORDER BY id DESC LIMIT 1')
  const [audience]=await rows(`SELECT count(*)::int families,(SELECT count(*)::int FROM learners) students,
   count(*) FILTER(WHERE EXISTS(SELECT FROM assessment_bookings b WHERE b.account_id=a.id AND b.cancelled_at IS NULL))::int booked,
   count(*) FILTER(WHERE EXISTS(SELECT FROM package_orders o WHERE o.account_id=a.id AND o.status IN ('paid','refunded') AND o.currency=$1 AND o.environment=$2))::int buyers
   FROM accounts a WHERE role='parent'`,args)
  const months=await rows(`WITH months AS (SELECT generate_series(date_trunc('month',now() AT TIME ZONE 'UTC')-interval '5 months',date_trunc('month',now() AT TIME ZONE 'UTC'),interval '1 month') m)
   SELECT to_char(m,'YYYY-MM') AS month,
    (SELECT count(*) FROM accounts WHERE role='parent' AND date_trunc('month',created_at AT TIME ZONE 'UTC')=m)::int families,
    (SELECT count(*) FROM learners WHERE date_trunc('month',created_at AT TIME ZONE 'UTC')=m)::int students,
    count(o.id)::int orders,coalesce(sum(o.amount_minor),0) gross,
    coalesce(sum(coalesce(f.commission,0)+round(greatest(0,o.amount_minor-coalesce(f.gross,0)-(SELECT coalesce(sum(amount_minor),0) FROM refunds WHERE package_order=o.id AND status='succeeded'))*o.fee_pct/100)),0) projected,
    (SELECT coalesce(sum(r.amount_minor),0) FROM refunds r WHERE r.package_order IS NOT NULL AND r.status='succeeded' AND r.currency=$1 AND r.environment=$2 AND date_trunc('month',r.finished_at AT TIME ZONE 'UTC')=m) refunded
   FROM months LEFT JOIN package_orders o ON date_trunc('month',o.paid_at AT TIME ZONE 'UTC')=m AND o.status IN ('paid','refunded') AND o.currency=$1 AND o.environment=$2
   LEFT JOIN LATERAL (SELECT sum(gross) gross,sum(commission) commission FROM lesson_funds WHERE order_id=o.id AND state NOT IN ('cancelled','refund_pending','refunded')) f ON true
   GROUP BY m ORDER BY m`,args)
  const balances=await rows(`SELECT e.state,count(*)::int lessons,sum(e.amount_minor) amount,
    sum(floor(o.amount_minor::numeric/o.lesson_count)-e.amount_minor) spread
    FROM tutor_earnings e JOIN assessment_bookings b ON b.id=e.booking_id JOIN package_orders o ON o.id=b.order_id
    WHERE o.currency=$1 AND o.environment=$2 GROUP BY e.state ORDER BY e.state`,args)
  const tiers=await rows('SELECT code,rate FROM commission_tiers ORDER BY rate DESC')
  const tutors=await rows(`SELECT id,full_name,commission_tier AS tier,commission_rate AS own,coalesce(tutor_fee(teacher_account),$1) AS rate
   FROM tutors WHERE teacher_account IS NOT NULL AND is_active ORDER BY full_name`,[rate.rate])
  res.json({rate,audience,months,balances,tiers,tutors})
 })
 // A tutor sees the rate that applies to their next lesson.
 app.get('/api/commission',async(req,res)=>{
  requireOk(req.user?.role==='tutor')
  const [mine]=await rows('SELECT coalesce(tutor_fee($1),(SELECT rate FROM fee_history ORDER BY id DESC LIMIT 1)) AS rate',[req.user.id])
  res.json(mine)
 })
 // The checks an admin has made on a tutor. Families see the ticked ones on the tutor's page.
 app.post('/api/tutor-checks',async(req,res)=>{
  requireOk(req.user?.role==='admin')
  const {application,kinds}=req.body
  requireOk(Array.isArray(kinds)&&kinds.length<=4&&kinds.every(k=>['identity','degree','audit','demo'].includes(k))&&typeof application==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(application),400)
  requireOk((await rows("SELECT id FROM tutor_applications WHERE id=$1 AND status='accepted'",[application])).length,409)
  await rows(`WITH gone AS (DELETE FROM tutor_checks WHERE application_id=$1 AND kind IN ('identity','degree','audit','demo') AND kind<>ALL($2::text[]))
   INSERT INTO tutor_checks(application_id,kind,checked_by) SELECT $1,k,$3 FROM unnest($2::text[]) k ON CONFLICT DO NOTHING`,[application,kinds,req.user.id])
  await rows("INSERT INTO review_log(admin_id,entity,item,status) VALUES($1,'tutor_applications',$2,$3)",[req.user.id,application,'checks: '+(kinds.join(', ')||'none')])
  res.json({ok:true})
 })
 // An application sent without signing in has no account. An admin connects the tutor account with the same email,
 // after checking with the applicant: anyone can sign up with an email that is not theirs.
 app.post('/api/tutor-link',async(req,res)=>{
  requireOk(req.user?.role==='admin')
  const {application}=req.body
  requireOk(typeof application==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(application),400)
  // Setting the status again tells an accepted tutor about the open requests that match, as an acceptance does.
  requireOk((await rows(`WITH changed AS (UPDATE tutor_applications t SET account_id=a.id,status=t.status FROM accounts a
    WHERE t.id=$1 AND t.account_id IS NULL AND t.status<>'rejected' AND a.email=lower(trim(t.email)) AND a.role='tutor' AND a.disabled_at IS NULL RETURNING t.id)
   INSERT INTO review_log(admin_id,entity,item,status) SELECT $2,'tutor_applications',id,'account connected' FROM changed RETURNING id`,[application,req.user.id])).length,409)
  res.json({ok:true})
 })
 app.post('/api/commission',async(req,res)=>{
  requireOk(req.user?.role==='admin')
  const {rate,version,tier,tutor}=req.body
  const valid=typeof rate==='number'&&rate>=0&&rate<=99&&+rate.toFixed(2)===rate
  if(tutor!==undefined){
   // A tutor's own rate wins over the tier. Both empty means the standard rate.
   requireOk(typeof tutor==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(tutor)&&(rate===null||valid)&&[null,'proven','top'].includes(tier),400)
   requireOk((await rows(`WITH changed AS (UPDATE tutors SET commission_tier=$2,commission_rate=$3 WHERE id=$1 AND teacher_account IS NOT NULL RETURNING id)
    INSERT INTO review_log(admin_id,entity,item,status) SELECT $4,'tutors',id,'commission: '||coalesce($2,'standard')||coalesce(' '||$3::numeric||'%','') FROM changed RETURNING id`,[tutor,tier,rate,req.user.id])).length,404)
   return res.json({ok:true})
  }
  requireOk(valid,400)
  if(tier!==undefined){
   requireOk((await rows('UPDATE commission_tiers SET rate=$2,updated_by=$3,updated_at=now() WHERE code=$1 RETURNING code',[tier,rate,req.user.id])).length,400)
   return res.json({ok:true})
  }
  const c=await db.connect()
  try{
   await c.query('BEGIN')
   await c.query('LOCK TABLE fee_history IN SHARE ROW EXCLUSIVE MODE')
   requireOk((await c.query('INSERT INTO fee_history(rate,actor) SELECT $1,$2 WHERE $3::bigint=(SELECT max(id) FROM fee_history)',[rate,req.user.id,version])).rowCount,409)
   await c.query('COMMIT')
   res.json({ok:true})
  }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
 })
 app.get('/api/support',async(req,res)=>{
  requireOk(req.user,401)
  const admin=req.user.role==='admin'
  const tickets=await rows(`SELECT s.id,s.body,s.reply,s.state,s.created_at,s.order_id,o.currency,coalesce(r.amount_minor,CASE WHEN s.state='open' THEN unused_minor(o.id) ELSE o.amount_minor END) amount_minor,o.environment,r.status refund_status
   FROM support_cases s LEFT JOIN package_orders o ON o.id=s.order_id LEFT JOIN refunds r ON r.case_id=s.id WHERE s.owner_id=$1 OR $2
   ORDER BY (s.state='open') DESC,s.created_at DESC`,[req.user.id,admin])
  const eligible=await rows(`SELECT o.id,unused_minor(o.id) amount_minor,o.currency,o.environment FROM package_orders o
   WHERE account_id=$1 AND status='paid' AND unused_minor(o.id)>0
    AND NOT EXISTS(SELECT FROM support_cases WHERE order_id=o.id AND state='open')`,[req.user.id])
  res.json({tickets,eligible})
 })
 app.post('/api/support',async(req,res)=>{
  requireOk(req.user,401)
  const {body,order,id,state}=req.body
  requireOk(queryText(body),400)
  const c=await db.connect()
  let refund
  try{
   await c.query('BEGIN')
   if(req.user.role==='admin'){
    requireOk(['approved','declined','resolved'].includes(state),400)
    const result=await c.query(`UPDATE support_cases SET reply=$1,state=$2,agent=$3,decided_at=now()
      WHERE id=$4 AND state='open' AND (order_id IS NULL)=($2='resolved') RETURNING owner_id,order_id,body AS request`,[body.trim(),state,req.user.id,id])
    requireOk(result.rowCount,409)
    if(state==='approved'){
     // Locking the order first keeps a booking made at the same moment out of the refund.
     const orderId=result.rows[0].order_id
     await c.query('SELECT FROM package_orders WHERE id=$1 FOR UPDATE',[orderId])
     refund=(await c.query(`INSERT INTO refunds(package_order,case_id,environment,currency,amount_minor,reason,created_by)
      SELECT id,$2,environment,currency,unused_minor(id),$3,$4 FROM package_orders WHERE id=$1 AND unused_minor(id)>0 RETURNING id`,[orderId,id,result.rows[0].request,req.user.id])).rows[0]?.id
     requireOk(refund,409)
     await c.query('UPDATE package_orders SET credits_closed_at=coalesce(credits_closed_at,now()) WHERE id=$1',[orderId])
    }
    await c.query("INSERT INTO alerts(owner_id,kind) VALUES($1,'support')",[result.rows[0].owner_id])
   }else{
    if(order){
     requireOk((await c.query("SELECT FROM package_orders WHERE id=$1 AND account_id=$2 AND status='paid' FOR UPDATE",[order,req.user.id])).rowCount)
     requireOk((await c.query('SELECT unused_minor($1) n',[order])).rows[0].n>0,409)
    }
    await c.query('INSERT INTO support_cases(owner_id,order_id,body) VALUES($1,$2,$3)',[req.user.id,order||null,body.trim()])
    await c.query("INSERT INTO alerts(owner_id,kind) SELECT id,'support' FROM accounts WHERE role='admin'")
   }
   await c.query('COMMIT')
   if(refund)app.locals.sendRefund?.(refund)
   res.json({ok:true})
  }catch(e){await c.query('ROLLBACK');if(e.code==='23505')e.status=409;throw e}finally{c.release()}
 })
}

