// Tests the public web server the way the live site runs it: production mode, the built pages, and demo rows in the database.
// Needs a local PostgreSQL in DATABASE_URL and a finished "npm run build".
import {spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {request} from 'node:http'
import pg from 'pg'
import {requireDatabaseUrl} from './load-env.mjs'
const u=new URL(requireDatabaseUrl())
assert(['localhost','127.0.0.1'].includes(u.hostname))
const schema='qa_web_'+randomUUID().replaceAll('-','')
const c=new pg.Client({connectionString:u.href})
await c.connect()
const SITE='https://learn.example.com',PORT='4094',WEB='4095'
let child,log=''
/** Plain http.request, because fetch follows redirects and will not send a Host or a raw path. */
const get=(path,{headers={},method='GET',port=WEB}={})=>new Promise((ok,no)=>{
 const r=request({port,host:'127.0.0.1',path,method,headers:{'x-forwarded-proto':'https',...headers}},res=>{let body='';res.on('data',d=>body+=d);res.on('end',()=>ok({status:res.statusCode,headers:res.headers,body}))})
 r.on('error',no);r.end()
})
async function start(extra={}){
 child=spawn(process.execPath,['server/index.mjs','--web'],{env:{...process.env,VIZPROLMS_PORT:PORT,WEB_PORT:WEB,NODE_ENV:'production',PUBLIC_ORIGIN:SITE,TRUST_PROXY:'1',SHOW_DEMO:'',DATABASE_URL:u.href,MOYASAR_SECRET_KEY:'',LIVEKIT_URL:'wss://demo.livekit.cloud',LIVEKIT_API_KEY:'k',LIVEKIT_API_SECRET:'s',VIZPROLMS_DEMO_EARLY:'',VIZPROLMS_TEST_HOLDS:'',...extra}})
 for(const s of [child.stdout,child.stderr])s.on('data',d=>log+=d)
 for(let i=0;i<100;i++){try{await get('/api/health');return}catch{await new Promise(r=>setTimeout(r,100))}}
 throw Error('server not started: '+log)
}
const stop=()=>new Promise(ok=>{child.once('exit',ok);child.kill()})
try{
 await c.query('CREATE SCHEMA '+schema);await c.query('SET search_path TO '+schema)
 for(const f of readdirSync('db/migrations').filter(x=>x.endsWith('.sql')).sort())await c.query(readFileSync('db/migrations/'+f,'utf8'))
 u.searchParams.set('options','-c search_path='+schema)
 await c.query(readFileSync('db/seed.sql','utf8'))
 // One real tutor, one showcase tutor, and a tutor that an admin marked as a test account. Each teaches a course.
 const admin=(await c.query("INSERT INTO accounts(email,password_hash,role) VALUES('admin@site.test','x:00','admin') RETURNING id")).rows[0].id
 const tutor=async(slug,name,email)=>{
  const a=(await c.query("INSERT INTO accounts(email,password_hash,role) VALUES($1,'x:00','tutor') RETURNING id",[email])).rows[0].id
  const p=(await c.query("INSERT INTO tutor_applications(full_name,email,whatsapp,country,gender,curricula,subjects,qualifications,years_experience,demo_availability,status,account_id) VALUES($1,$2,'+966500000000','Egypt','female','{igcse}','{maths}','BSc',5,'Evenings','accepted',$3) RETURNING id",[name,email,a])).rows[0].id
  const t=(await c.query("INSERT INTO tutors(slug,full_name,full_name_ar,origin_country,gender,languages,bio_en,monthly_price_aed,monthly_price_sar,grades,is_verified,is_active,teacher_account,application_id) VALUES($1,$2,'هدى <سالم>','Egypt','female','{Arabic}','Maths & <b>physics</b> \"tutor\".',500,500,'{g9-10}',true,true,$3,$4) RETURNING id",[slug,name,a,p])).rows[0].id
  const course=(await c.query("INSERT INTO courses(title,overview,creator,title_ar,overview_ar) VALUES($1,'Weekly practice </script>',$2,'دورة القدرات','تدريب أسبوعي') RETURNING id",[name+' course',admin])).rows[0].id
  const batch=(await c.query("INSERT INTO course_batches(course_id,capacity,price_sar,starts_at) VALUES($1,10,349,now()+interval '5 days') RETURNING id",[course])).rows[0].id
  await c.query('INSERT INTO batch_instructors VALUES($1,$2)',[batch,t])
  await c.query("INSERT INTO teaching_slots(teacher,starts_at) VALUES($1,date_trunc('hour',now())+interval '2 days')",[a])
  return a
 }
 await tutor('huda-salem','Huda Salem','huda@site.test')
 await tutor('showcase-tutor-1','Showcase Tutor 1','showcase-tutor1@example.invalid')
 const tested=await tutor('trial-tutor','Trial Tutor','trial@site.test')
 await c.query('UPDATE accounts SET test_account=true WHERE id=$1',[tested])
 await start()

 {
  const {tutors}=JSON.parse((await get('/api/tutors')).body)
  assert.deepEqual(tutors.map(t=>t.slug),['huda-salem'])
  const {rows}=JSON.parse((await get('/api/academy')).body)
  assert.deepEqual(rows.map(r=>r.full_name),['Huda Salem']);assert.equal(rows[0].title_ar,'دورة القدرات')
  assert.deepEqual([...new Set(JSON.parse((await get('/api/calendar')).body).slots.map(s=>s.slug))],['huda-salem'])
  assert.equal((await get('/tutors/showcase-tutor-1')).status,404)
  assert.ok(!/showcase|trial-tutor|ayesha/i.test((await get('/sitemap.xml')).body+(await get('/academy')).body))
  assert.equal((await c.query("SELECT count(*)::int n FROM tutors WHERE exam_highlight_en ~ '[0-9]' OR exam_highlight_ar ~ '[0-9٠-٩]'")).rows[0].n,0)
  console.log('PASS GT-01 demo tutors, courses and times are hidden in production, and samples make no result claims')
 }
 {
  const page=await get('/some/unknown/path')
  assert.equal(page.status,404);assert.match(page.body,/src="\/assets\//);assert.match(page.body,/noindex/);assert.ok(!/canonical/.test(page.body))
  const script=page.body.match(/src="(\/assets\/[^"]+)"/)[1],asset=await get(script)
  assert.equal(asset.status,200);assert.match(asset.headers['content-type'],/javascript/);assert.match(asset.headers['cache-control'],/immutable/)
  const lost=await get('/assets/old-build.js');assert.equal(lost.status,404);assert.ok(!lost.body.includes('<html'))
  assert.equal((await get('/api/nothing')).status,404)
  console.log('PASS GT-02 and GT-03 unknown addresses answer 404 with a working page')
 }
 {
  const robots=await get('/robots.txt');assert.match(robots.headers['content-type'],/text\/plain/);assert.ok(robots.body.includes('Sitemap: '+SITE+'/sitemap.xml'))
  const map=await get('/sitemap.xml');assert.match(map.headers['content-type'],/xml/)
  const all=[...map.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
  assert.ok(['/','/ar','/uae','/ar/uae','/ksa','/en/ksa','/academy','/tutors/huda-salem','/ar/tutors/huda-salem'].every(p=>all.includes(SITE+p)),all.join())
  const titles=new Map()
  for(const url of all){
   const {status,body}=await get(url.slice(SITE.length)),lang=/^\/(ar|en)(\/|$)/.exec(url.slice(SITE.length))?.[1]
   assert.equal(status,200,url)
   assert.ok(body.includes(`<link rel="canonical" href="${url}">`),url)
   for(const tag of ['og:title','og:description','og:image','og:url','twitter:card'])assert.ok(body.includes('"'+tag+'"'),url+' '+tag)
   if(lang)assert.ok(body.includes(`<html lang="${lang}"`),url)
   const title=body.match(/<title>(.*?)<\/title>/)[1];assert.ok(!titles.has(title),'same title: '+title);titles.set(title,url)
   const data=JSON.parse(body.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);assert.equal(data['@graph'][0]['@type'],'EducationalOrganization')
   if(url.endsWith('/academy'))assert.equal(data['@graph'].find(x=>x['@type']==='Course').name,url.includes('/ar/')?'دورة القدرات':'Huda Salem course')
  }
  const profile=(await get('/tutors/huda-salem')).body
  assert.ok(profile.includes('content="Maths &amp; &lt;b&gt;physics&lt;/b&gt; &quot;tutor&quot;."'))
  assert.equal((await get('/en/uae?x=1')).headers.location,'/uae?x=1');assert.equal((await get('/uae/')).headers.location,'/uae')
  for(const [from,to] of [['/ar/sa','/ksa'],['/sa','/ksa'],['/en/sa','/en/ksa'],['/uae/igcse-tutors?x=1','/igcse-tutors?x=1'],['/sa/qudurat-tutors','/qudurat-tutors'],['/ar/uae/igcse-tutors','/ar/igcse-tutors']]){const r=await get(from);assert.deepEqual([r.status,r.headers.location],[301,to],from)}
  assert.equal((await get('/sa/nothing')).status,404)
  assert.equal((await get('//evil.example/')).headers.location,'/evil.example')
  console.log('PASS GT-10 robots, sitemap, and own title, canonical, social and structured data on '+all.length+' addresses')
 }
 {
  for(const [path,port] of [['/',WEB],['/api/tutors',PORT],['/robots.txt',WEB]]){
   const {headers:h}=await get(path,{port})
   assert.equal(h['x-powered-by'],undefined);assert.equal(h['x-frame-options'],'DENY');assert.equal(h['x-content-type-options'],'nosniff')
   assert.ok(h['strict-transport-security']&&h['referrer-policy']);assert.match(h['content-security-policy'],/script-src 'self';/);assert.match(h['content-security-policy'],/wss:\/\/demo\.livekit\.cloud/)
  }
  const plain=await get('/uae?a=1',{headers:{'x-forwarded-proto':'http'}});assert.deepEqual([plain.status,plain.headers.location],[301,SITE+'/uae?a=1'])
  assert.equal((await get('/',{headers:{'x-forwarded-proto':'','cf-visitor':'{"scheme":"http"}'}})).status,301)
  assert.equal((await get('/api/health',{headers:{'x-forwarded-proto':''},port:PORT})).status,200)
  for(const path of ['/.htaccess','/%2ehtaccess','/.env','/package.json'])assert.equal((await get(path)).status,404,path)
  assert.equal((await get('/index.html')).headers.location,'/')
  console.log('PASS GT-11, GT-12 and GT-13 security headers, HTTPS redirect, hidden files')
 }
 {
  for(const id of ['1','abc'])assert.equal((await get('/api/media/'+id)).status,404)
  log=''
  await c.query('ALTER TABLE tutors RENAME TO tutors_gone');await c.query('ALTER TABLE packages RENAME TO packages_gone')
  for(const path of ['/api/tutors','/api/packages','/api/calendar']){
   const r=await get(path);assert.equal(r.status,500);assert.ok(!/relation|tutors_|column|does not exist/i.test(r.body),r.body)
  }
  await c.query('ALTER TABLE tutors_gone RENAME TO tutors');await c.query('ALTER TABLE packages_gone RENAME TO packages')
  assert.match(log,/relation "tutors" does not exist/)
  console.log('PASS GT-14 and GT-17 bad ids answer 404, and database errors stay in the server log')
 }
 await stop();await start({SHOW_DEMO:'1'})
 const demo=JSON.parse((await get('/api/tutors')).body).tutors
 assert.equal(demo.length,13);assert.ok(demo.filter(t=>t.slug!=='huda-salem').every(t=>t.is_demo))
 console.log('PASS SHOW_DEMO=1 shows demo tutors, marked as samples, on a staging server')
}finally{
 child?.kill()
 await c.query('DROP SCHEMA IF EXISTS '+schema+' CASCADE');await c.end()
}
