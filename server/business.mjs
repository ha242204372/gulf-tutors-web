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
   count(*) FILTER(WHERE EXISTS(SELECT FROM package_orders o WHERE o.account_id=a.id AND o.status='paid' AND o.currency=$1 AND o.environment=$2))::int buyers
   FROM accounts a WHERE role='parent'`,args)
  const months=await rows(`WITH months AS (SELECT generate_series(date_trunc('month',now() AT TIME ZONE 'UTC')-interval '5 months',date_trunc('month',now() AT TIME ZONE 'UTC'),interval '1 month') m)
   SELECT to_char(m,'YYYY-MM') AS month,
    (SELECT count(*) FROM accounts WHERE role='parent' AND date_trunc('month',created_at AT TIME ZONE 'UTC')=m)::int families,
    (SELECT count(*) FROM learners WHERE date_trunc('month',created_at AT TIME ZONE 'UTC')=m)::int students,
    count(o.id)::int orders,coalesce(sum(o.amount_minor),0) gross,
    coalesce(sum(round(o.amount_minor*o.fee_pct/100)),0) projected
   FROM months LEFT JOIN package_orders o ON date_trunc('month',o.paid_at AT TIME ZONE 'UTC')=m AND o.status='paid' AND o.currency=$1 AND o.environment=$2
   GROUP BY m ORDER BY m`,args)
  const balances=await rows(`SELECT e.state,count(*)::int lessons,sum(e.amount_minor) amount,
    sum(floor(o.amount_minor::numeric/o.lesson_count)-e.amount_minor) spread
    FROM tutor_earnings e JOIN assessment_bookings b ON b.id=e.booking_id JOIN package_orders o ON o.id=b.order_id
    WHERE o.currency=$1 AND o.environment=$2 GROUP BY e.state ORDER BY e.state`,args)
  res.json({rate,audience,months,balances})
 })
 app.post('/api/commission',async(req,res)=>{
  requireOk(req.user?.role==='admin')
  const {rate,version}=req.body
  requireOk(typeof rate==='number'&&rate>=0&&rate<=99&&+rate.toFixed(2)===rate,400)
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
  const tickets=await rows(`SELECT s.id,s.body,s.reply,s.state,s.created_at,s.order_id,o.currency,o.amount_minor,o.environment
   FROM support_cases s LEFT JOIN package_orders o ON o.id=s.order_id WHERE s.owner_id=$1 OR $2
   ORDER BY (s.state='open') DESC,s.created_at DESC`,[req.user.id,admin])
  const eligible=await rows(`SELECT o.id,o.amount_minor,o.currency,o.environment FROM package_orders o
   WHERE account_id=$1 AND status='paid' AND NOT EXISTS(SELECT FROM assessment_bookings WHERE order_id=o.id AND cancelled_at IS NULL)
    AND NOT EXISTS(SELECT FROM support_cases WHERE order_id=o.id AND state IN ('open','approved'))`,[req.user.id])
  res.json({tickets,eligible})
 })
 app.post('/api/support',async(req,res)=>{
  requireOk(req.user,401)
  const {body,order,id,state}=req.body
  requireOk(queryText(body),400)
  const c=await db.connect()
  try{
   await c.query('BEGIN')
   if(req.user.role==='admin'){
    requireOk(['approved','declined','resolved'].includes(state),400)
    const result=await c.query(`UPDATE support_cases SET reply=$1,state=$2,agent=$3,decided_at=now()
      WHERE id=$4 AND state='open' AND (order_id IS NULL)=($2='resolved') RETURNING owner_id`,[body.trim(),state,req.user.id,id])
    requireOk(result.rowCount,409)
    await c.query("INSERT INTO alerts(owner_id,kind) VALUES($1,'support')",[result.rows[0].owner_id])
   }else{
    if(order){
     requireOk((await c.query("SELECT FROM package_orders WHERE id=$1 AND account_id=$2 AND status='paid' FOR UPDATE",[order,req.user.id])).rowCount)
     requireOk(!(await c.query('SELECT FROM assessment_bookings WHERE order_id=$1 AND cancelled_at IS NULL',[order])).rowCount,409)
    }
    await c.query('INSERT INTO support_cases(owner_id,order_id,body) VALUES($1,$2,$3)',[req.user.id,order||null,body.trim()])
    await c.query("INSERT INTO alerts(owner_id,kind) SELECT id,'support' FROM accounts WHERE role='admin'")
   }
   await c.query('COMMIT');res.json({ok:true})
  }catch(e){await c.query('ROLLBACK');if(e.code==='23505')e.status=409;throw e}finally{c.release()}
 })
}

