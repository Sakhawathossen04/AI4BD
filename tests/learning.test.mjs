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

