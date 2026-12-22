import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const env = process.env,
  folder = mkdtempSync(join(tmpdir(), 'ai4bd-portal-test-'))
const pg = env.AI4BD_TEST_PG === '1' ? env.DATABASE_URL : ''
if (pg)
  assert.match(pg, /^postgres(?:ql)?:\/\/test@127\.0\.0\.1:\d+\/postgres$/)
Object.assign(env, {
  NODE_ENV: 'test',
  AI4BD_HOSTED: '',
  VERCEL: '',
  DATABASE_URL: pg,
  DB_FILE: join(folder, 'test.db'),
  DEMO_DATA: 'true',
  RESEND_API_KEY: '',
  MAIL_FROM: '',
  ADMIN_EMAIL: 'ops-portal@example.test',
  AI4BD_SITE_URL: 'https://example.test',
  AI4BD_ENABLE_INDEXING: 'true',
  VERCEL_ENV: '',
})
const { default: handler } = await import('../src/server.mjs')
const { hash, database, close } = await import('../src/db.mjs')
const server = createServer(handler)
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port
after(async () => {
  await new Promise((r) => server.close(r))
  await close()
  rmSync(folder, { recursive: true, force: true })
})
const get = async (path, cookie = '', code = 200) => {
  const res = await fetch(base + path, { headers: { cookie } })
  const html = await res.text()
  assert.equal(res.status, code, path + ' ' + html.slice(0, 110))
  return html
}
const post = async (body, cookie = '', code = 200, origin = base) => {
  const res = await fetch(base + '/actions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-AI4BD': '1',
      cookie,
      origin,
    },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (code)
    assert.equal(
      res.status,
      code,
      JSON.stringify({ action: body.action, data }),
    )
  return {
    ...data,
    http: res.status,
    sid: res.headers.get('set-cookie')?.split(';')[0],
  }
}
async function login(email) {
  const {write,hash}=await import('../src/db.mjs')
  const password='Local fixture for '+email
  await write(async db=>{
    if(!await db.get('account',hash(email)))await db.set('account',hash(email),{verifiedAt:Date.now()},email)
  })
  const challenge=await post({action:'code',email,intent:'recovery'})
  await post({action:'verify',email,challenge:challenge.challenge,code:challenge.devCode,newPassword:password,confirmPassword:password})
  const result=await post({action:'password',identifier:email,password})
  assert.ok(result.sid&&!result.challenge)
  return result.sid
}
const [ops,teacher,boss,user,other]=await Promise.all(['ops-portal','teacher-x','manager-x','learner-x','unrelated-x'].map(name=>login(name+'@example.test')))
const db=(await database()).read
const act=(action,fields,who=ops,code=200)=>post({action:'lms.'+action,...fields},who,code)
const email='learner-x@example.test'
const instructor='teacher-x@example.test'
const create=async (mode,capacity='5')=>(await act('course',{title:'Responsible evaluation',summary:'A short course',mode,days:'45',capacity,instructor})).path.split('/').at(-1)
const lesson={section:'First steps',title:'Methods',body:'Check the baseline.',required:'yes',limit:'2',minutes:'30',pass:'75'}
test('Login choices, private views, direct enrolment, immutable releases and seat concurrency',async()=>{
  for(const route of ['/dashboard','/student','/teaching','/business','/admin/learning','/dashboard/certificates']){
    assert.match(await get(route),/Account access/)
    assert.match(await get(route),/Business customer/)
  }
  for(const path of ['/admin/learning','/admin/learning?tab=courses','/admin/learning?tab=companies','/admin/learning?tab=completion','/bn/admin/learning'])
    await get(path,ops)
  await get('/admin/learning',teacher,403)
  for (const [path,label] of [['student','Student'],['business','Business'],['teaching','Instructor'],['admin','Admin']]){
    const page=await get('/api/site?__route='+path+'&_vercel_share=test-marker&tab=people')
    assert.ok(page.includes('<h1>'+label+' sign in</h1>'))
    assert.doesNotMatch(page,/test-marker/)
    assert.ok(page.includes('/'+path+'?tab=people'))
  }
  const cid=await create('open','1')
  await act('lesson',{cid,revision:'0',...lesson},other,403)
  await act('lesson',{cid,revision:'0',...lesson},teacher)
  await act('lesson',{cid,revision:'0',...lesson},teacher,409)
  assert.doesNotMatch(await get('/student',user),/Responsible evaluation/)
  await act('publish',{cid,revision:'1'},teacher,403)
  await act('publish',{cid,revision:'1'})
  const body={action:'lms.join',cid,name:'Learner',consent:'yes'}
  const results=await Promise.all([post(body,user,0),post(body,other,0)])
  assert.deepEqual(results.map(r=>r.http).sort(),[200,409])
  const index=results.findIndex(r=>r.http===200),winner=[user,other][index]
  const path=results[index].path
  const dashboard=await get('/dashboard',winner)
  assert.match(dashboard,/Open lesson/)
  const target=dashboard.match(/href="(\/student\/[^"]+)">Open lesson/)[1]
  assert.ok(target.startsWith(path+'/'))
  assert.match(await get(target,winner),/Check the baseline/)
  assert.doesNotMatch(await get('/dashboard',[other,user][index]),/Check the baseline|Open lesson/)
  await get(path,[other,user][index],404)
  await act('lesson',{cid,revision:'2',...lesson,title:'Second edition only'},teacher)
  await act('publish',{cid,revision:'3'})
  assert.doesNotMatch(await get(path,winner),/Second edition only/)
  assert.match(await get('/teaching/'+cid+'?tab=preview',teacher),/Second edition only/)
  await act('settings',{cid,instructor:'different@example.test',revision:'4',days:'60'})
  await get('/teaching/'+cid,teacher,403)
})
test('Team invitation, isolation, duration, timed quizzes, marking, consent, PDF data and revocation',async()=>{
  const cid=await create('team','10')
  await act('lesson',{cid,...lesson,revision:'0',type:'choice',question:'Pick a number',options:'Blue\nTwo',correct:'2'},teacher)
  await act('lesson',{cid,...lesson,revision:'1',title:'Report',type:'written',question:'Describe the study.'},teacher)
  await act('publish',{cid,revision:'2'})
  await act('join',{cid,consent:'yes',name:'X'},user,403)
  await act('company',{cid,name:'Team A',email:'manager-x@example.test',capacity:'3'})
  const org=(await db.list('company','manager-x@example.test'))[0].id
  const url='/business/'+org
  await get(url,user,403)
  assert.match(await get('/business',boss),/Team A/)
  await act('previewInvites',{org,emails:email,days:'5'},other,403)
  await act('previewInvites',{org,emails:email+'\n'+email,days:'5'},boss)
  const preview=await db.get('invitePreview',hash('manager-x@example.test'+org))
  assert.equal(preview.fresh.length,1)
  await get(url+'?preview=yes',boss)
  await act('invite',{org,nonce:preview.nonce},boss)
  await act('invite',{org,nonce:preview.nonce},boss,409)
  const seat=hash(org+'|'+email)
  const accept={seat,consent:'yes',name:'Private Name'}
  await act('accept',accept,other,403)
  await act('accept',accept,user)
  await act('accept',accept,user,403)
  const eid=hash(email+'|'+cid)
  const [first,last]=(await db.get('course',cid)).lessons
  const path='/student/'+eid
  await get(path,boss,404)
  assert.doesNotMatch(await get(path,user),/name="correct"/)
  await act('issue',{eid},ops,409)
  for(const item of [first,last]){
    const part={eid,lesson:item.id}
    await act('done',part,other,403)
    await act('done',part,user)
    await act('done',part,user)
    await act('start',part,user)
    await act('start',part,user,409)
    const attempt=(await db.list('attempt',eid)).find(x=>x.lesson===item.id).id
    const answer=item===first?'2':'PRIVATE WRITTEN ANSWER'
    assert.match(await get(path+'/'+item.id,user),/Your answer|Your response/)
    await act('submit',{...part,attempt,answer},user)
    await act('submit',{...part,attempt,answer},user,409)
    if(item===last){
      assert.match(await get('/teaching/'+cid+'?tab=reviews',teacher),/PRIVATE WRITTEN ANSWER/)
      assert.doesNotMatch(await get(url,boss),/PRIVATE WRITTEN ANSWER/)
      await act('issue',{eid},ops,409)
      const grade={cid,attempt,score:'90',comment:'Well done'}
      await act('grade',grade,boss,403)
      await act('grade',grade,teacher)
      await act('grade',grade,teacher,409)
    }
  }
  assert.equal((await db.get('enrol',eid)).done.length,2)
  await act('issue',{eid},teacher,403)
  await act('issue',{eid})
  await act('issue',{eid},ops,409)
  const cert='/dashboard/certificates',code=(await db.get('credential',eid)).code
  assert.match(await get(cert,user),/Download PDF/)
  assert.doesNotMatch(await get(url,boss),/Private Name|data-certificate/)
  assert.doesNotMatch(await get('/verify/'+code),/Private Name|learner-x/)
  await act('sharing',{eid,share:'yes',showName:'yes'},user)
  assert.match(await get(url,boss),/data-archive/)
  assert.match(await get('/verify/'+code),/Private Name/)
  await act('revoke',{eid,code,reason:'Name correction'})
  assert.match(await get('/verify/'+code),/Certificate revoked/)
  await act('issue',{eid,name:'New name'})
  assert.match(await get('/verify/'+code),/Certificate revoked/)
  await act('renew',{org,seat,days:'14'},boss)
  await act('remove',{org,seat},other,403)
  await act('remove',{org,seat},boss)
  await get(path,user,404)
  assert.doesNotMatch(await get(url,boss),/data-certificate/)
})
test('Course-scoped communication, import preview and draft visibility',async()=>{
  const cid=await create('open')
  const fields={cid,revision:'0',rows:'Module A\tA title\tSome text\nModule A\tB title\tOther text'}
  await act('import',fields,teacher)
  assert.match(await get('/teaching/'+cid+'?preview=import',teacher),/Review import/)
  await act('applyImport',fields,teacher)
  await act('import',{...fields,revision:'1'},teacher)
  await act('applyImport',{cid,revision:'1'},teacher)
  assert.equal((await db.get('course',cid)).lessons.length,2)
  await act('publish',{cid,revision:'2'})
  const room=await act('join',{cid,consent:'yes',name:'Sam'},user)
  await act('announce',{cid,subject:'Tomorrow',body:'New seminar'},other,403)
  await act('announce',{cid,subject:'Tomorrow',body:'New seminar'},teacher)
  const {nonce}=await db.get('campaignDraft',hash(instructor+cid))
  await act('send',{cid,nonce},teacher)
  await act('send',{cid,nonce},teacher,409)
  assert.match(await get(room.path,user),/New seminar/)
  for(const page of ['/dashboard','/student','/bn/student','/teaching','/teaching/'+cid,'/teaching/'+cid+'?tab=people','/teaching/'+cid+'?tab=messages'])
    await get(page,page.includes('teaching')?teacher:user)
})

