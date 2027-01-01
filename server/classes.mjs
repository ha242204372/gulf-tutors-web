// Every class of the signed-in user that is near: private lessons and group courses in one list.
// The home page and the Lessons page read it, so both show the same next step.
import {loadEnv} from '../scripts/load-env.mjs'
loadEnv()
loadEnv('.env.media.local')
const need=(ok,status=403)=>{if(!ok)throw Object.assign(Error(),{status})}
// How long before the lesson time the room opens. Default 10 minutes; set JOIN_EARLY_MINUTES to change it (0 to 1440).
const wanted=process.env.JOIN_EARLY_MINUTES
export const earlyMinutes=wanted&&Number.isInteger(Number(wanted))?Math.min(1440,Math.max(0,Number(wanted))):10
// After this long, the side that came can say that the other side did not.
export const WAIT_MINUTES=15
export function classes(app,db){
 app.get('/api/classes',async(req,res)=>{
  const u=req.user
  need(u,401)
  res.set('Cache-Control','private, no-store')
  const admin=u.role==='admin'
  // A lesson stays in the list for a week after its time, until there is a report or someone says who did not come.
  const lessons=(await db.query(`SELECT b.id,b.intro_time AS starts_at,b.intro_time+interval '1 hour' AS ends_at,b.started_at,b.student_joined_at,b.order_id IS NOT NULL AS paid,
    b.teacher_account=$1 AS teacher,b.student_grade,b.curriculum_slug,coalesce(t.full_name,a.full_name) AS tutor,
    CASE WHEN b.account_id=$1 THEN l.nickname END AS student,CASE WHEN $2 THEN coalesce(p.display_name,p.email) END AS family
   FROM assessment_bookings b LEFT JOIN tutors t ON t.teacher_account=b.teacher_account LEFT JOIN teaching_offers o ON o.id=b.offer_id
   LEFT JOIN tutor_applications a ON a.id=o.application_id LEFT JOIN learners l ON l.id=b.learner_id LEFT JOIN accounts p ON p.id=b.account_id
   WHERE b.status='scheduled' AND b.cancelled_at IS NULL AND b.teacher_account IS NOT NULL AND b.account_id IS NOT NULL
    AND b.intro_time>now()-interval '7 days' AND b.intro_time<now()+interval '24 hours' AND (b.account_id=$1 OR b.teacher_account=$1 OR $2)
   ORDER BY b.intro_time LIMIT 100`,[u.id,admin])).rows
  const groups=(await db.query(`SELECT s.id,s.batch_id,s.starts_at,s.starts_at+s.minutes*interval '1 minute' AS ends_at,s.started_at,s.ended,c.title,c.title_ar,t.full_name AS tutor,
    t.teacher_account=$1 AS teacher,e.learner_id,l.nickname AS student
   FROM batch_sessions s JOIN course_batches b ON b.id=s.batch_id JOIN courses c ON c.id=b.course_id
   JOIN batch_instructors i ON i.batch_id=b.id JOIN tutors t ON t.id=i.tutor_id AND t.is_verified AND t.is_active
   LEFT JOIN batch_enrollments e ON e.batch_id=b.id AND e.owner_id=$1 LEFT JOIN learners l ON l.id=e.learner_id
   WHERE NOT s.ended AND s.starts_at+s.minutes*interval '1 minute'>now() AND s.starts_at<now()+interval '24 hours'
    AND (t.teacher_account=$1 OR e.member IS NOT NULL OR $2) ORDER BY s.starts_at LIMIT 100`,[u.id,admin])).rows
  const {LIVEKIT_API_KEY:key,LIVEKIT_API_SECRET:secret,LIVEKIT_URL:url}=process.env
  // `now` lets the page count from the server's clock, because a phone's own clock can be wrong.
  res.json({now:new Date(),early:earlyMinutes,wait:WAIT_MINUTES,video:!!(key&&secret&&url),
   classes:[...lessons.map(v=>({...v,kind:'one'})),...groups.map(v=>({...v,kind:'group'}))].sort((a,b)=>a.starts_at-b.starts_at)})
 })
}
