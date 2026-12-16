import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

test('Assistant checks consent and assignment, omits quiz keys and never publishes',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'ai4bd-tutor-'))
  Object.assign(process.env,{
    NODE_ENV:'test',DATABASE_URL:'',VERCEL:'',AI4BD_HOSTED:'',MAIL_FROM:'',RESEND_API_KEY:'',
    ADMIN_EMAIL:'ops@example.test',DB_FILE:join(dir,'test.db'),AI4BD_AI_ENDPOINT:'https://example.invalid/chat',
    AI4BD_AI_KEY:'offline-test-only',AI4BD_AI_MODEL:'offline-example'
  })
  const {write,close,database}=await import('../src/db.mjs')
  const {perform}=await import('../src/actions.mjs')
  const original=globalThis.fetch,requests=[]
  try {
    globalThis.fetch=async (url,args)=>{
      assert.equal(url,'https://example.invalid/chat')
      requests.push(args.body)
      return Response.json({choices:[{message:{content:'Review this practice example.'}}]})
    }
    const teacher='teacher@example.test',user='student@example.test'
    await write(async db=>{
      await db.set('course','cid',{instructor:teacher})
      await db.set('release','cid-1',{lessons:[{id:'one',body:'Topic example',quiz:{correct:'HIDDEN'}}]},'cid')
      await db.set('enrol','entry',{release:'cid-1',name:'PRIVATE'},user)
    })
    const form={action:'assist.lesson',eid:'entry',lesson:'one',consent:'yes',prompt:'Explain the example.'}
    await assert.rejects(perform({...form,consent:'no'},{user}),/sharing/)
    await assert.rejects(perform(form,{user:teacher}),/access/)
    assert.equal(requests.length,0)
    const answer=await perform(form,{user})
    assert.match(answer.message,/Review this practice/)
    assert.match(requests[0],/Topic example/)
    assert.doesNotMatch(requests[0],/HIDDEN|PRIVATE|student@example/)
    const draft={...form,action:'assist.draft',kind:'question',cid:'cid'}
    await assert.rejects(perform(draft,{user}),/Teaching access/)
    await perform(draft,{user:teacher})
    assert.equal(requests.length,2)
    assert.equal((await (await database()).read.list('release')).length,1)
  } finally {
    globalThis.fetch=original
    await close()
    rmSync(dir,{recursive:true,force:true})
  }
})
