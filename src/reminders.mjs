import {active,ready,progress,notice} from './learning.mjs'
import {hash} from './db.mjs'

// Run inside a write transaction. Record the event once, even if delivery needs a retry.
export async function reminders(db,now=Date.now()){
  const courses=(await db.list('course')).filter(c=>c.due && Date.parse(c.due)>now && Date.parse(c.due)-now<=48*3600000)
  if(!courses.length)return 0
  const byId=new Map(courses.map(c=>[c.id,c]))
  let count=0
  for(const entry of await db.list('enrol')){
    const course=byId.get(entry.cid)
    if(!course||!active(entry))continue
    const key=hash(entry.id+'|'+course.due)
    if(await db.get('reminder',key)||ready(await progress(db,entry)))continue
    const date=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dhaka',dateStyle:'medium',timeStyle:'short'}).format(new Date(course.due))
    const mail=await notice(db,entry.owner,'Course target approaching','Your course target is '+date+' Dhaka time. Sign in to check the remaining work.','/student/'+entry.id)
    await db.set('reminder',key,{mail},entry.id)
    if(++count===25)break
  }
  return count
}
