import {test, after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const dir=mkdtempSync(join(tmpdir(),'ai4bd-workspaces-'))
const pg=process.env.AI4BD_TEST_PG==='1'?process.env.DATABASE_URL:''
if(pg)assert.match(pg,/^postgres(?:ql)?:\/\/test@127\.0\.0\.1:\d+\/postgres$/)
const root='workspace-owner@example.test'
Object.assign(process.env,{DATABASE_URL:pg,NODE_ENV:'test',AI4BD_HOSTED:'',VERCEL:'',
  DB_FILE:join(dir,'test.db'),ADMIN_EMAIL:root,MAIL_FROM:'',RESEND_API_KEY:'',DEMO_DATA:'false'})
const {database,write,close,hash,token}=await import('../src/db.mjs')
const {default:handler}=await import('../src/server.mjs')
const {roleFor}=await import('../src/catalog.mjs')
const {entrances}=await import('../src/learning.mjs')
const server=createServer(handler)
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port
after(async()=>{
  await new Promise(r=>server.close(r))
  await close()
  rmSync(dir,{recursive:true,force:true})
})
const get=async(path,cookie='',status=200)=>{
  const r=await fetch(base+path,{headers:{cookie}}),html=await r.text()
  assert.equal(r.status,status,path+' '+html.slice(0,100))
  return html
}
const post=async(body,status=200,cookie='')=>{
  const r=await fetch(base+'/actions',{method:'POST',headers:{origin:base,cookie,
    'Content-Type':'application/json','x-ai4bd':'1'},body:JSON.stringify(body)})
  const data=await r.json()
  assert.equal(r.status,status,JSON.stringify(data))
  return {...data,sid:r.headers.get('set-cookie')?.split(';')[0]}
}
const choices={student:'/student',instructor:'/teaching',business:'/business',admin:'/admin'}
const emailFor=key=>'register-'+key+'@example.test'
const secret='Only the workspace fixture'
const registration=workspace=>({action:'register',workspace,name:'New & <Member>',email:emailFor(workspace),
  phone:'+8801712345678',country:'Bangladesh',password:secret,confirmPassword:secret,
  next:choices[workspace],role:'admin',verifiedAt:1})
const directory='/admin?tab=workspaces'
const admin=token(32),director=token(32)
const adminCookie='ai4bd='+admin
const directorEmail='ws-director@example.test'
const legacy='ws-previous@example.test'

test('Legacy classification runs twice without overwriting accounts or existing permissions',async()=>{
  await write(async db=>{
    for(const email of [root,legacy,directorEmail,'ws-teacher@example.test','ws-owner@example.test']){
      await db.set('account',hash(email),{verifiedAt:1234},email)
    }
    await db.set('role',directorEmail,{role:'director'})
    await db.set('role','ws-teacher@example.test',{role:'instructor'})
    await db.set('company','ws-team',{name:'Example team'},'ws-owner@example.test')
    for(const [id,email] of [[admin,root],[director,directorEmail]])
      await db.set('session',hash(id),{expires:Date.now()+600000},email)
  })
  for(let i=0;i<2;i++){
    await close()
    const {read}=await database()
    for(const [email,key] of [[root,'admin'],[legacy,'student'],[directorEmail,'admin'],
      ['ws-teacher@example.test','instructor'],['ws-owner@example.test','business']]){
      const item=await read.signupWorkspace(hash(email))
      assert.equal(item.workspace,key)
      assert.equal(item.source,'inferred')
      assert.equal((await read.get('account',hash(email))).verifiedAt,1234)
    }
  }
})
test('Both locales require a choice, and the sign-in tab carries forward a changeable selection',async()=>{
  for(const prefix of ['','/bn']){
    const blank=await get(prefix+'/signup')
    assert.equal((blank.match(/name="workspace"/g)||[]).length,4)
    assert.doesNotMatch(blank,/name="workspace"[^>]*checked/)
    for(const [key,path] of Object.entries(choices)){
      const target=prefix+'/signup?next='+encodeURIComponent(path)
      assert.ok((await get(prefix+path)).includes('href="'+target+'"'))
      const page=await get(target)
      assert.ok(page.includes('name="workspace" value="'+key+'" required checked'))
      assert.equal((page.match(/name="workspace"[^>]*checked/g)||[]).length,1)
    }
  }
})
test('Missing, malformed or extra workspaces cannot create a partial identity',async()=>{
  const email='ws-invalid@example.test'
  for(const workspace of [undefined,'','teaching','director','__proto__',null,['admin','student'],{}])
    await post({...registration('admin'),workspace,email},400)
  const {read}=await database()
  for(const kind of ['account','credential','profile','contact'])assert.equal(await read.get(kind,hash(email)),null)
  assert.equal(await read.signupWorkspace(hash(email)),null)
})
test('All four choices save one record each, without granting staff, teaching or business access',async()=>{
  const {read}=await database()
  for(const key of Object.keys(choices)){
    const user=emailFor(key)
    const {sid,path}=await post(registration(key))
    assert.equal(path,key==='student'?'/student':'/dashboard')
    const record=await read.signupWorkspace(hash(user))
    assert.equal(record.workspace,key)
    assert.equal(record.source,'signup')
    assert.equal(await roleFor(read,user),'student')
    assert.deepEqual(await entrances(read,user,'student'),{director:false,teaching:false,business:false})
    assert.equal((await read.list('otp',user)).length,0)
    const page=await get('/dashboard',sid)
    assert.equal(page.includes('Access not assigned'),key!=='student')
    await get(directory,sid,403)
    await post({action:'role',email:user,role:'instructor'},403,sid)
    const again=await post({action:'password',identifier:user,password:secret,next:'/admin'})
    assert.equal(again.path,'/dashboard')
    if(key==='admin')await post({...registration('student'),email:user},409)
    assert.equal((await read.signupWorkspace(hash(user))).workspace,key)
  }
})
test('Only the administrator sees grouped records, literal search and assignment status',async()=>{
  await get(directory,'ai4bd='+director,403)
  const guest=await get(directory)
  assert.ok(!guest.includes(emailFor('business')))
  const page=await get(directory,adminCookie)
  assert.match(page,/New &amp; &lt;Member&gt;/)
  assert.match(page,/Inferred from existing access/)
  assert.doesNotMatch(page,/8801712345678|Only the workspace fixture|digest|salt":/)
  for(const key of Object.keys(choices)){
    assert.ok(page.includes(emailFor(key)))
    const filtered=await get(directory+'&section='+key,adminCookie)
    for(const other of Object.keys(choices))
      assert.equal(filtered.includes(emailFor(other)),other===key)
  }
  assert.match(await get('/bn'+directory+'&q=REGISTER-BUSINESS',adminCookie),/register-business@/)
  assert.doesNotMatch(await get(directory+'&q=%25',adminCookie),/register-student@/)
  await get(directory+'&section=staff',adminCookie,400)
  await get(directory+'&page=-1',adminCookie,400)
  const user=emailFor('instructor')
  await post({action:'role',email:user,role:'instructor'},200,adminCookie)
  assert.match(await get(directory+'&q=register-instructor',adminCookie),/Email claim required/)
  await post({action:'password',identifier:user,password:secret},403)
  const ch=await post({action:'code',intent:'recovery',email:user})
  await post({action:'verify',challenge:ch.challenge,email:user,code:ch.devCode,newPassword:secret,confirmPassword:secret})
  const {sid}=await post({action:'password',identifier:user,password:secret,next:'/teaching'})
  assert.doesNotMatch(await get('/dashboard',sid),/Access not assigned/)
  assert.match(await get('/teaching',sid),/Teaching studio/)
  assert.equal((await (await database()).read.signupWorkspace(hash(user))).source,'signup')
  await get(directory,sid,403)
})
test('Workspace persistence shares the account transaction and handles racing submissions',async()=>{
  const email='ws-race@example.test',id=hash(email)
  const responses=await Promise.all(['admin','student'].map(workspace=>fetch(base+'/actions',{method:'POST',
    headers:{origin:base,'Content-Type':'application/json','x-ai4bd':'1'},
    body:JSON.stringify({...registration(workspace),email})})))
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409])
  const {read}=await database()
  assert.equal((await read.workspaceDirectory('',email,1)).rows.length,1)
  const original=(await read.signupWorkspace(id)).workspace
  await assert.rejects(write(async db=>{
    await db.set('profile',id,{name:'Must roll back'},email)
    await db.recordSignup(id,original==='student'?'admin':'student')
  }),/already exists/)
  assert.equal((await read.get('profile',id)).name,'New & <Member>')
  await close()
  const {read:reopened}=await database()
  assert.equal((await reopened.signupWorkspace(id)).workspace,original)
  assert.equal((await reopened.workspaceDirectory('',email,1)).rows.length,1)
})
