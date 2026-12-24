export async function interaction(req,res,db,teacher,identity,openPen){
 const {id,action,options,prompt,answer,poll,line,undo,after}=req.body
 const check=v=>{if(!v)throw Object.assign(Error(),{status:400})}
 if(action==='board'){
  if(line||undo){
   check(teacher||openPen)
   if(line)check(['navy','teal','red'].includes(line.color)&&Array.isArray(line.xy)&&line.xy.length>=4&&line.xy.length<=2000&&line.xy.length%2===0&&line.xy.every(n=>Number.isInteger(n)&&n>=0&&n<=1000))
   await db.query('INSERT INTO group_boards(session_id) VALUES($1) ON CONFLICT DO NOTHING',[id])
   if(undo)await db.query(`UPDATE group_boards SET lines=lines - (SELECT max(n)::int-1 FROM jsonb_array_elements(lines) WITH ORDINALITY AS x(l,n) WHERE l->>'by'=$2),rev=rev+1 WHERE session_id=$1 AND lines @> jsonb_build_array(jsonb_build_object('by',$2::text))`,[id,identity])
   else check((await db.query('UPDATE group_boards SET lines=lines||$2::jsonb,rev=rev+1 WHERE session_id=$1 AND jsonb_array_length(lines)<250',[id,JSON.stringify([{color:line.color,xy:line.xy,by:identity}])])).rowCount)
  }
  const b=(await db.query('SELECT * FROM group_boards WHERE session_id=$1',[id])).rows[0]||{rev:0,lines:[]}
  return res.json(b.rev===after?{rev:after}:{rev:b.rev,lines:b.lines.map(({color,xy})=>({color,xy}))})
 }
 if(action==='poll'){
  check(teacher&&typeof prompt==='string'&&prompt.trim()&&prompt.length<=240&&Array.isArray(options)&&options.length>=2&&options.length<=5&&options.every(v=>typeof v==='string'&&v.trim()&&v.length<=100))
  check((await db.query('INSERT INTO class_polls(session_id,prompt,options) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[id,prompt,JSON.stringify(options)])).rowCount)
 }
 if(action==='closePoll'){
  check(teacher)
  await db.query('UPDATE class_polls SET closed=true WHERE session_id=$1 AND id=$2',[id,poll])
 }
 if(action==='vote'){
  check(!teacher&&Number.isInteger(answer)&&answer>=0)
  check((await db.query(`WITH p AS (SELECT id FROM class_polls WHERE session_id=$1 AND id=$2 AND NOT closed AND jsonb_array_length(options)>$4 FOR UPDATE)
  INSERT INTO class_votes SELECT id,$3,$4 FROM p ON CONFLICT DO NOTHING`,[id,poll,identity,answer])).rowCount)
 }
 const [current]=(await db.query(`SELECT p.*,(SELECT answer FROM class_votes WHERE poll_id=p.id AND member=$2) mine,
 (SELECT json_agg(answer) FROM class_votes WHERE poll_id=p.id) votes FROM class_polls p WHERE session_id=$1 ORDER BY created_at DESC LIMIT 1`,[id,teacher?null:identity])).rows
 if(current){
  if(teacher||current.closed)current.results=current.options.map((_,i)=>(current.votes||[]).filter(n=>n===i).length)
  delete current.votes
 }
 return res.json({current})
}

