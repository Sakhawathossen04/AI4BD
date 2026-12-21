import { check, hash, token } from './db.mjs'
import { manages,active,courseId,joinId,ready,starter,publish,enrol,admit,progress,notice,
  canTeachCourse,getOrg,countSeats,available,courseMembers,shortCode } from './learning.mjs'

const go=(path,mail)=>({ok:true,path,mail})
const studio=id=>'/teaching/'+id
const room=id=>'/student/'+id
const company=id=>'/business/'+id
const review='/admin/learning'
const requireManager=role=>check(manages(role),'Director access required.',403)
const same=(v,r)=>check(Number(v)===r,'This changed in another window. Please reload.',409)
const privateEntry=async(db,id,user)=>{
  const e=await db.get('enrol',id)
  check(e && e.owner===user && !e.removed,'Enrolment unavailable.',403)
  return e
}
const csvRows = text => text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
export async function learningAction(d,ctx){
  const {db,user,role,cat,val,opt,mail,num,choice,url,log,quota}=ctx
  const action=d.action.slice(4)
  const director=()=>requireManager(role)
  const team=()=>getOrg(db,val('org'),user)
  const course=()=>canTeachCourse(db,val('cid'),user,role)
  const entry=()=>privateEntry(db,val('eid'),user)
  const now=Date.now()
  const days=()=>num(val('days'),0,3650)
  const adminCourse=async()=>{
    director()
    const c=await db.get('course',val('cid'))
    check(c,'Course not found.',404)
    return c
  }
  if(action==='teamCopy'){
    const source=await adminCourse()
    check(source.mode==='open' && source.published,'Select a published open course.',409)
    const r=await db.get('release',source.published)
    check(r?.owner===source.id,'Published edition is missing.',409)
    const copy={id:shortCode(),mode:'team',title:r.title+' (team)',summary:r.summary,
      bnSummary:r.bnSummary,source:source.id,capacity:num(val('capacity'),1,10000),days:0,
      stages:[],lessons:r.lessons,instructor:'',version:0,revision:0,published:'',closed:false}
    await db.set('course',copy.id,copy)
    await log('copied published edition for team',copy.id)
    return go(studio(copy.id))
  }
  if(action==='course'){
    const pair=opt('pair')
    const instructorDraft=role==='instructor'&&!pair
    if(!instructorDraft)director()
    else await quota(db,'new-course:'+user,8,86400000)
    let c
    if(pair){
      const [id,track]=pair.split(':')
      const intake=cat.cohorts.find(x=>x.id===id)
      check(intake?.tracks.includes(track),'Choose a valid intake and track.')
      c=starter(intake,cat.tracks.find(t=>t.id===track))
      check(!await db.get('course',c.id),'A studio already exists for this intake and track.',409)
    }else{
      c={id:shortCode(),title:val('title',125),summary:val('summary',1200),
        mode:choice(d.mode,['open','team']),capacity:num(val('capacity'),1,10000),
        stages:[],lessons:[],version:0,revision:0,published:'',closed:false}
    }
    c.instructor=instructorDraft?user:(opt('instructor',254)?mail(d.instructor):'')
    c.days=days()
    await db.set('course',c.id,c)
    await log('created course',c.id)
    return go(studio(c.id),c.instructor && c.instructor!==user?
      await notice(db,c.instructor,'Teaching assignment','You have a new teaching assignment.',studio(c.id)):undefined)
  }
  if(action==='settings'){
    const c=await adminCourse()
    same(d.revision,c.revision)
    const instructor=opt('instructor',254)?mail(d.instructor):''
    const due=opt('due')
    check(!due||Number.isFinite(Date.parse(due)),'Check the deadline.')
    await db.set('course',c.id,{...c,instructor,days:days(),due,closed:d.closed==='yes',
      listed:c.mode==='open' && (d.listingForm==='yes'? d.listed==='yes':!!c.listed),
      revision:c.revision+1,lastRelease:c.lastRelease===c.revision?c.revision+1:c.lastRelease})
    await log('updated access and instructor',c.id)
    return go(studio(c.id),instructor && instructor!==c.instructor?
      await notice(db,instructor,'Teaching assignment','You have a new teaching assignment.',studio(c.id)):undefined)
  }
  if(action==='publish'){
    const c=await adminCourse()
    same(d.revision,c.revision)
    check(c.lastRelease!==c.revision,'This version has already been released.',409)
    if(c.id==='ai-search-marketing'||c.source==='ai-search-marketing'){
      const final=c.lessons.at(-1)
      check(final?.required&&final.quiz?.rubric&&final.quiz.type==='written'&&!final.quiz.minutes,
        'Keep the untimed, required report as the last lesson.',409)
    }
    const result=await publish(db,c,user)
    await log('published release',result.published)
    return go(studio(c.id))
  }
  if(action==='attach'){
    director()
    const a=await db.get('application',val('app'))
    check(a?.status==='accepted'&&!await db.get('learningLink',a.id),'Only unlinked accepted applicants can be enrolled.',409)
    check((await db.get('course',courseId(a.cohort,a.offer)))?.published,'Publish this intake’s course first.')
    const e=await admit(db,cat,a)
    await log('linked existing application',a.id)
    return go(review,await notice(db,a.owner,'Learning access','Your learning space is ready.',room(e.id)))
  }
  if(['lesson','move','delete','import','applyImport','description'].includes(action)){
    const c=await course()
    same(d.revision,c.revision)
    const lessons=c.lessons.slice()
    const index=lessons.findIndex(l=>l.id===d.lesson)
    if(action==='description'){
      c.title=val('title',140)
      c.summary=val('summary',1200)
      if('bnSummary' in d)c.bnSummary=opt('bnSummary',1200)
    }else if(action==='lesson'){
      if(d.lesson)check(index>=0,'Lesson not found.',404)
      const lesson={id:lessons[index]?.id||token(6),title:val('title',120),section:val('section',64),
        body:val('body',12000),bnBody:opt('bnBody',12000),bnTitle:opt('bnTitle',120),
        objective:opt('objective',280),bnObjective:opt('bnObjective',280),
        minutes:d.duration?num(d.duration,1,1440):0,resource:url(opt('resource',800)),required:d.required==='yes',
        stage:choice(d.stage||'',['',...c.stages])}
      if(d.type && d.type!=='none'){
        const type=choice(d.type,['choice','written'])
        const quiz={type,question:val('question',1500),bnQuestion:opt('bnQuestion',1500),limit:num(val('limit'),1,20),
          minutes:num(val('minutes'),0,240),pass:num(val('pass'),1,100)}
        if(type==='choice'){
          quiz.options=csvRows(val('options',1800))
          check(quiz.options.length>=2 && quiz.options.length<=8 && new Set(quiz.options).size===quiz.options.length,'Provide 2–8 distinct options.')
          quiz.correct=num(val('correct'),1,quiz.options.length)
        }
        if(type==='written' && lessons[index]?.quiz?.rubric)quiz.rubric=lessons[index].quiz.rubric
        lesson.quiz=quiz
      }
      if(index<0)lessons.push(lesson)
      else lessons[index]=lesson
    }else if(action==='import'){
      // Three tab-separated columns can be pasted directly from a spreadsheet.
      const rows=csvRows(val('rows',62000)).map((row,i)=>{
        const parts=row.split('\t').map(x=>x.trim())
        check(parts.length===3 && parts.every(Boolean)&&parts[0].length<=64&&parts[1].length<=120&&parts[2].length<=12000,'Check row '+(i+1)+'. Expected section, title and content separated by tabs.')
        const [section,title,body]=parts
        return {id:hash(section+'\n'+title).slice(0,12),section,title,body,required:true}
      })
      check(rows.length&&new Set(rows.map(r=>r.id)).size===rows.length,'Remove duplicate titles within each section.')
      await db.set('importPreview',hash(user+c.id),{revision:c.revision,rows},user)
      return go(studio(c.id)+'?preview=import')
    }else if(action==='applyImport'){
      const key=hash(user+c.id),draft=await db.get('importPreview',key)
      check(draft?.revision===c.revision,'Preview the spreadsheet again.',409)
      for(const row of draft.rows){
        const prior=lessons.find(l=>l.id===row.id)
        if(prior)prior.body=row.body
        else lessons.push(row)
      }
      await db.del('importPreview',key)
    }else{
      check(index>=0,'Lesson unavailable.',404)
      if(action==='delete')lessons.splice(index,1)
      else{
        const target=index+Number(choice(d.direction,['-1','1']))
        check(target>=0&&target<lessons.length,'Cannot move further.')
        lessons.splice(target,0,lessons.splice(index,1)[0])
      }
    }
    check(lessons.length<=80,'Maximum 80 lessons per course.')
    await db.set('course',c.id,{...c,lessons,revision:c.revision+1})
    await log('draft '+action,c.id)
    return go(studio(c.id)+'#outline')
  }
  if(action==='company'){
    director()
    const id=shortCode()
    const c=await adminCourse()
    check(c.mode==='team'&&available(c),'Publish a team course first.')
    const email=mail(d.email)
    const org={name:val('name',110),cid:c.id,capacity:num(val('capacity'),1,5000),disabled:false}
    const reserved=(await db.list('company')).filter(o=>o.cid===c.id).reduce((n,o)=>n+o.capacity,0)
    check(reserved+org.capacity<=c.capacity,'Not enough unallocated course seats.')
    await db.set('company',id,org,email)
    await log('allocated team seats',id)
    return go(review+'?tab=companies',await notice(db,email,'Team access',org.name+' has a team workspace.',company(id)))
  }
  if(action==='manager'){
    director()
    const org=await db.get('company',val('org'))
    check(org,'Company unavailable.',404)
    await db.set('company',org.id,{...org,disabled:d.disabled==='yes'},mail(d.email))
    await log('changed business access',org.id)
    return go(review+'?tab=companies')
  }
  if(action==='previewInvites'||action==='invite'){
    const org=await team(),c=await db.get('course',org.cid)
    check(available(c)&&c.mode==='team','Invitations are paused.',409)
    const key=hash(user+org.id)
    if(action==='previewInvites'){
      const addresses=[...new Set(val('emails',26000).split(/[,;\s]+/).filter(Boolean).map(mail))]
      check(addresses.length>0&&addresses.length<=100,'Invite up to 100 people at once.')
      const length=days()
      check(length>0&&(!c.days||length<=c.days),'Choose a duration within the course limit.')
      const fresh=[]
      for(const email of addresses){
        const prior=await db.get('seat',hash(org.id+'|'+email))
        if(!prior||prior.status==='Removed')fresh.push(email)
      }
      check(fresh.length,'All of these addresses already have an invitation or a seat.')
      const left=org.capacity-await countSeats(db,org)
      check(fresh.length<=left,'Only '+left+' seats available.',409)
      await db.set('invitePreview',key,{fresh,days:length,nonce:token(10),until:now+1800000},user)
      return go(company(org.id)+'?preview=yes')
    }
    const batch=await db.get('invitePreview',key)
    check(batch&&batch.nonce===d.nonce&&batch.until>now,'Prepare a new preview.',409)
    check(!c.days||batch.days<=c.days,'Course duration changed.',409)
    check(await countSeats(db,org)+batch.fresh.length<=org.capacity,'Seats changed. Reload the team.',409)
    await quota(db,'invite:'+org.id,10,3600000)
    const delivery=[]
    for(const email of batch.fresh){
      const id=hash(org.id+'|'+email)
      const old=await db.get('seat',id)
      check(!old||old.status==='Removed','The roster changed. Preview again.',409)
      await db.set('seat',id,{email,status:'Invited',days:batch.days,invited:now},org.id)
      delivery.push(await notice(db,email,'Course invitation',org.name+' invited you to a course. Sign in to review the invitation and sharing terms.','/student'))
    }
    await db.del('invitePreview',key)
    await log('invited '+delivery.length+' members',org.id)
    return {...go(company(org.id)),delivery}
  }
  if(action==='remove'||action==='renew'){
    const org=await team()
    const seat=await db.get('seat',val('seat'))
    check(seat?.owner===org.id && seat.status!=='Removed','Member unavailable.',403)
    const removing=action==='remove'
    const c=await db.get('course',org.cid)
    const length=removing?0:days()
    if(!removing)check(length>0&&(!c.days||length<=c.days)&&available(c),'Check the course limit.')
    if(seat.enrol){
      const e=await db.get('enrol',seat.enrol)
      check(e.org===org.id,'Member unavailable.',403)
      const expires=removing?now:now+length*86400000
      await db.set('enrol',e.id,{...e,expires,removed:removing,share:removing?false:e.share})
    }
    await db.set('seat',seat.id,{...seat,status:removing?'Removed':seat.status,days:length})
    await log(action+' seat',seat.id)
    return go(company(org.id),await notice(db,seat.email,'Team access updated',org.name+' updated your access.','/student'))
  }
  if(action==='join'||action==='accept'){
    const invite=action==='accept'
    const seat=invite?await db.get('seat',val('seat')):null
    if(invite)check(seat?.email===user && seat.status==='Invited','Invitation unavailable.',403)
    const org=invite?await db.get('company',seat.owner):null
    if(invite)check(org&&!org.disabled,'Organisation unavailable.',403)
    const c=await db.get('course',invite?org.cid:val('cid'))
    check(available(c)&&c.mode===(invite?'team':'open'),'Course unavailable.',403)
    check(d.consent==='yes','Please confirm the terms.')
    const prior=await db.get('enrol',joinId(user,c.id))
    check(!prior||invite&&prior.removed&&prior.org===org.id,'You already have a record for this course. Contact support.',409)
    if(!invite)check((await courseMembers(db,c.id)).length<c.capacity,'No places left.',409)
    const extra=invite?{org:org.id,share:d.share==='yes',expires:now+Math.min(seat.days,c.days||seat.days)*86400000}:{}
    const name=val('name',90)
    const e=prior?{...prior,...extra,consentAt:now,removed:false,activity:now}:await enrol(db,c,user,name,{...extra,consentAt:now})
    if(prior)await db.set('enrol',e.id,e)
    if(invite)await db.set('seat',seat.id,{...seat,enrol:e.id,status:'Joined'})
    return go(room(e.id),await notice(db,user,'Enrolment confirmed','Your course is ready.',room(e.id)))
  }
  if(action==='sharing'){
    const e=await db.get('enrol',val('eid'))
    check(e&&e.owner===user,'Enrolment unavailable.',403)
    await db.set('enrol',e.id,{...e,share:!!e.org&&!e.removed&&d.share==='yes',showName:d.showName==='yes'})
    await log('changed sharing',e.id)
    return go('/dashboard/certificates')
  }
  if(action==='practice'){
    const e=await entry()
    check(active(e)&&!e.practice,'Practice is unavailable or already complete.',409)
    const s=await progress(db,e)
    check(s.lessons.some(x=>x.quiz?.rubric&&x.history.some(a=>a.submitted)),'Submit your report before the practice check.',409)
    const response=choice(d.response,['full','conditional','guess'])
    await db.set('enrol',e.id,{...e,practice:{response,correct:response==='conditional',at:now}})
    return go(room(e.id)+'/'+s.lessons.find(x=>x.quiz?.rubric).id+'#practice')
  }
  if(['done','start','draft','submit'].includes(action)){
    const e=await entry()
    check(active(e),'Access expired. Contact the programme team.',403)
    const state=await progress(db,e)
    const l=state.lessons.find(x=>x.id===d.lesson)
    check(l,'Lesson not found.',404)
    const here=room(e.id)+'/'+l.id
    if(action==='done'){
      if(l.quiz?.rubric)check(l.passed,'Pass the report before finishing this lesson.',409)
      await db.set('enrol',e.id,{...e,done:[...new Set([...e.done,l.id])],activity:now})
      const next=state.lessons.find(x=>x.required && !x.completed && x.id!==l.id)
      return go(d.advance==='yes'?(next?room(e.id)+'/'+next.id:'/dashboard/certificates'):here)
    }
    const q=l.quiz,attempt=l.history[0]
    check(q&&!l.passed,'No quiz required.',409)
    if(q.rubric)check(state.lessons.every(x=>x.id===l.id||!x.required||x.completed),'Complete the other required lessons first.',409)
    if(action==='start'){
      check(!attempt||attempt.state==='Retry'||(attempt.state==='Started'&&attempt.until&&now>=attempt.until),'An attempt is already in progress.',409)
      check(l.history.length<q.limit,'Attempt limit reached.',409)
      const number=l.history.length+1
      await db.set('attempt',token(16),{cid:e.cid,lesson:l.id,number,state:'Started',
        started:now,until:q.minutes?now+q.minutes*60000:0},e.id)
    }else{
      check(attempt?.id===d.attempt && attempt.state==='Started','This attempt has already closed.',409)
      check(!attempt.until||now<attempt.until,'Time expired. Reload to check remaining attempts.',409)
      const answer=val('answer',4000)
      if(action==='draft'){
        check(q.type==='written','This question does not accept a draft.')
        await db.set('attempt',attempt.id,{...attempt,draft:answer,savedAt:now})
        return go(here+'#assessment')
      }
      let score=null,status='Awaiting marking'
      if(q.type==='choice'){
        score=num(answer,1,q.options.length)===q.correct?100:0
        status=score>=q.pass?'Passed':'Retry'
      }
      await db.set('attempt',attempt.id,{...attempt,draft:undefined,answer,score,state:status,submitted:now})
      await log('quiz submitted',attempt.id)
    }
    await db.set('enrol',e.id,{...e,activity:now})
    return go(here+(q.rubric?'#assessment':''))
  }
  if(action==='grade'){
    const c=await course(),a=await db.get('attempt',val('attempt'))
    check(a?.cid===c.id && a.state==='Awaiting marking','This answer is not awaiting your review.',409)
    const e=await db.get('enrol',a.owner)
    check(e&&!e.removed&&user!==e.owner,'You cannot grade this attempt.',403)
    const lesson=(await db.get('release',e.release)).lessons.find(l=>l.id===a.lesson)
    const marks=lesson.quiz.rubric?.map((row,i)=>num(val('mark'+i),0,row[2]))
    const score=marks?marks.reduce((a,b)=>a+b,0):num(val('score'),0,100)
    const state=score>=lesson.quiz.pass?'Passed':'Retry'
    await db.set('attempt',a.id,{...a,state,score,marks,comment:val('comment',1500),gradedBy:user,gradedAt:now})
    await log('graded answer',a.id)
    return go(studio(c.id)+'?tab=reviews',await notice(db,e.owner,marks?'Report feedback':'Quiz feedback','Review your result and feedback.',room(e.id)+'/'+a.lesson))
  }
  if(action==='access'){
    director()
    const e=await db.get('enrol',val('eid'))
    check(e&&!e.org&&!e.removed,'Use the organisation seat controls for managed learners.',403)
    same(d.changed,e.changed)
    const expires=opt('expires')
    check(!expires||Number.isFinite(Date.parse(expires)),'Set a valid expiry.')
    const reason=val('reason',300)
    await db.set('enrol',e.id,{...e,expires:expires?Date.parse(expires):0})
    await log('modified course access · '+reason,e.id)
    return go(studio(e.cid)+'?tab=people',await notice(db,e.owner,'Course access','Your course access period changed.',room(e.id)))
  }
  if(action==='issue'||action==='revoke'){
    director()
    const e=await db.get('enrol',val('eid'))
    check(e&&user!==e.owner,'An independent director is required.',403)
    const s=await progress(db,e)
    if(action==='issue'){
      check(!e.removed&&ready(s)&&!s.certificate?.valid,'Requirements incomplete or certificate already active.',409)
      const code=token(24)
      const cert={code,name:opt('name',110)||e.name,title:s.release.title,valid:true,issued:now,by:user,version:s.release.version}
      await db.set('credential',e.id,cert,e.owner)
      await db.set('verification',hash(code),{eid:e.id,valid:true})
    }else{
      const cert=s.certificate
      check(cert?.valid&&cert.code===d.code,'Certificate is no longer active.',409)
      const record={...cert,valid:false,reason:val('reason',500),revoked:now,byRevoker:user}
      await db.set('credential',e.id,record,e.owner)
      await db.set('verification',hash(cert.code),{valid:false})
      await db.set('revocation',hash(cert.code),record,e.id)
    }
    await log(action+' certificate',e.id)
    return go(review+'?tab=completion',await notice(db,e.owner,'Certificate updated','View your certificate status.','/dashboard/certificates'))
  }
  if(action==='announce'||action==='send'){
    const c=await course()
    const recipients=(await courseMembers(db,c.id)).filter(active).map(e=>e.owner).sort()
    check(recipients.length,'There are no active learners.')
    const key=hash(user+c.id)
    if(action==='announce'){
      await db.set('campaignDraft',key,{subject:val('subject',120),body:val('body',3000),
        digest:hash(JSON.stringify(recipients)),nonce:token(10)},user)
      return go(studio(c.id)+'?tab=messages')
    }
    const preview=await db.get('campaignDraft',key)
    check(preview&&preview.nonce===d.nonce&&preview.digest===hash(JSON.stringify(recipients)),'Preview the current audience again.',409)
    await quota(db,'news:'+c.id,4,3600000)
    const id=token(12),delivery=[]
    await db.set('bulletin',id,{subject:preview.subject,body:preview.body,by:user,count:recipients.length},c.id)
    for(const email of recipients) delivery.push(await notice(db,email,preview.subject,preview.body,'/student'))
    await db.del('campaignDraft',key)
    await log('course notice',id)
    return {...go(studio(c.id)+'?tab=messages'),delivery}
  }
  check(false,'Unknown learning action.',404)
}
