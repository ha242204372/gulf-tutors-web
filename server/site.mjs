const PALETTES=['coral','lime','orange','gold','lavender','rose','sky']
function requireOk(ok,status){if(!ok)throw Object.assign(Error('Request refused'),{status})}
/** Site-wide choices. Everyone reads them; only an admin changes them. */
export function site(app,db){
 app.get('/api/site',async(_req,res)=>{
  res.set('Cache-Control','no-store')
  res.json({palette:(await db.query('SELECT palette FROM site_settings')).rows[0]?.palette||'coral'})
 })
 app.post('/api/site',async(req,res)=>{
  requireOk(req.user?.role==='admin',403)
  const {palette}=req.body
  requireOk(PALETTES.includes(palette),400)
  await db.query('INSERT INTO site_settings(palette,updated_by) VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET palette=excluded.palette,updated_by=excluded.updated_by,updated_at=now()',[palette,req.user.id])
  res.json({palette})
 })
}
