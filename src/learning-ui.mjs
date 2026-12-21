import {check,hash} from './db.mjs'
import {catalog} from './catalog.mjs'
import {esc,button,link,kicker,pill,when,day,dt,fields,field,hidden,select,tick,form,panel,page,empty,details,note,section} from './ui.mjs'
import {active,ready,progress,entrances,courseMembers,available,canTeachCourse,
  orgReport,getOrg,courseId,csvCell,site} from './learning.mjs'
import { slug } from './marketing-course.mjs'
import { markingGuide,casebook,local } from './course-ui.mjs'
import { assistantEnabled } from './assistant.mjs'
import QRCode from './qr/index.js'

export const learningRoute=p=>/^\/(student|teaching|business|admin\/learning|verify)(\/|$)/.test(p)||p==='/dashboard/certificates'
const certPath='/dashboard/certificates', admin='/admin/learning'
const escp=s=>'<p class="lp-copy">'+esc(s)+'</p>'
const action=(key,content,label,confirm=false)=>form('lms.'+key,content,label,confirm?'confirm':'')
const ids=obj=>Object.entries(obj).map(([k,v])=>hidden(k,v)).join('')
const cols=(...arr)=>'<div class="lp-cols">'+arr.join('')+'</div>'
const boxes=arr=>'<div class="lp-stats">'+arr.map(([label,value])=>`<div><b>${esc(value)}</b><span>${esc(label)}</span></div>`).join('')+'</div>'
const tray=body=>'<div class="lp-tray">'+body+'</div>'
const line=(left,right='')=>'<div class="lp-row"><div>'+left+'</div><div>'+right+'</div></div>'
const title=(name,body='')=>'<strong>'+esc(name)+'</strong>'+body
const meter=s=>`<div class="lp-meter"><progress max="100" value="${s.percent}" aria-label="Course progress"></progress><small>${s.finished} of ${s.total} required lessons · ${s.percent}%${s.stages.length?' · '+s.approved+'/'+s.stages.length+' milestones approved':''}</small></div>`
const tabs=(items,tab)=>'<div class="lp-tabs">'+items.map(([href,label,key])=>`<a href="${esc(href)}" ${key===tab?'aria-current="page"':''}>${esc(label)}</a>`).join('')+'</div>'
const subtabs=(url,options,tab)=>tabs(options.map(([k,t])=>[url+'?tab='+k,t,k]),tab)
const safeTab=(c,opts)=>opts.find(([k])=>k===c.params.get('tab'))?.[0]||opts[0][0]
const noRows=s=>'<p class="lp-muted">'+esc(s)+'</p>'
const room=e=>'/student/'+e.id
const courseUrl=id=>'/teaching/'+id
const teamUrl=id=>'/business/'+id
const studioLink=c=>link(courseUrl(c.id),'Open studio')
const accessTime=e=>e.expires?when(e.expires):'No expiry'
const date=(name,label,value)=>field(name,label+' · Dhaka',dt(value),'datetime-local',false)
const days=(value=0,max=3650)=>field('days','Access days'+(max===3650?' · 0 for unlimited':''),value,'number',true,'min="'+(max===3650?0:1)+'" max="'+max+'"')
const quantity=()=>field('capacity','Seats',25,'number',true,'min="1" max="10000"')
const list=async (rows,fn)=>(await Promise.all(rows.map(fn))).join('')
const status=(s,e)=>e.removed?'Removed':!active(e)?'Expired':s.certificate?.valid?'Certified':ready(s)?'Ready for approval':'In progress'
export function entryChoices(c,target){
  const l=c.l
  return `<div class="lp-choices"><strong>${l('Choose your workspace','পোর্টাল বেছে নিন')}</strong>${tabs([
    ['/student',l('Student','শিক্ষার্থী'),'/student'],['/teaching',l('Instructor','শিক্ষক'),'/teaching'],
    ['/business',l('Business customer','প্রতিষ্ঠান'),'/business'],['/admin',l('Admin','অ্যাডমিন'),'/admin']
  ],target)}<small>${l('Use your email or username. Staff and team access must be assigned by AI4BD.','ইমেইল বা ইউজারনেম ব্যবহার করুন। দায়িত্ব অনুযায়ী প্রবেশাধিকার দেওয়া হয়।')}</small></div>`
}
function layout(c,label,heading,description,body,variant=''){
  return page(heading,`<div class="lp lp-page ${variant}"><div class="wrap">
    <div class="lp-hero"><div>${kicker(label)}<h1>${esc(heading)}</h1>${escp(description)}</div><div class="lp-orbit" aria-hidden="true"><i></i><i></i><i></i></div></div>
    ${body}</div></div>`)
}
async function courseCards(c,entries){
  return '<div class="lp-grid">'+await list(entries,async e=>{
    const s=await progress(c.db,e),course=await c.db.get('course',e.cid)
    const revision=s.evidence.find(w=>w.status==='Revise')
    const feedback=revision?.comment || s.evidence.find(w=>w.comment)?.comment
    const project=s.lessons.find(x=>x.quiz?.rubric)
    const last=project?.history[0]
    const reportAction=last?.state==='Awaiting marking'?c.l('Review pending','মূল্যায়ন চলছে'):
      last?.state==='Retry'?(project.history.length>=project.quiz.limit?c.l('View feedback','মন্তব্য দেখুন'):c.l('Revise report','সংশোধন করুন')):null
    const cta=active(e)&&ready(s)?c.l('View certificate status','সনদের অবস্থা দেখুন'):active(e)&&reportAction?reportAction:!active(e)||ready(s)?'Review course':revision?'Revise submission':!s.finished&&!e.done.length?'Start learning':'Continue learning'
    const target=active(e)&&ready(s)?certPath:active(e)&&reportAction?room(e)+'/'+project.id+'#assessment':active(e)&&revision?'/workspace/'+e.reference:room(e)
    return `<article class="lp-card ${e.app?'research':''}"><div>${kicker(e.app?'Programme':'Course')}${pill(status(s,e))}</div><h2>${esc(s.release.title)}</h2>
      ${meter(s)}${escp(revision?'Feedback received · '+revision.stage:s.finished===s.total?(ready(s)?'All requirements met.':'Continue with your project.'):'Up next · '+s.next.title)}
      ${feedback?note('Mentor · '+feedback.slice(0,160)+(feedback.length>160?'…':'')):''}
      ${course.due?'<small>Target · '+when(course.due)+'</small>':''}
      ${tray(button(target,cta)+ (e.app&&target!==('/workspace/'+e.reference)?link('/workspace/'+e.reference,'Project workspace'):''))}</article>`
  })+'</div>'
}
async function student(c){
  const {user,db,l}=c
  const profile=await db.get('profile',hash(user))
  const all=await db.list('enrol',user),entries=all.filter(e=>!e.removed)
  const orgs=await db.list('company')
  const selected=c.params.get('course')
  const prior=entries.find(e=>e.cid===selected)
  if(prior)return classroom(c,prior.id)
  const seats=(await db.list('seat')).filter(s=>s.email===user&&s.status==='Invited')
  const courses=await db.list('course')
  const open=courses.filter(k=>available(k)&&k.mode==='open'&&!all.some(e=>e.cid===k.id))
  const invitations=await list(seats,async s=>{
    const org=orgs.find(o=>o.id===s.owner&&!o.disabled)
    const course=courses.find(k=>k.id===org?.cid)
    if(!org||!available(course))return ''
    const release=await db.get('release',course.published)
    return panel(org.name+' · '+release.title,
      escp('Your organisation will see your email, enrolment status and learning progress for this course. Access lasts '+Math.min(s.days,course.days||s.days)+' days.')+
      action('accept',ids({seat:s.id})+field('name','Name on certificate',profile?.name||'', 'text',true,'maxlength="90"')+
        tick('consent','I agree to enrol and share my progress with this organisation.',false,true)+
        tick('share','Allow my organisation to download my certificate.'),'Accept invitation'))
  })
  const explore=await list(selected?open.filter(x=>x.id===selected):open,async k=>{
    const r=await db.get('release',k.published)
    const left=k.capacity-await db.seatsUsed(k.id)
    return panel(r.title,escp(local(c,r,'summary'))+pill(left>0?left+l(' seats available','টি আসন খালি'):l('Full','আসন পূর্ণ'))+
      details('Syllabus · '+r.lessons.length+' lessons',r.lessons.map(x=>escp(x.section+' · '+local(c,x,'title'))).join(''))+
      (left>0?action('join',ids({cid:k.id})+field('name',l('Name on certificate','সনদে প্রদর্শিত নাম'),profile?.name||'','text',true,'maxlength="90"')+
        tick('consent',l('I agree to the course terms and storage of my progress.','কোর্সের শর্ত ও অগ্রগতি সংরক্ষণে সম্মত।'),false,true)+link('/terms',l('Course terms','কোর্সের শর্ত')),l('Enrol for free','বিনা মূল্যে ভর্তি হোন')):''))
  })
  if(selected)return layout(c,l('Student portal','শিক্ষার্থী'),l('Review enrolment','ভর্তির তথ্য'),l('Confirm your name and terms to begin.','শুরু করতে নাম ও শর্ত নিশ্চিত করুন।'),
    (explore||note(l('This course is unavailable for new enrolments.','এই কোর্সে এখন ভর্তি নেওয়া হচ্ছে না।')))+link('/learn#courses',l('All short courses','সব স্বল্পমেয়াদি কোর্স')))
  const states=await Promise.all(entries.map(e=>progress(db,e)))
  const inReview=states.flatMap(s=>s.evidence).filter(m=>m.status==='Awaiting review').length+states.flatMap(s=>s.lessons).filter(x=>x.history[0]?.state==='Awaiting marking').length
  return layout(c,'Student portal',l('My learning','আমার কোর্স'),l('Pick up your next lesson or return to a project.','পরের পাঠ খুলুন অথবা প্রকল্পের কাজ চালিয়ে যান।'),
    boxes([['Enrolled',entries.length],['Lessons complete',states.reduce((n,s)=>n+s.finished,0)],['In review',inReview],['Certificates',states.filter(s=>s.certificate?.valid).length]])+
    invitations+(entries.length?await courseCards(c,entries):explore||invitations?'':empty('Start your learning journey','Accept a course invitation, enrol below or apply for a programme.',button('/apply','View intakes')))+
    (explore?'<h2>Open courses</h2><div class="lp-grid">'+explore+'</div>':'')+
    (entries.length?tray(link('/apply','Explore programmes')):''))
}
function aiForm(keys,student=false){
  if(!assistantEnabled)return ''
  const message=student?'Your question and this lesson will go to the configured AI provider.':'Only your topic will go to the configured AI provider. Copy reviewed text into a draft to keep it.'
  return details(student?'Ask about this lesson':'AI drafting assistant',escp(message+' Do not include personal or confidential information.')+
    form(student?'assist.lesson':'assist.draft',ids(keys)+(student?'':select('kind','Draft type',[['lesson','Lesson'],['question','Quiz question']]))+
      field('prompt',student?'Question':'Topic','','area',true,'maxlength="600"')+
      tick('consent','I agree to share this text with the AI provider.',false,true),student?'Ask assistant':'Generate draft'))
}
function reportUI(c,e,s,lesson){
  const {l}=c, q=lesson.quiz, latest=lesson.history[0]
  const base=ids({eid:e.id,lesson:lesson.id})
  const missing=s.lessons.find(x=>x.id!==lesson.id&&x.required&&!x.completed)
  const intro=escp(local(c,q,'question'))+
    note(l('Pass mark '+q.pass+'% · '+q.limit+' attempts · No time limit','পাস নম্বর '+q.pass+'% · সর্বোচ্চ '+q.limit+' বার · সময়সীমা নেই'))+
    details(l('Marking guide','নম্বরের ছক'),markingGuide(c,q.rubric))
  const history=lesson.history.filter(a=>a.state!=='Started').map(a=>
    '<div class="sc-review"><strong>'+l('Attempt ','জমা ')+a.number+'</strong> '+
    pill(a.state==='Passed'?l('Passed','পাস'):a.state==='Retry'?l('Revision needed','সংশোধন প্রয়োজন'):l('Awaiting marking','মূল্যায়ন চলছে'))+
    (a.score!=null?'<h3>'+a.score+' / 100</h3>'+escp(a.comment)+details(l('Score breakdown','নম্বরের বিবরণ'),markingGuide(c,q.rubric,a.marks)):'')+
    details(l('Your submitted report','জমা দেওয়া কাজ'),escp(a.answer))+'</div>').join('')
  let controls
  if(missing)controls=link(room(e)+'/'+missing.id,l('Complete earlier lessons first','আগের পাঠ শেষ করুন'))
  else if(lesson.passed)controls=lesson.completed?button(certPath,l('Check certificate status','সনদের অবস্থা দেখুন')):action('done',base+hidden('advance','yes'),l('Finish course','কোর্স শেষ করুন'))
  else if(latest?.state==='Awaiting marking')controls=note(l('Submitted. Your instructor will leave feedback here.','জমা হয়েছে। শিক্ষকের মন্তব্য এখানে পাবেন।'))
  else if(latest?.state==='Started'&&(!latest.until||latest.until>Date.now())){
    const previous=lesson.history.find(x=>x.answer)?.answer||''
    controls=action('submit',base+hidden('attempt',latest.id)+
      field('answer',l('Your report','আপনার প্রতিবেদন'),latest.draft||previous,'area',true,'maxlength="4000" data-report')+
      '<small data-length></small>'+(latest.savedAt?'<small>'+l('Draft saved ','খসড়া সংরক্ষিত ')+when(latest.savedAt)+'</small>':'')+
      '<button type="button" class="btn outline" data-save-report>'+l('Save draft','খসড়া রাখুন')+'</button>',
      l('Submit report','কাজ জমা দিন'),true)
  }else if(lesson.history.length>=q.limit)controls=note(l('All attempts used. Contact the course team.','সব সুযোগ শেষ। কোর্স টিমের সঙ্গে যোগাযোগ করুন।'))+link('/contact',l('Contact AI4BD','যোগাযোগ করুন'))
  else controls=action('start',base,latest?l('Revise report','সংশোধন করুন'):l('Start report','প্রতিবেদন লিখুন'))+
    '<small>'+l('Opening a new attempt uses one of your '+q.limit+' attempts. Save drafts within it.','নতুন চেষ্টা শুরু করলে '+q.limit+'টির একটি সুযোগ ব্যবহৃত হবে। একই চেষ্টায় খসড়া সংরক্ষণ করতে পারবেন।')+'</small>'
  const practice=lesson.history.some(x=>x.submitted)?'<div id="practice">'+panel(l('Optional skill check','ঐচ্ছিক অনুশীলন'),
    escp(l('A different shop offers free delivery on orders above BDT 1,000. An AI reply promises free delivery for BDT 1,000. Which edit is supported?',
      'অন্য একটি দোকানে ১,০০০ টাকার বেশি অর্ডারে ডেলিভারি ফ্রি। এআই বলছে ১,০০০ টাকাতেও ফ্রি। কোন সংশোধনটি ঠিক?'))+
    (e.practice?note((e.practice.correct?l('Correct. ','সঠিক। '):l('Check the boundary. ','সীমাটি দেখুন। '))+
      l('“Above” excludes exactly BDT 1,000. State the condition and verify any exception.','“বেশি” বলায় ঠিক ১,০০০ টাকা অন্তর্ভুক্ত নয়। শর্ত লিখুন এবং ব্যতিক্রম হলে যাচাই করুন।')):
      action('practice',hidden('eid',e.id)+select('response',l('Choose a response','উত্তর বাছুন'),[
        ['',l('Select one','বেছে নিন')],['full',l('Free at BDT 1,000.','১,০০০ টাকা হলেই ফ্রি।')],
        ['conditional',l('Free only above BDT 1,000.','শুধু ১,০০০ টাকার বেশি হলে ফ্রি।')],
        ['guess',l('Free within Dhaka.','ঢাকার ভেতরে ফ্রি।')]])+
        '<small>'+l('Your first answer is recorded for course improvement. No effect on your mark or certificate.','কোর্স উন্নয়নের জন্য প্রথম উত্তর সংরক্ষিত হবে। নম্বর ও সনদে প্রভাব পড়বে না।')+'</small>',
        l('Check my answer','উত্তর যাচাই করুন'))))+'</div>':''
  return '<div id="assessment">'+panel(l('Final report','চূড়ান্ত প্রতিবেদন'),intro+history+controls)+'</div>'+practice
}
async function cohortStats(c,members){
  const states=await Promise.all(members.map(e=>progress(c.db,e)))
  const submitted=s=>s.lessons.flatMap(x=>x.quiz?.type==='written'?x.history.filter(a=>a.submitted):[])
  const attempts=states.flatMap(submitted)
  const graded=attempts.filter(a=>a.gradedAt)
  const within=graded.filter(a=>a.gradedAt-a.submitted<=72*3600000).length
  const due=attempts.filter(a=>a.gradedAt||Date.now()-a.submitted>72*3600000).length
  return panel('Course outcomes',escp('All retained enrolments across editions. Each learner counts once per milestone.')+
    boxes([['Enrolled',states.length],['First lesson complete',states.filter(s=>s.lessons[0]?.completed).length],
      ['Submitted work',states.filter(s=>submitted(s).length).length],['Requirements met',states.filter(ready).length]])+
    (states.some(s=>s.lessons.some(t=>t.quiz?.rubric))?line('Optional check · correct / attempted / submitted learners',
      [members.filter(e=>e.practice?.correct).length,members.filter(e=>e.practice).length,states.filter(s=>submitted(s).length).length].join(' / ')):'')+
    line('Reports waiting for feedback',String(attempts.length-graded.length))+
    line('Feedback within 72 hours',due?within+' / '+due+' ('+Math.round(100*within/due)+'%)':'No reports due')+
    '<small>Includes every marked submission and any unmarked submission older than 72 hours. Revisions count separately for turnaround.</small>')
}
function quizUI(e,l){
  if(!l.quiz)return ''
  const q=l.quiz, a=l.history[0],base=ids({eid:e.id,lesson:l.id})
  const running=a?.state==='Started'&&(!a.until||Date.now()<a.until)
  const history=l.history.map(t=>line(title('Attempt '+t.number,escp(t.comment||'')),pill((t.state==='Started'&&t.until&&t.until<=Date.now()?'Expired':t.state)+(t.score!=null?' · '+t.score+'%':'')))).join('')
  const answer=q.type==='written'?field('answer','Your response','','area',true,'maxlength="4000"'):
    select('answer','Your answer',[['','Choose an option'],...q.options.map((o,i)=>[String(i+1),o])])
  return panel('Knowledge check',escp('Pass mark '+q.pass+'% · '+q.limit+' attempts · '+(q.minutes?q.minutes+' minutes':'Untimed'))+history+
    (!active(e)||l.passed||a?.state==='Awaiting marking'?'':running?
    (a.until?note('Submit before '+when(a.until)):'')+escp(q.question)+action('submit',base+hidden('attempt',a.id)+answer,'Submit answer',true):
    l.history.length>=q.limit?note('Attempt limit reached. Contact the course team.'):action('start',base,'Begin quiz')))
}
async function classroom(c,eid,lessonId) {
  const e=await c.db.get('enrol',eid)
  check(e&&e.owner===c.user&&!e.removed,'Learning space unavailable.',404)
  const s=await progress(c.db,e), course=await c.db.get('course',e.cid)
  const l=lessonId?s.lessons.find(x=>x.id===lessonId):s.next
  check(l,'Lesson not found.',404)
  const notices=(await c.db.list('bulletin',e.cid)).filter(n=>n.changed>=e.started)
  const idx=s.lessons.indexOf(l),next=s.lessons[idx+1]
  const index=s.lessons.map((x,i)=>`<a ${x===l?'aria-current="step"':''} href="${room(e)}/${x.id}"><span>${x.completed?'✓':String(i+1).padStart(2,'0')}</span><div><small>${esc(x.section)}${x.required?'':' · Optional'}</small>${esc(local(c,x,'title'))}</div></a>`).join('')
  const aside=`<aside class="lp-index">${meter(s)}${index}</aside>`
  const pilot=e.cid===slug||course.source===slug
  const reading=panel(local(c,l,'title'),kicker(l.section+(l.minutes?' / '+l.minutes+c.l(' min',' মিনিট'):''))+escp(local(c,l,'body'))+
    (pilot?casebook(c,l):'')+(l.resource?link(l.resource,'Open learning resource'):'')+
    tray((l.quiz?.rubric?'':e.done.includes(l.id)?pill(c.l('Reading completed','পাঠ শেষ')):action('done',ids({eid:e.id,lesson:l.id})+(pilot?hidden('advance','yes'):''),pilot?c.l('Complete and continue','শেষ করে এগিয়ে যান'):'Mark lesson complete'))+
      (e.app?link('/workspace/'+e.reference,l.stage?'Submit · '+l.stage:'Project workspace'):'')))+aiForm({eid:e.id,lesson:l.id},true)+(l.quiz?.rubric?reportUI(c,e,s,l):quizUI(e,l))+
    (l.quiz?.rubric||pilot&&!e.done.includes(l.id)?'':next?link(room(e)+'/'+next.id,c.l('Next lesson · ','পরের পাঠ · ')+local(c,next,'title')):link(certPath,'Check certificate status'))
  const project=e.app?panel('Research & project evidence',s.stages.map(stage=>line(title(stage),pill(s.evidence.find(w=>w.stage===stage)?.status||'Pending'))).join('')+link('/workspace/'+e.reference,'Submissions & mentor feedback')):''
  return layout(c,e.app?'Programme learning':'Course',s.release.title,
    'Edition '+s.release.version+' · '+(e.expires?'Access until ':'')+accessTime(e)+(course.due?' · Target '+when(course.due):''),
    
    (notices.length?details('Course notices ('+notices.length+')',notices.map(n=>title(n.subject,escp(n.body))).join('')):'')+
    (active(e)?'<div class="lp-room">'+aside+'<div>'+reading+project+'</div></div>':
      panel('Access expired',meter(s)+escp('Your record is preserved. Contact your coordinator for assistance.'))),'lp-navy')
}
function lessonEditor(k,x={}){
  const q=x.quiz||{}
  return action('lesson',ids({cid:k.id,revision:k.revision,lesson:x.id||''})+
    fields(field('section','Section',x.section||'Unit 1')+field('title','Lesson title',x.title))+
    field('body','Lesson content',x.body,'area',true,'maxlength="12000"')+
    fields(field('duration','Study time (minutes)',x.minutes||'','number',false,'min="1" max="1440"')+field('objective','Public learning outcome',x.objective,'text',false))+
    details('বাংলা পাঠ',field('bnTitle','শিরোনাম',x.bnTitle,'text',false)+field('bnObjective','শেখার লক্ষ্য',x.bnObjective,'text',false)+field('bnBody','পাঠ',x.bnBody,'area',false)+field('bnQuestion','প্রশ্ন',q.bnQuestion,'area',false))+
    field('resource','HTTPS resource or video',x.resource,'url',false)+
    (k.stages.length?select('stage','Related milestone',[['','None'],...k.stages],x.stage,false):'')+
    tick('required','Required for completion',x.required!==false)+
    '<fieldset><legend>Knowledge check</legend>'+
    select('type','Assessment',[['none','No quiz'],['choice','Multiple choice'],['written','Written response']],q.type)+
    '<div data-quiz>'+field('question','Question',q.question,'area',false)+
    '<div data-choice>'+field('options','Options · one per line',q.options?.join('\n'),'area',false)+
    field('correct','Correct option number',q.correct||1,'number',false,'min="1" max="8"')+'</div>'+
    fields(field('limit','Max attempts',q.limit||3,'number',false,'min="1" max="20"')+
    field('minutes','Minutes · 0 for untimed',q.minutes||0,'number',false,'min="0" max="240"'))+
    field('pass','Pass mark (%)',q.pass||70,'number',false,'min="1" max="100"')+'</div></fieldset>',x.id?'Save changes':'Add lesson')
}
async function outline(c,k){
  const base=ids({cid:k.id,revision:k.revision})
  const preview=await c.db.get('importPreview',hash(c.user+k.id))
  const upload=details('Import lessons from a spreadsheet',
    escp('Paste three tab-separated columns without headings. Repeating a section and title updates imported content.')+
    action('import',base+field('rows','Section, title, content','','area',true,'placeholder="Unit 1&#9;Orientation&#9;Read the outline."'),'Preview rows'))
  const rows=k.lessons.map((l,i)=>{
    const target=base+hidden('lesson',l.id)
    return details((i+1)+'. '+l.section+' · '+l.title,
      tray((i?action('move',target+hidden('direction','-1'),'Move up'):'')+
        (i+1<k.lessons.length?action('move',target+hidden('direction','1'),'Move down'):'')+
        action('delete',target,'Remove',true))+lessonEditor(k,l))
  }).join('')
  const access=c.flags.director?panel('Course access',action('settings',base+
    field('instructor','Assigned instructor',k.instructor,'email',false)+
    (k.mode==='open'?hidden('listingForm','yes')+tick('listed','List the published edition in the public Learning hub',!!k.listed):'')+
    days(k.days)+date('due','Target date',k.due)+tick('closed','Pause new direct enrolments and invitations',k.closed)+
    '<small>Duration changes apply to new enrolments. The target is a reminder, not an access cut-off.</small>','Update settings')):''
  return `<div id="outline" class="lp-cols"><div>${panel('Curriculum',rows||noRows('Add the first lesson to begin.'))}
    ${aiForm({cid:k.id})}${panel('New lesson',lessonEditor(k))}${upload}
    ${c.params.get('preview')==='import'&&preview?.revision===k.revision?panel('Review import',preview.rows.map(r=>line(title(r.title,escp(r.body)),pill(k.lessons.some(x=>x.id===r.id)?'Update':'New'))).join('')+action('applyImport',base,'Confirm import',true)):''}</div>
    <div>${panel('Draft details',action('description',base+field('title','Course title',k.title)+field('summary','Summary',k.summary,'area')+field('bnSummary','বাংলা সারাংশ',k.bnSummary,'area',false),'Save draft'))}
    ${panel('Release',escp(k.version?'Edition '+k.version+' is live. Changes apply to future learners.':'This draft is private.')+
      link(courseUrl(k.id)+'?tab=preview','Preview as student')+
      (c.flags.director&&k.lastRelease!==k.revision&&k.lessons.length?action('publish',base,'Publish edition '+(k.version+1),true):''))}
    ${access}
    ${c.flags.director&&k.mode==='open'&&k.published?panel('Business training',escp('Create a private draft from the published edition. No members or grades are copied.')+
      action('teamCopy',hidden('cid',k.id)+quantity(),'Create team draft',true)):''}</div></div>`
}
async function teaching(c,id){
  const {db,user,role}=c
  if(!id){
    const courses=(await db.list('course')).filter(k=>c.flags.director||k.instructor===user)
    const ids=new Set(courses.map(x=>x.id))
    const activeEntries=(await db.list('enrol')).filter(e=>ids.has(e.cid)&&active(e))
    const progressList=await Promise.all(activeEntries.map(e=>progress(db,e)))
    const avg=progressList.length?Math.round(progressList.reduce((a,s)=>a+s.percent,0)/progressList.length)+'%':'—'
    return layout(c,'Instructor portal',c.l('Teaching studio','শিক্ষক পোর্টাল'),'Prepare lessons, follow learner progress and mark written answers.',
      boxes([['Courses',courses.length],['Active learners',activeEntries.length],['Mean progress',avg],['Active this week',activeEntries.filter(e=>Date.now()-e.activity<=604800000).length]])+
      (c.flags.director?tray(link(admin+'?tab=courses','Create or connect a course')):role==='instructor'?
      details('New course draft',action('course',select('mode','Request access type',[['team','Business invitations'],['open','Free enrolment']])+
        field('title','Title')+field('summary','Summary','','area')+fields(quantity()+days())+
        '<small>A director must publish the course before anyone can enrol.</small>','Create draft')):'')+
      (courses.length?'<div class="lp-grid">'+courses.map(k=>panel(k.title,pill(k.published?'Edition '+k.version:'Draft')+escp(k.summary)+studioLink(k))).join('')+'</div>':
      empty('No teaching assignment','A director can assign a course to your verified email.',link('/contact','Contact AI4BD'))),'lp-green')
  }
  const k=await canTeachCourse(db,id,user,role)
  const members=await courseMembers(db,id)
  const options=[['outline','Curriculum'],['preview','Preview'],['people','Learners'],['reviews','Marking'],['messages','Announcements']]
  const tab=safeTab(c,options)
  let body=''
  if(tab==='outline')body=await outline(c,k)
  if(tab==='preview')body=panel(k.title,escp(k.summary)+k.lessons.map(l=>details(l.section+' · '+l.title,escp(local(c,l,'body'))+((k.id===slug||k.source===slug)?casebook(c,l):'')+(l.resource?link(l.resource,'Resource'):'')+
    (l.quiz?escp(local(c,l.quiz,'question'))+(l.quiz.rubric?markingGuide(c,l.quiz.rubric):'')+(l.quiz.options||[]).map(escp).join(''):''))).join(''))
  if(tab==='people'){
    body=await cohortStats(c,members)+panel('Course roster',await list(members,async e=>{
      const s=await progress(db,e)
      const control=c.flags.director&&!e.org?details('Adjust access',action('access',
        ids({eid:e.id,changed:e.changed})+date('expires','Access ends',e.expires?new Date(e.expires).toISOString():'')+
        '<small>Leave blank for unlimited access.</small>'+field('reason','Reason for change'),'Update access',true)):''
      return line(title(e.name,escp('Edition '+s.release.version+' · Last activity '+when(e.activity))+meter(s)+control),pill(status(s,e)))
    })||noRows('No learners enrolled yet.'))
  }
  if(tab==='reviews'){
    const rows=await list(members,async e=>{
      const s=await progress(db,e)
      return s.lessons.map(l=>l.history.filter(a=>a.state==='Awaiting marking').map(a=>
        panel(e.name+' · '+l.title,escp(local(c,l.quiz,'question'))+note('Attempt '+a.number+' · Submitted '+when(a.submitted)+' · Pass mark '+l.quiz.pass+'%')+escp(a.answer)+
          (e.owner===user?noRows('Requires independent marking.'):action('grade',ids({cid:id,attempt:a.id})+
          (l.quiz.rubric?markingGuide(c,l.quiz.rubric)+fields(l.quiz.rubric.map(([name,bn,max],i)=>field('mark'+i,c.l(name,bn)+' / '+max,'','number',true,'min="0" max="'+max+'"')).join(''))+'<output data-total>0 / 100</output>':field('score','Score out of 100','','number',true,'min="0" max="100"'))+field('comment','Feedback','','area',true,'maxlength="1500"'),'Publish result',true)))).join('')).join('')
    })
    body=rows||empty('All caught up','Written answers will appear here for review.')
  }
  if(tab==='messages'){
    const audience=members.filter(active).length
    const preview=await db.get('campaignDraft',hash(user+id))
    const history=await db.list('bulletin',id)
    body=cols(panel('Write a course notice',escp('Only active members of this course receive a copy by email.')+
      action('announce',hidden('cid',id)+field('subject','Subject')+field('body','Message','','area'),'Preview notice')),
      '<div>'+(preview?panel('Preview · '+audience+' recipients',title(preview.subject,escp(preview.body))+
        action('send',ids({cid:id,nonce:preview.nonce}),'Send to this course',true)):'')+
      panel('Published notices',history.map(n=>details(n.subject,escp(n.body)+escp(day(n.changed)+' · '+n.count+' recipients'))).join('')||noRows('No notices sent.'))+'</div>')
  }
  return layout(c,'Instructor studio  /  '+k.mode,k.title,k.lessons.length+' lessons · '+members.length+' enrolled · '+(k.instructor||'Director managed'),
    subtabs(courseUrl(id),options,tab)+body,'lp-green')
}
async function administration(c){
  check(c.flags.director,'Director access required.',403)
  const {db}=c
  const options=[['overview','Overview'],['courses','Courses'],['companies','Organisations'],['completion','Certificates']]
  const tab=safeTab(c,options)
  const [courses,companies,entries,apps,cat]=await Promise.all([db.list('course'),db.list('company'),db.list('enrol'),db.list('application'),catalog(db,true)])
  const accepted=apps.filter(a=>a.status==='accepted')
  let body=''
  if(tab==='overview'){
    const pending=(await db.list('milestone')).filter(m=>m.status==='Awaiting review')
    const inactive=entries.filter(e=>active(e)&&Date.now()-e.activity>604800000)
    const missing=accepted.filter(a=>!a.mentor)
    const unlinked=accepted.filter(a=>!entries.some(e=>e.app===a.id))
    const states=await Promise.all(entries.filter(active).map(e=>progress(db,e)))
    const marking=states.flatMap(s=>s.lessons.flatMap(x=>x.history.filter(a=>a.state==='Awaiting marking')))
    const queue=courses.map(k=>({k,count:marking.filter(a=>a.cid===k.id).length})).filter(x=>x.count)
    body=boxes([['Active enrolments',states.length],['Ready or certified',states.filter(ready).length],['Awaiting review',pending.length+marking.length],['Unassigned mentors',missing.length]])+
      (queue.length?panel('Written work to mark',queue.map(({k,count})=>line(title(k.title,pill(count+' waiting')),link(courseUrl(k.id)+'?tab=reviews','Open marking'))).join('')):'')+
      cols(panel('Research reviews',pending.map(m=>{
        const a=accepted.find(x=>x.id===m.app)
        return a?line(title(a.name,escp(m.stage+' · '+day(m.submitted))),link('/workspace/'+a.reference,'Review')):''
      }).join('')||noRows('No pending submissions.')),
      panel('Mentor assignments',missing.map(a=>line(title(a.name),link('/admin?tab=reviews','Assign mentor'))).join('')||noRows('Everyone is assigned.')))+
      panel('No activity in seven days',inactive.map(e=>line(title(e.name,escp(e.owner)),link(courseUrl(e.cid)+'?tab=people','Open roster'))).join('')||noRows('No follow-up needed.'))+
      panel('Existing offers without a course',unlinked.map(a=>line(title(a.name,escp(a.title+' · '+a.offer)),courses.some(x=>x.id===courseId(a.cohort,a.offer)&&x.published)?
        action('attach',ids({app:a.id}),'Connect learner',true):link(admin+'?tab=courses','Prepare course'))).join('')||noRows('All accepted offers are connected.'))
  }
  if(tab==='courses'){
    const pairs=cat.cohorts.flatMap(k=>k.tracks.filter(t=>!courses.some(x=>x.id===courseId(k.id,t))).map(t=>[k.id+':'+t,k.title+' · '+t]))
    const assignment=field('instructor','Instructor email','','email',false)+days()
    body=panel('Course library',courses.map(k=>line(title(k.title,escp(k.mode+' · '+(k.published?'Edition '+k.version:'Draft')+' · '+(k.instructor||'Director managed'))),studioLink(k))).join('')||noRows('Create your first course below.'))+
      cols(panel('Intake curriculum',escp('Students enter through an accepted offer. Prepare this track before making offers.')+
        (pairs.length?action('course',select('pair','Intake and track',pairs)+assignment,'Prepare curriculum'):'')+link('/admin?tab=intakes','Manage intakes')),
      panel('New training course',action('course',select('mode','Access',[['team','Business invitations'],['open','Free self-enrolment']])+
        field('title','Course name')+field('summary','Course summary','','area')+quantity()+assignment,'Create draft')))
  }
  if(tab==='companies'){
    const teamCourses=courses.filter(x=>x.mode==='team'&&available(x)).map(x=>[x.id,x.title])
    body=cols(panel('Allocate training seats',teamCourses.length?action('company',field('name','Organisation')+
      field('email','Business manager email','','email')+select('cid','Published team course',teamCourses)+quantity(),'Create workspace',true):
      noRows('Publish a business course before allocating seats.')+link(admin+'?tab=courses','Course library')),
      panel('Organisations',companies.map(o=>details(o.name+' · '+o.capacity+' seats',escp(courses.find(x=>x.id===o.cid)?.title)+
        action('manager',hidden('org',o.id)+field('email','Manager',o.owner,'email')+tick('disabled','Suspend management access',o.disabled),'Save access',true))).join('')||noRows('No organisations yet.')))
  }
  if(tab==='completion'){
    body=panel('Completion review',await list(entries,async e=>{
      const s=await progress(db,e),cert=s.certificate
      return details(e.name+' · '+s.release.title+' · '+status(s,e),meter(s)+escp(e.owner)+
        (cert?.valid?action('revoke',ids({eid:e.id,code:cert.code})+field('reason','Reason for revocation'),'Revoke certificate',true):
          (cert?note('Prior certificate revoked · '+cert.reason):'')+(!e.removed&&ready(s)?action('issue',hidden('eid',e.id)+field('name','Certificate name',e.name),'Approve & issue',true):noRows(e.removed?'Seat removed.':'Waiting for all required lessons, quizzes and project approvals.'))))
    })||noRows('No enrolments yet.'))
  }
  return layout(c,'Administration',c.l('Learning operations','কোর্স পরিচালনা'),'Manage teaching access, admissions, training seats and completion.',
    
    subtabs(admin,options,tab)+body)
}
function download(cert){
  const url=site()+'/verify/'+cert.code
  const qr=new QRCode(0,0)
  qr.addData(url)
  qr.make()
  const data={url,name:cert.name,title:cert.title,date:day(cert.issued),code:cert.code,qr:qr.modules.map(row=>row.map(x=>Number(x)).join(''))}
  return `<button type="button" class="btn compact" data-certificate="${esc(JSON.stringify(data))}">Download PDF</button>`
}
async function certificates(c){
  const entries=await c.db.list('enrol',c.user)
  const cards=await list(entries,async e=>{
    const s=await progress(c.db,e),cert=s.certificate
    const view=cert?.valid?note('Issued on '+day(cert.issued)+' · '+cert.name)+tray(download(cert)+link('/verify/'+cert.code,'Verification page')+
      `<button type="button" class="textbutton" data-copy="${esc(site()+'/verify/'+cert.code)}">Copy link</button>`):
      (cert?note('Certificate revoked. Contact the programme team.'):e.removed?note('This seat has been removed.'):ready(s)?note('Requirements met. Waiting for director approval.'):meter(s)+escp(s.finished<s.total?'Complete the required lessons and quizzes.':'Finish your project approvals.'))+
      (!e.removed?tray(link(room(e),'Return to learning')+(e.app?link('/workspace/'+e.reference,'Project workspace'):'')):'')
    return panel(s.release.title,view+(details('Sharing preferences',action('sharing',hidden('eid',e.id)+
      tick('showName','Show my name on the public verification page',e.showName)+
      (e.org&&!e.removed?tick('share','Let my organisation download the named certificate',e.share):''),'Save sharing'))))
  })
  return layout(c,'Student portal',c.l('My certificates','আমার সনদ'),'Check requirements and manage how your credentials are shared.',cards||empty('No certificates yet','Start a course to track eligibility.',link('/student','My learning')))
}
async function verify(c,code){
  const v=await c.db.get('verification',hash(code||''))
  check(v,'Certificate not found.',404)
  const cert=v.valid?await c.db.get('credential',v.eid):null
  const valid=cert?.valid&&cert.code===code
  const e=valid?await c.db.get('enrol',v.eid):null
  return page('Verify a certificate',section('', '<h1>Certificate verification</h1>'+panel(valid?'Valid AI4BD certificate':'Certificate revoked',
    valid?kicker('Verified credential')+escp(cert.title)+(e.showName?escp(cert.name):'')+note('Issued '+day(cert.issued)+' · Edition '+cert.version):escp('This credential is no longer valid.'))))
}
async function business(c,id){
  const {db,user}=c
  const orgs=(await db.list('company',user)).filter(o=>!o.disabled)
  if(!id){
    const cards=await list(orgs,async o=>{
      const k=await db.get('course',o.cid)
      return panel(o.name,escp((await db.get('release',k.published)).title)+pill(o.capacity+' seats')+button(teamUrl(o.id),'Manage team'))
    })
    return layout(c,'Business customer',c.l('Team learning','টিমের প্রশিক্ষণ'),'Manage your organisation’s training seats, invitations and progress.',cards?'<div class="lp-grid">'+cards+'</div>':empty('No managed teams','Ask AI4BD to assign your verified email to an organisation.',link('/partners','Partner with AI4BD')),'lp-navy')
  }
  const org=await getOrg(db,id,user)
  const k=await db.get('course',org.cid)
  const rows=await orgReport(db,org)
  const live=rows.filter(r=>r.status!=='Removed')
  const preview=await db.get('invitePreview',hash(user+id))
  const base=hidden('org',id)
  const csv=[['Email','State','Progress (%)','Access ends (UTC)','Shared certificate'],...live.map(s=>[s.email,s.status,s.percent??'',s.expires?new Date(s.expires).toISOString():'',s.certificate?'Yes':'No'])].map(r=>r.map(csvCell).join(',')).join('\r\n')
  const capacity=org.capacity-live.length
  const inviting=available(k)&&capacity>0?panel('Invite learners',escp('Paste email addresses from a spreadsheet, one per row, or upload a single-column CSV. Up to 100 per batch.')+
    action('previewInvites',base+'<label>Choose CSV<input type="file" accept=".csv,.txt" data-invites></label>'+
      field('emails','Email addresses','','area')+days(k.days||30,k.days||3650)+
      '<small>Access starts when each learner accepts. Select at least one day.</small>','Preview invitations')):''
  const confirm=c.params.has('preview')&&preview&&preview.until>Date.now()?panel('Confirm '+preview.fresh.length+' invitations',escp(preview.fresh.join('\n'))+escp('Access for '+preview.days+' days from acceptance.')+
    action('invite',base+hidden('nonce',preview.nonce),'Send invitations',true)+link(teamUrl(id),'Cancel')):''
  const report=live.map(s=>{
    const key=base+hidden('seat',s.id)
    return details(s.email+' · '+s.status+(s.percent!=null?' · '+s.percent+'%':''),
      escp(s.expires?'Access until '+when(s.expires):s.days+' days after acceptance')+
      (s.certificate?download(s.certificate):'')+
      action('renew',key+days(Math.min(s.days,k.days||3650),k.days||3650),s.enrol?'Reset duration from today':'Update invitation length',true)+
      action('remove',key,'Remove and release seat',true))
  }).join('')
  const shared=live.filter(r=>r.certificate).length
  return layout(c,'Business workspace',org.name,(await db.get('release',k.published)).title,
    
    boxes([['Available seats',capacity],['Invitations pending',live.filter(s=>s.status==='Invited').length],['Completed',live.filter(s=>s.percent===100).length],['Shared certificates',shared]])+
    confirm+cols(panel('Team progress',tray(`<button class="btn outline compact" data-csv="${esc(csv)}" type="button">Export CSV</button>`+(shared?'<button class="btn compact" data-archive type="button">Certificate ZIP</button>':''))+
      (report||noRows('Invite your first team member to start tracking progress.'))),
      inviting||panel('Invitations paused',escp('No seats available or this course is closed. Contact AI4BD to request more places.'))),'lp-navy')
}
export async function learningPage(c){
  const [,root,id,item,extra]=c.path.split('/')
  check(!extra,'Page not found.',404)
  if(root==='verify')return verify(c,id)
  c.flags=await entrances(c.db,c.user,c.role)
  if(root==='admin')return administration(c)
  if(root==='teaching')return teaching(c,id)
  if(root==='business')return business(c,id)
  if(root==='dashboard')return certificates(c)
  return id?classroom(c,id,item):student(c)
}
