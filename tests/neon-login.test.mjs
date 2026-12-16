import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('Managed OTP checks identity, expiry, attempt limits and session isolation', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ai4bd-otp-'))
  Object.assign(process.env, {
    NODE_ENV:'test', VERCEL:'', AI4BD_HOSTED:'', DATABASE_URL:'',
    DB_FILE:join(dir,'login.db'), RESEND_API_KEY:'', MAIL_FROM:'',
    AI4BD_SITE_URL:'https://school.example.test',
    NEON_AUTH_BASE_URL:'https://auth.example.test/neondb/auth/',
  })
  const { write, close } = await import('../src/db.mjs')
  const { sendNeonCode, verifyNeonCode } = await import('../src/neon-login.mjs')
  const original = globalThis.fetch
  const email='user@example.test'
  let remoteEmail=email, calls=0
  try {
    globalThis.fetch=async (url,options)=>{
      calls++
      assert.equal(options.headers.Origin,process.env.AI4BD_SITE_URL)
      assert.equal(options.redirect,'error')
      assert.equal(url.host,'auth.example.test')
      const body=JSON.parse(options.body)
      if (url.pathname.endsWith('/send-verification-otp')) {
        assert.deepEqual(body,{email,type:'sign-in'})
        return Response.json({success:true})
      }
      assert.equal(url.pathname,'/neondb/auth/sign-in/email-otp')
      assert.equal(body.email,email)
      return body.otp==='123456'
        ? Response.json({user:{email:remoteEmail,id:'sample',emailVerified:true}})
        : Response.json({error:true},{status:400})
    }
    await sendNeonCode(email)
    const record={provider:'neon',expires:Date.now()+60000,tries:0}
    await write(db=>db.set('otp','one',record,email))
    await write(db=>db.set('otp','two',{...record,expires:1},email))
    await assert.rejects(verifyNeonCode('one','other@example.test','123456'),/new code/)
    await assert.rejects(verifyNeonCode('two',email,'123456'),/new code/)
    assert.equal(calls,1)
    await assert.rejects(verifyNeonCode('one',email,'000000'),/incorrect/)
    remoteEmail='other@example.test'
    await assert.rejects(verifyNeonCode('one',email,'123456'),/could not be verified/)
    remoteEmail=email
    await verifyNeonCode('one',email,'123456')
    for(let i=0;i<2;i++)await assert.rejects(verifyNeonCode('one',email,'111111'),/incorrect/)
    await assert.rejects(verifyNeonCode('one',email,'123456'),/new code/)
  } finally {
    globalThis.fetch=original
    await close()
    rmSync(dir,{recursive:true,force:true})
  }
})
