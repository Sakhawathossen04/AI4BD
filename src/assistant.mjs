import { check, write, HTTPError } from './db.mjs'
import { roleFor } from './catalog.mjs'
import { active, canTeachCourse } from './learning.mjs'

const env=process.env
export const assistantEnabled=Boolean(env.AI4BD_AI_KEY && env.AI4BD_AI_MODEL && /^https:\/\//.test(env.AI4BD_AI_ENDPOINT||''))

// No student records, saved grades, answer keys or submissions are fetched for the model.
export async function assist(d,{user,val,quota}){
  check(user,'Sign in to continue.',401)
  check(assistantEnabled,'The optional assistant is disabled.',503)
  check(d.consent==='yes','Confirm the sharing notice.')
  const context=await write(async db=>{
    let instructions
    if(d.action==='assist.lesson'){
      const e=await db.get('enrol',val('eid'))
      check(active(e)&&e.owner===user,'No lesson access.',403)
      const release=await db.get('release',e.release)
      const lesson=release.lessons.find(l=>l.id===d.lesson)
      check(lesson,'Lesson not found.',404)
      instructions='Give a short explanation using this lesson. Ask a guiding question. Do not solve graded work. If the lesson does not cover the question, say so.\n'+lesson.body
    }else{
      await canTeachCourse(db,val('cid'),user,await roleFor(db,user))
      instructions=d.kind==='question'?'Draft one original quiz question, four options, an answer and explanation for a teacher to review.':'Draft a short lesson with an objective, example, exercise and reflection prompt. Mark unsupported claims for review.'
    }
    await quota(db,'assistant:'+user,12,3600000)
    return instructions
  })
  const prompt=val('prompt',600)
  let result
  try {
    const res=await fetch(env.AI4BD_AI_ENDPOINT,{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(16000),
      headers:{'content-type':'application/json',Authorization:'Bearer '+env.AI4BD_AI_KEY},
      body:JSON.stringify({model:env.AI4BD_AI_MODEL,messages:[
        {role:'system',content:'You are an AI4BD learning assistant. Reply in the language of the user. Use plain text. '+context},
        {role:'user',content:prompt}],max_tokens:650})
    })
    if(res.ok)result=(await res.json()).choices?.[0]?.message?.content
  }catch{}
  if(typeof result!=='string'||!result.trim()) throw new HTTPError('Assistant unavailable. Try again later.',502)
  return {ok:true,message:'AI draft · Check before use.\n\n'+result.slice(0,5500)}
}