test('Accepted internship starts four research stages and requires independent sign-off',async()=>{
  const cohort='demo-research-lab',track='research-internship',id=hash(email+'|'+cohort)
  await post({action:'apply',cohort,track,mode:'submit',consent:'yes',name:'Lab Intern',school:'Example',skills:'Research',statement:'Learn',hours:'6'},user)
  await post({action:'decision',id,status:'offered',offer:track},ops)
  await post({action:'respond',id,status:'accepted'},user)
  await post({action:'respond',id,status:'accepted'},user,409)
  const eid=(await db.get('learningLink',id)).enrol
  const e=await db.get('enrol',eid),release=await db.get('release',e.release)
  assert.equal(release.stages.length,4)
  const route='/workspace/'+e.reference
  assert.match(await get(route,user),/Learning &amp; quizzes/)
  await get(route,teacher,404)
  await act('attach',{app:id},ops,409)
  for(const lesson of release.lessons)await act('done',{eid,lesson:lesson.id},user)
  await act('issue',{eid},ops,409)
  const evidence={action:'milestone',id,url:'https://example.org/report',summary:'Demo test'}
  await post({...evidence,stage:'Prototype'},user,400)
  for(const stage of release.stages){
    await post({...evidence,stage},user)
    const review={action:'assessment',id,workId:hash(id+'|'+stage),status:'Approved',version:'1',comment:'Reviewed'}
    await post(review,teacher,403)
    await post(review,ops)
    await post(review,ops,409)
  }
  await act('issue',{eid})
  assert.match(await get('/dashboard/certificates',user),/Download PDF/)
  assert.match(await get('/student/'+eid,user),/4\/4 milestones approved/)
})
test('Instructor creates a private draft. Course reminders run once and released data survives reconnection',async()=>{
  await post({action:'role',email:instructor,role:'instructor'},ops)
  const cid=(await act('course',{title:'Reminder test',summary:'Calendar',mode:'open',days:'10',capacity:'3',instructor:'another@example.test'},teacher)).path.split('/').pop()
  assert.equal((await db.get('course',cid)).instructor,instructor)
  await get('/admin',teacher,403)
  await act('lesson',{...lesson,cid,revision:'0'},teacher)
  await act('publish',{cid,revision:'1'},teacher,403)
  await act('publish',{cid,revision:'1'})
  const due=new Date(Date.now()+3600000).toISOString()
  await act('settings',{cid,instructor,revision:'2',days:'10',due})
  const {path}=await act('join',{cid,consent:'yes',name:'Test'},user)
  const {write}=await import('../src/db.mjs')
  const {reminders}=await import('../src/reminders.mjs')
  assert.ok(await write(tx=>reminders(tx))>=1)
  assert.equal(await write(tx=>reminders(tx)),0)
  await get('/api/cron',user,403)
  const eid=path.split('/').pop(),rec=await db.get('enrol',eid)
  const change={eid,changed:rec.changed,expires:new Date(Date.now()-86400000).toISOString(),reason:'Access-test'}
  await act('access',change,teacher,403)
  await act('access',change,ops)
  assert.match(await get(path,user),/Access expired/)
  await act('done',{eid,lesson:(await db.get('course',cid)).lessons[0].id},user,403)
  await close()
  assert.match(await get(path,user),/Reminder test/)
})


