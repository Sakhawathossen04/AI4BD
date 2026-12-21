// Stable course IDs identify a cohort. Enrolments point to immutable releases.
import { cfg, check, token, hash, notify } from './db.mjs'
import { allowed, milestones } from './catalog.mjs'

export const manages = role => allowed(role, 'director')
export const teaches = (course, user, role) => manages(role) || course.instructor === user
export const active = e => e && !e.removed && (!e.expires || Date.now() < e.expires)
export const courseId = (cohort,track) => hash(cohort+'|'+track).slice(0,20)
export const joinId = (email,cid) => hash(email+'|'+cid)
export const labStages = ['Data & permissions','Baseline','Experiment','Report']
export const ready = s => s.total > 0 && s.finished === s.total && s.approved === s.stages.length
export const site = () => cfg.site || (process.env.VERCEL_URL ? 'https://'+process.env.VERCEL_URL : 'http://localhost:'+(process.env.PORT||3000))
export const notice = (db,email,subject,msg,path='/dashboard') =>
  notify(db,email,'AI4BD · '+subject,msg+'\n\n'+site()+path)
const guides = [
  'Write one testable question. List permitted inputs and prohibited uses. Confirm permissions with your mentor before accessing project data. Record a short protocol with the outcome you will measure.',
  'Run the agreed baseline in a clean environment. Record dependency versions, the dataset revision, split, command, seed and metric. Ask a peer to follow your notes and compare the result.',
  'Choose a single change and state the expected effect. Keep the baseline split and evaluation fixed. Log actual results, including negative outcomes, and describe uncertainty or possible confounders.',
  'Summarise the question, methods, results and limitations. Include setup instructions, a reproducible command and a list of outstanding issues. Check that the repository contains no secrets or restricted data.'
]
export function starter(cohort, track) {
  const id = courseId(cohort.id, track.id)
  const stages = track.id==='research-internship' ? labStages :
    track.lab ? ['Proposal','Baseline','Experiment','Report'] :
      ['Proposal','Prototype','Evaluation','Final demonstration']
  const lessons = track.modules.split('|').map((title,i)=>({
    id:token(6), title, section:'Unit '+(i+1), required:true,
    body:track.id==='research-internship'?guides[i] :
      title+'. '+track.summary+' Write a short learning log. Record what you tried, one result and a limitation. Relate your findings to the final deliverable. '+track.outcome,
    resource:'',stage:stages[i] || ''
  }))
  return {id,cohort:cohort.id,track:track.id,title:track.title+' · '+cohort.title,summary:track.summary,
    instructor:'',mode:'admission',days:0,capacity:cohort.capacity,stages,lessons,
    version:0,revision:0,published:'',closed:false}
}
export async function publish(db,c,user) {
  check(c.lessons.some(l=>l.required),'Include a required lesson.')
  const version = c.version+1
  const id = c.id+'-'+version
  await db.set('release',id,{title:c.title,summary:c.summary,bnSummary:c.bnSummary,lessons:c.lessons,stages:c.stages,
    version,by:user,publishedAt:Date.now()},c.id)
  const next={...c,version,published:id,revision:c.revision+1,lastRelease:c.revision+1}
  await db.set('course',c.id,next)
  return next
}
export async function enrol(db,course,email,name,extra={}) {
  const id=joinId(email,course.id)
  const existing=await db.get('enrol',id)
  if(existing) return existing
  check(course.published,'No published curriculum.',409)
  const now=Date.now()
  const record={cid:course.id,release:course.published,name,started:now,activity:now,
    expires:course.days?now+course.days*86400000:0,done:[],...extra}
  await db.set('enrol',id,record,email)
  await db.log(email,'enrolled',id)
  return {id,owner:email,...record}
}
export async function admit(db,cat,a) {
  const id=courseId(a.cohort,a.offer)
  let c=await db.get('course',id)
  if(!c){
    const track=cat.tracks.find(t=>t.id===a.offer)
    check(track,'Programme unavailable.',409)
    c=starter(cat.cohorts.find(k=>k.id===a.cohort)||{id:a.cohort,title:a.title},track)
    c=await publish(db,c,'AI4BD starter curriculum')
  }
  // Draft-only cohorts stay usable for project work until the director publishes.
  if(!c.published) return null
  const entry=await enrol(db,c,a.owner,a.name,{app:a.id,reference:a.reference})
  await db.set('learningLink',a.id,{enrol:entry.id},a.owner)
  return entry
}
export async function project(db,a) {
  const link=await db.get('learningLink',a.id)
  if(!link) return {stages:milestones,writable:true}
  const entry=await db.get('enrol',link.enrol)
  const release=await db.get('release',entry.release)
  return {stages:release.stages,entry,writable:active(entry)}
}
export async function progress(db,e) {
  const [release,attempts,work,certificate] = await Promise.all([
    db.get('release',e.release),db.list('attempt',e.id),
    e.app?db.list('milestone',e.owner):[],db.get('credential',e.id)
  ])
  const stages=release.stages
  const evidence=work.filter(w=>w.app===e.app && stages.includes(w.stage))
  const approved=evidence.filter(w=>w.status==='Approved').length
  const lessons=release.lessons.map(l=>{
    const history=attempts.filter(t=>t.lesson===l.id).sort((a,b)=>b.number-a.number)
    const passed=!l.quiz || history.some(t=>t.state==='Passed')
    return {...l,history,completed:e.done.includes(l.id)&&passed,passed}
  })
  const required=lessons.filter(l=>l.required)
  const finished=required.filter(l=>l.completed).length
  return {release,lessons,approved,stages,evidence,finished,total:required.length,
    percent: Math.floor(100*finished/Math.max(1,required.length)),certificate,
    next:required.find(l=>!l.completed)||lessons[0]}
}
export async function entrances(db,user,role) {
  const director=manages(role)
  const [courses,orgs]=await Promise.all([db.list('course'),db.list('company',user)])
  return {director, teaching:director||role==="instructor"||courses.some(c=>c.instructor===user), business:orgs.some(o=>!o.disabled)}
}
export function csvCell(v) {
  let s=String(v??'')
  if(/^\s*[+\-=@]/.test(s))s="'"+s
  return '"'+s.replaceAll('"','""')+'"'
}
export async function orgReport(db,org) {
  const seats=await db.list('seat',org.id)
  return Promise.all(seats.map(async seat=>{
    if(seat.status!=='Joined')return seat
    const e=await db.get('enrol',seat.enrol)
    if(!e||e.org!==org.id||e.removed)return {...seat,status:'Removed'}
    const s=await progress(db,e)
    return {...seat,status:active(e)?(ready(s)?'Completed':'Active'):'Expired',
      expires:e.expires,percent:s.percent,finished:s.finished,total:s.total,
      certificate:e.share && s.certificate?.valid?s.certificate:null}
  }))
}
export async function getOrg(db,id,user) {
  const org=await db.get('company',id)
  check(org && org.owner===user && !org.disabled,'Organisation unavailable.',403)
  return org
}
export const canTeachCourse = async (db,id,user,role)=>{
  const c=await db.get('course',id)
  check(c && teaches(c,user,role),'Teaching access required.',403)
  return c
}
export const countSeats=async(db,org)=>(await db.list('seat',org.id)).filter(s=>s.status!=='Removed').length
export const available = c => !!c?.published && !c.closed
export const courseMembers=async(db,cid)=>(await db.list('enrol')).filter(e=>e.cid===cid&&!e.removed)
export const shortCode=()=>token(10)

