import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { spawnSync } from 'node:child_process'
const env = process.env
const pg = env.AI4BD_TEST_PG === '1' ? env.DATABASE_URL : ''
if (pg)
  assert.match(pg, /^postgres(?:ql)?:\/\/test@127\.0\.0\.1:\d+\/postgres$/)
Object.assign(env, {
  NODE_ENV: 'test',
  DATABASE_URL: pg,
  ADMIN_EMAIL: 'staff-hosted@example.test',
  AI4BD_ENABLE_INDEXING: 'true',
  VERCEL_ENV: 'preview',
  DEMO_DATA: 'true',
  VERCEL: '',
  MAIL_FROM: 'AI4BD <test@example.test>',
  RESEND_API_KEY: 'mocked-in-this-test',
})
const { default: handler } = await import('../api/site.js')
const { cfg, practice, close } = await import('../src/db.mjs')
const server = createServer(handler)
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const address = 'http://127.0.0.1:' + server.address().port
const nativeFetch = globalThis.fetch
const captured = []
globalThis.fetch = async (url, o) => {
  if (url === 'https://api.resend.com/emails') {
    captured.push(JSON.parse(o.body))
    return Response.json({ id: 'mock-delivery' })
  }
  throw new Error('Unexpected outbound request')
}
const action = (data) =>
  nativeFetch(address + '/api/site?__route=actions', {
    method: 'POST',
    headers: { 'X-AI4BD': '1', 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
after(async () => {
  globalThis.fetch = nativeFetch
  await new Promise((r) => server.close(r))
  await close()
})
test('Hosted endpoint disables practice intakes, local codes and preview indexing', async () => {
  assert.equal(practice, false)
  assert.equal(cfg.demo, false)
  assert.equal(cfg.index, false)
  const r = await nativeFetch(address + '/api/site?__route=apply')
  assert.equal(r.status, 200)
  const html = await r.text()
  assert.match(html, /Next intake to be announced/)
  assert.doesNotMatch(html, /Practice intake|demo-research-lab/)
  const email = 'staff-hosted@example.test'
  const request = await action({ action: 'code',intent:'recovery', email })
  const data = await request.json()
  assert.equal(data.devCode, undefined)
  if (!pg) {
    assert.equal(request.status, 503)
    assert.equal(captured.length, 0)
    return
  }
  assert.ok(data.challenge)
  const code = captured.at(-1).text.match(/\b[0-9]{8}\b/)[0]
  const verify = await action({
    action: 'verify',
    email,
    challenge: data.challenge, newPassword:'hosted test recovery pass',confirmPassword:'hosted test recovery pass',
    code,
  })
  assert.equal(verify.status, 200)
  const login=await action({action:'password',identifier:email,password:'hosted test recovery pass'})
  assert.equal(captured.length,1)
  assert.match(
    login.headers.get('set-cookie'),
    /HttpOnly; SameSite=Lax; Max-Age=604800; Secure/,
  )
  const r2 = await nativeFetch(
    address + '/api/site?__route=admin&tab=content',
    { headers: { cookie: login.headers.get('set-cookie').split(';')[0] } },
  )
  assert.match(await r2.text(), /Create entry/)
})
test('Missing sender configuration only disables recovery', () => {
  const r = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      "import {canSign,canRecover,practice,cfg} from './src/db.mjs'; if(!canSign||canRecover||practice||cfg.demo)process.exit(1)",
    ],
    {
      env: {
        ...env,
        AI4BD_HOSTED: '1',
        DATABASE_URL: 'postgres://test@127.0.0.1:5432/test',
        NEON_AUTH_BASE_URL:'', MAIL_FROM: '',
        RESEND_API_KEY: '',
      },
    },
  )
  assert.equal(r.status, 0)
})
test('Hosted health probe reflects storage and never returns identities or secrets', async()=>{
  const response=await nativeFetch(address+'/api/site?__route=health/ready')
  const result=await response.json()
  assert.equal(response.status,pg?200:503)
  assert.equal(result.storage,pg?'connected':'missing')
  assert.equal(result.authentication,pg?'configured':'unavailable')
  assert.doesNotMatch(JSON.stringify(result),/postgres:|example\.test|mocked-in-this-test|@/)
})
test('Vercel Postgres aliases work and invalid configuration never enables local fallback',()=>{
  for (const [url,expected] of [['postgresql://sample:fake@db.example.test/app',true],['bad-url',false]]) {
    const child=spawnSync(process.execPath,['--input-type=module','-e',
      "import {canSign,practice,enabled} from './src/db.mjs';console.log(JSON.stringify([canSign,practice,enabled]))"],
      {env:{...env,VERCEL:'1',DATABASE_URL:'',POSTGRES_URL:url,MAIL_FROM:'',RESEND_API_KEY:'',
      NEON_AUTH_BASE_URL:'https://auth.example.test/neondb/auth',AI4BD_SITE_URL:'https://example.test'}})
    assert.deepEqual(JSON.parse(child.stdout),[expected,false,expected])
  }
})