test('Public pilot: enrol, work privately, receive feedback, improve, certify and revoke',async()=>{
  const {installPilot,slug:cid,coursePath}=await import('../src/marketing-course.mjs')
  const {write}=await import('../src/db.mjs')
  const db=(await database()).read
  assert.equal(await write(installPilot),true)
  assert.equal(await write(installPilot),false)
  const catalog=await get('/learn')
  assert.match(catalog,/id="courses"/)
  assert.match(catalog,/AI Search &amp; Marketing Workflows/)
  assert.match(await get('/bn'+coursePath),/চার|৪|ঘণ্টা/)
  assert.match(await get(coursePath),/20 of 20 places left/)
  assert.match(await get('/programs/ai-marketing'),/learn\/courses\/ai-search-marketing/)
  assert.match(await get('/search?q=workflows'),/learn\/courses\/ai-search-marketing/)
  const target='/student?course='+cid
  const loginPage=await get('/login?next='+encodeURIComponent(target))
  assert.ok(loginPage.includes('name="next" value="'+target+'"'))
  const signup=await post({action:'register',workspace:'student',email:'bilingual@example.test',name:'Student Tester',phone:'+880 1700000000',country:'Bangladesh',password:'My test password 123!',confirmPassword:'My test password 123!',next:target})
  assert.equal(signup.path,target)
  const who=signup.sid
  assert.match(await get(target,who),/Enrol for free/)
  await act('join',{cid,name:'New learner'},who,400)
  const join={cid,consent:'yes',name:'New learner'}
  const path=(await act('join',join,who)).path
  const eid=path.split('/').at(-1)
  await act('join',join,who,409)
  assert.match(await get(coursePath),/19 of 20 places left/)
  await act('teamCopy',{cid,capacity:'10'},user,403)
  const teamId=(await act('teamCopy',{cid,capacity:'10'})).path.split('/').at(-1)
  const teamDraft=await db.get('course',teamId)
  assert.equal(teamDraft.lessons.length,4)
  assert.equal(teamDraft.mode,'team')
  assert.equal(teamDraft.published,'')
  await act('publish',{cid:teamId,revision:'0'})
  await get('/learn/courses/'+teamId,'',404)
  await act('join',{...join,cid:teamId},user,403)
  assert.match(await get(target,who),/Shalik casebook/)
  assert.match(await get('/bn'+path,who),/শালিকের নমুনা/)
  const props={eid,lesson:'unit-4'}
  await act('practice',{eid,response:'conditional'},who,409)
  await act('start',props,who,409)
  await act('done',props,who,409)
  const close={cid,days:'0',instructor,revision:'1',closed:'yes'}
  await act('settings',close)
  await get(coursePath,'',404)
  await act('join',join,user,403)
  assert.match(await get(target,who),/Shalik casebook/)
  await act('settings',{...close,closed:'',revision:'2'})
  for(let i=1;i<=3;i++){
    const next=await act('done',{eid,lesson:'unit-'+i,advance:'yes'},who)
    assert.equal(next.path,path+'/unit-'+(i+1))
  }
  const report=path+'/unit-4', marking='/teaching/'+cid+'?tab=reviews'
  const draft='Private audit <example> বাংলা'
  for(let i=1;i<=2;i++){
    await act('start',props,who)
    const attempt=(await db.list('attempt',eid)).find(x=>x.number===i).id
    const data={...props,attempt,answer:draft}
    await act('draft',data,other,403)
    await act('draft',data,who)
    assert.match(await get(report,who),/Private audit &lt;example&gt;/)
    if(i===1)assert.doesNotMatch(await get(marking,teacher),/Private audit/)
    await act('submit',{...data,answer:'A'.repeat(4001)},who,400)
    await act('submit',data,who)
    await act('submit',data,who,409)
    await act('start',props,who,409)
    assert.match(await get('/student',who),/Review pending/)
    if(i===1){
      assert.match(await get(report,who),/Optional skill check/)
      await act('practice',{eid,response:'conditional'},who)
      await act('practice',{eid,response:'full'},who,409)
      assert.match(await get(report,who),/Correct\./)
    }
    assert.match(await get('/admin/learning',ops),/Written work to mark/)
    assert.match(await get(marking,teacher),/name="mark3"/)
    await get(report,other,404)
    await act('issue',{eid},ops,409)
    const grade={cid,attempt,mark0:'24',mark1:'15',mark2:i===1?'10':'25',mark3:'15',score:'100',comment:'Check approval steps.'}
    await act('grade',grade,other,403)
    await act('grade',{...grade,mark0:'31'},teacher,400)
    await act('grade',grade,teacher)
    const html=await get(report,who)
    assert.ok(html.includes(i===1?'64 / 100':'79 / 100'))
    assert.ok(html.includes('Check approval steps.'))
    assert.doesNotMatch(await get(coursePath),/Private audit|mark0|Check approval|bilingual@example/)
  }
  await act('issue',{eid},ops,409)
  assert.equal((await act('done',{...props,advance:'yes'},who)).path,'/dashboard/certificates')
  await act('issue',{eid},teacher,403)
  await act('issue',{eid},ops)
  const code=(await db.get('credential',eid)).code
  assert.match(await get('/dashboard/certificates',who),/Download PDF/)
  assert.doesNotMatch(await get('/verify/'+code),/New learner/)
  await act('revoke',{eid,code,reason:'Testing'},ops)
  assert.match(await get('/verify/'+code),/Certificate revoked/)
  assert.match(await get('/teaching/'+cid+'?tab=people',teacher),/2 \/ 2 \(100%\)/)
  await act('description',{cid,revision:'3',title:'Hidden edition',summary:'Staff preview only'},teacher)
  assert.doesNotMatch(await get(coursePath),/Hidden edition|Staff preview only/)
  const e2=(await act('join',join,other)).path.split('/').at(-1)
  for(let i=1;i<=3;i++)await act('done',{eid:e2,lesson:'unit-'+i},other)
  const retry={eid:e2,lesson:'unit-4'}
  for(let n=1;n<=3;n++){
    await act('start',retry,other)
    const attempt=(await db.list('attempt',e2)).find(a=>a.number===n).id
    await act('submit',{...retry,attempt,answer:'Missing evidence'},other)
    await act('grade',{cid,attempt,mark0:'1',mark1:'1',mark2:'1',mark3:'1',comment:'Missing source.'},teacher)
  }
  await act('start',retry,other,409)
  assert.match(await get('/student/'+e2,other),/All attempts used/)
})
