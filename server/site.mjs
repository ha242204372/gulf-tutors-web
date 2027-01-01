const PALETTES=['coral','lime','orange','gold','lavender','rose','sky']
// Card brands and wallets that the Moyasar payment page can offer. Tabby and Tamara are not here: the checkout has no link to them.
const METHODS=['mada','visa','mastercard','amex','applepay','samsungpay','stcpay']
const NUMBERS=['cr','nelc','mohre']
function requireOk(ok,status){if(!ok)throw Object.assign(Error('Request refused'),{status})}
/** Site-wide choices. Everyone reads them; only an admin changes them. */
export function site(app,db){
 const read=async()=>{
  const {rows:[r]}=await db.query('SELECT palette,pay_methods,cr_number AS cr,nelc_number AS nelc,mohre_number AS mohre FROM site_settings')
  return {palette:r?.palette||'coral',pay:METHODS.filter(m=>r?.pay_methods.includes(m)),numbers:Object.fromEntries(NUMBERS.filter(k=>r?.[k]).map(k=>[k,r[k]]))}
 }
 app.get('/api/site',async(_req,res)=>{
  res.set('Cache-Control','no-store')
  res.json(await read())
 })
 app.post('/api/site',async(req,res)=>{
  requireOk(req.user?.role==='admin',403)
  const {palette,pay,numbers}=req.body
  if(palette!==undefined){
   requireOk(PALETTES.includes(palette),400)
   await db.query('INSERT INTO site_settings(palette,updated_by) VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET palette=excluded.palette,updated_by=excluded.updated_by,updated_at=now()',[palette,req.user.id])
  }else{
   requireOk(Array.isArray(pay)&&pay.every(m=>METHODS.includes(m))&&numbers&&typeof numbers==='object',400)
   const [cr,nelc,mohre]=NUMBERS.map(k=>{
    const v=numbers[k]??''
    requireOk(typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9 /-]{3,39}$|^$/.test(v.trim()),400)
    return v.trim()||null
   })
   await db.query(`INSERT INTO site_settings(pay_methods,cr_number,nelc_number,mohre_number,updated_by) VALUES($1,$2,$3,$4,$5)
    ON CONFLICT(id) DO UPDATE SET pay_methods=excluded.pay_methods,cr_number=excluded.cr_number,nelc_number=excluded.nelc_number,mohre_number=excluded.mohre_number,updated_by=excluded.updated_by,updated_at=now()`,[[...new Set(pay)],cr,nelc,mohre,req.user.id])
  }
  res.json(await read())
 })
}
