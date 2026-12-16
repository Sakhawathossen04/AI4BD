// Disposable local demonstration. Never connect the demo to a remote service.
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
if(process.env.VERCEL || process.env.NODE_ENV==='production' || process.env.AI4BD_HOSTED)
  throw Error('Demo is local only')
const folder=mkdtempSync(join(tmpdir(),'ai4bd-demo-'))
process.on('exit',()=>rmSync(folder,{recursive:true,force:true}))
const port=process.env.PORT||3000
const admin='admin@example.test',teacher='instructor@example.test',manager='business@example.test',student='student@example.test'
Object.assign(process.env,{NODE_ENV:'test',ADMIN_EMAIL:admin,DATABASE_URL:'',DB_FILE:join(folder,'demo.db'),
  DEMO_DATA:'true',MAIL_FROM:'',RESEND_API_KEY:'',AI4BD_SITE_URL:'http://localhost:'+port,AI4BD_ENABLE_INDEXING:'false',AI4BD_AI_KEY:''})
const {perform}=await import('../src/actions.mjs')
const {database,hash}=await import('../src/db.mjs')
const db=(await database()).read
for(const [id,name,programme,status] of [["EX-01","Asha Example","AI Product","submitted"],["EX-02","Rafi Example","AI & Machine Learning","review"],["EX-03","Mina Example","Research Fellowship","accepted"]])
  await db.set('sample_case',id,{name,programme,status},'sample')
const send=(user,action,fields={})=>perform({action,...fields},{user,db,ip:'local-demo'})
const act=(user,action,fields={})=>send(user,'lms.'+action,fields)
async function course(mode,title,summary){
  const result=await act(admin,'course',{mode,title,summary,days:'90',capacity:'40',instructor:teacher})
  const cid=result.path.split('/').pop()
  const topics=[
    ['01 · Foundations','Define a measurable question','Choose an outcome you can observe. Write down who benefits, what would count as improvement and how a baseline will be evaluated.'],
    ['02 · Evaluation','Compare results responsibly','Keep a holdout sample separate from development. Compare two approaches using the same metric and report one uncertainty.'],
    ['03 · Communication','Write a handover','Document how a colleague can reproduce the result. Include limitations and a checklist for reviewing mistakes.']
  ]
  let revision=0
  for(const [section,title,body] of topics){
    const quiz=mode==='open'?{}:revision===0?{type:'choice',question:'Which sample is reserved for final evaluation?',options:'Training data\nHoldout data',correct:'2'}:
      revision===1?{type:'written',question:'How would you compare two experiments fairly?'}:{}
    await act(teacher,'lesson',{cid,revision:String(revision++),title,section,body,required:'yes',limit:'3',pass:'70',minutes:'0',...quiz})
  }
  await act(admin,'publish',{cid,revision:String(revision)})
  return cid
}
await send(admin,'role',{role:'instructor',email:teacher})
const cid=await course('team','AI project practice','A three-part workshop for teams running their first evaluation.')
await course('open','Research essentials','Learn to frame a question, evaluate a baseline and document a result.')
await act(admin,'company',{cid,email:manager,name:'Example Research Collective',capacity:'15'})
const org=(await db.list('company',manager))[0].id
const invite='invitee@example.test'
await act(manager,'previewInvites',{org,emails:[student,invite,'fellow@example.test'].join('\n'),days:'60'})
await act(manager,'invite',{org,nonce:(await db.get('invitePreview',hash(manager+org))).nonce})
for(const person of [student,'fellow@example.test']){
  await act(person,'accept',{seat:hash(org+'|'+person),name:person===student?'Demo Student':'Demo Fellow',consent:'yes',share:'yes'})
  const eid=hash(person+'|'+cid)
  const {lessons}=await db.get('course',cid)
  for(const [i,l] of lessons.entries()){
    const base={eid,lesson:l.id}
    await act(person,'done',base)
    if(l.quiz){
      await act(person,'start',base)
      const attempt=(await db.list('attempt',eid)).find(t=>t.lesson===l.id).id
      await act(person,'submit',{...base,attempt,answer:i?'Use the same holdout set and metric.':'2'})
      if(i===1&&person!==student)await act(teacher,'grade',{cid,attempt,score:'95',comment:'Good comparison.'})
    }
    if(i===1&&person===student)break
  }
  if(person!==student)await act(admin,'issue',{eid})
}
const cohort='demo-research-lab',track='research-internship',id=hash(student+'|'+cohort)
await send(student,'apply',{cohort,track,mode:'submit',name:'Demo Student',school:'Example University',skills:'Data analysis',statement:'I want to learn to reproduce results.',hours:'10',consent:'yes'})
await send(admin,'decision',{id,status:'offered',offer:track})
await send(student,'respond',{id,status:'accepted'})
const mentor='mentor@example.test'
await send(admin,'role',{role:'mentor',email:mentor})
await send(admin,'assign',{id,email:mentor})
await send(student,'milestone',{id,stage:'Data & permissions',summary:'Review a public dataset and document allowed uses.',url:'https://example.org/'})
await act(admin,'settings',{cid:hash(cohort+'|'+track).slice(0,20),instructor:teacher,days:'0',revision:'1'})
const localPassword=process.env.AI4BD_DEMO_PASSWORD||'Local demo account only'
for(const email of [admin,student,teacher,manager,mentor,invite,'fellow@example.test']){
  await db.set('account',hash(email),{verifiedAt:Date.now()},email)
  const ch=await send('', 'code',{email,intent:'recovery'})
  await send('', 'verify',{email,challenge:ch.challenge,code:ch.devCode,newPassword:localPassword,confirmPassword:localPassword})
}
console.log('Disposable local demo. Open /login. Test accounts:',admin,student,teacher,manager,mentor,invite)
await import('./serve.mjs')
