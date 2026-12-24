const requireValue=(ok,status=403)=>{if(!ok)throw Object.assign(Error(),{status})}
export function gateway(app,db,transport=fetch){
 const secret=process.env.MOYASAR_SECRET_KEY
 const origin=process.env.PUBLIC_ORIGIN
 const mode=secret?.startsWith('sk_live_')?'live':'test'
 if(app.locals)app.locals.paymentMode=mode
 const enabled=Boolean(/^https:\/\/[a-z0-9.-]+$/i.test(origin||'')&&(secret?.startsWith('sk_test_')||(mode==='live'&&process.env.ENABLE_LIVE_PAYMENTS==='true')))
 const currencies=(process.env.MOYASAR_CURRENCIES||'SAR').split(',').filter(x=>['SAR','AED'].includes(x))
 async function invoice(id,body){
  const r=await transport('https://api.moyasar.com/v1/invoices'+(id?'/'+encodeURIComponent(id):''),{
   method:body?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(secret+':').toString('base64'),'Content-Type':'application/json'},
   body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000),redirect:'error'})
  if(!r.ok)throw Object.assign(Error(),{status:502,definite:[400,401,403,422].includes(r.status)})
  return r.json()
 }
 if(app.locals)app.locals.courseGateway={enabled,mode,currencies,invoice,origin}
 async function verify(row){
  requireValue(enabled&&row?.invoice_id&&mode===row.environment)
  if(row.status==='paid')return 'paid'
  const v=await invoice(row.invoice_id)
  requireValue(v.id===row.invoice_id&&v.currency===row.currency&&Number(v.amount)===row.amount_minor&&(!v.metadata?.order||v.metadata.order===row.id),409)
  if(v.status==='paid'){
   await db.query(`WITH changed AS (
    UPDATE package_orders SET status='paid',paid_at=now() WHERE id=$1 AND status='open' RETURNING *
   ) INSERT INTO package_receipts(order_id,amount_minor,currency,package_name)
    SELECT c.id,c.amount_minor,c.currency,coalesce(c.agreed_label,p.name_en) FROM changed c LEFT JOIN packages p ON p.id=c.package_id ON CONFLICT DO NOTHING`,[row.id])
  }else if(['expired','canceled'].includes(v.status))await db.query("UPDATE package_orders SET status=$1 WHERE id=$2 AND status='open'",[v.status,row.id])
  return (await db.query('SELECT status FROM package_orders WHERE id=$1',[row.id])).rows[0].status
 }
 app.post('/api/checkout',async(req,res)=>{
  requireValue(req.user?.role==='parent');requireValue(enabled,503)
  const {id,currency,offerId}=req.body
  requireValue(Boolean(id)!==Boolean(offerId),400)
  requireValue(currencies.includes(currency),400)
  const {rows:[row]}=offerId?await db.query(`INSERT INTO package_orders(account_id,offer_id,amount_minor,currency,environment,lesson_count,agreed_label)
    SELECT owner_id,id,amount*100,currency,$4,sessions,full_name||' · '||subject||' · '||curriculum||' · '||grade
    FROM matched_plans WHERE owner_id=$1 AND currency=$2 AND id=$3 AND ready
    ON CONFLICT DO NOTHING RETURNING *`,[req.user.id,currency,offerId,mode]):await db.query(`INSERT INTO package_orders(account_id,package_id,amount_minor,currency,environment,lesson_count)
    SELECT $1,id,((CASE WHEN $2='SAR' THEN price_sar ELSE price_aed END)*100)::int,$2,$4,sessions_per_month FROM packages WHERE id=$3 AND sessions_per_month IS NOT NULL
    ON CONFLICT DO NOTHING RETURNING *`,[req.user.id,currency,id,mode])
  requireValue(row,409)
  try{
   const url=origin+'/#dashboard/orders'
   const v=await invoice(null,{amount:row.amount_minor,currency,description:'Vizprolms learning package '+row.id,metadata:{order:row.id},success_url:url,back_url:url,callback_url:origin+'/api/moyasar/callback/'+row.id})
   requireValue(v.id&&/^https:\/\/([\w-]+\.)*moyasar\.com\//i.test(v.url),502)
   await db.query("UPDATE package_orders SET invoice_id=$1,checkout_url=$2,status='open' WHERE id=$3",[v.id,v.url,row.id])
   res.json({url:v.url})
  }catch(e){
   if(e.definite)await db.query("UPDATE package_orders SET status='failed' WHERE id=$1 AND status='creating'",[row.id])
   throw e
  }
 })
 app.post('/api/verify',async(req,res)=>{
  requireValue(req.user)
  const {rows:[row]}=await db.query('SELECT * FROM package_orders WHERE id=$1 AND (account_id=$2 OR $3)',[req.body.id,req.user.id,req.user.role==='admin'])
  res.json({status:await verify(row)})
 })
 app.post('/api/moyasar/callback/:id',async(req,res)=>{
  const {rows:[row]}=await db.query("SELECT * FROM package_orders WHERE id=$1",[req.params.id])
  await verify(row)
  res.sendStatus(200)
 })
 return {enabled,mode,currencies}
}
