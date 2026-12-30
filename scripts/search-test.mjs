// Tests what the site search finds. Needs no database: it loads the site's own modules through Vite.
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,ws:false},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}})
try{
 const {buildIndex,search}=await vite.ssrLoadModule('/src/lib/search.ts')
 const {tutorEntries,visibleTutors}=await vite.ssrLoadModule('/src/lib/tutorSearch.ts')
 const {sampleTutors}=await vite.ssrLoadModule('/src/data/sampleTutors.ts')
 const {messages}=await vite.ssrLoadModule('/src/i18n/messages.ts')
 const find=(published,language,query)=>search(buildIndex(tutorEntries(visibleTutors(published),language)),query)
 const ids=hits=>hits.map(h=>h.id).sort()
 const teaching=subject=>sampleTutors.filter(t=>t.subjects.includes(subject)).map(t=>'tutor-'+t.id).sort()

 // The live site had no published tutor, showed sample cards, and answered "No results" for "maths".
 for(const language of ['en','ar'])for(const query of ['maths','Math','mathematics','رياضيات','الرياضيات']){
  // Tutors of the subject come first. An IB chemistry tutor also matches "IB Maths & Sciences", below them.
  assert.deepEqual(ids(find([],language,query).slice(0,teaching('maths').length)),teaching('maths'),language+' '+query)
 }
 for(const subject of new Set(sampleTutors.flatMap(t=>t.subjects)))for(const language of ['en','ar'])for(const l of ['en','ar']){
  const own=teaching(subject)
  assert.deepEqual(ids(find([],language,messages[l].subjects[subject]).slice(0,own.length)),own,`${language}: ${messages[l].subjects[subject]}`)
 }
 console.log('PASS every subject finds the sample tutors while no tutor is published, in both languages')

 for(const hit of find([],'en','maths')){assert.equal(hit.href,'#'+hit.id);assert.equal(hit.target,hit.id)}
 assert.equal(find([],'en','omar maths')[0].id,'tutor-omar-elsayed')
 console.log('PASS a result opens the card of that tutor')

 const real={...sampleTutors[0],id:'huda-salem',sample:false,preview:false,name:{en:'Huda Salem',ar:'هدى سالم'}}
 assert.deepEqual(ids(find([real],'en','maths')),['tutor-huda-salem']);assert.deepEqual(find([real],'en','omar'),[])
 console.log('PASS samples leave the search once a real tutor is published')
}finally{await vite.close()}
