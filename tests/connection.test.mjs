import test from 'node:test'
import assert from 'node:assert/strict'
import {validConnection} from '../scripts/connect-neon.mjs'
import {checkSite} from '../scripts/live-check.mjs'

test('Setup accepts a matched Neon database path and rejects invalid configuration',()=>{
  const pg='postgresql://example:fake@ep-sample-pooler.eu-west-2.aws.neon.tech/neondb?sslmode=require'
  const auth='https://ep-sample.neonauth.eu-west-2.aws.neon.tech/neondb/auth'
  assert.equal(validConnection(pg,auth),true)
  for (const other of ['bad',auth.replace('https:','http:'),auth+'?foo=bar',auth.replace('/neondb','/another'),auth.replace('neon.tech','example.test')])
    assert.equal(validConnection(pg,other),false)
  assert.equal(validConnection(pg.replace(':fake',''),auth),false)
})
test('Deployment checker requires a connected database and password forms and recovery-only codes',async()=>{
  const fake=(ready,skip='')=>async url=>url.endsWith('health/ready')
    ? Response.json({ok:ready,storage:ready?'connected':'missing',authentication:'configured'})
    : new Response(url.endsWith(skip)&&skip?'Unavailable':url.endsWith('/forgot-password')?'<form data-action="code"></form><form data-action="verify"></form>':
      '<form data-action="'+(url.endsWith('/signup')?'register':'password')+'"><input type="password">'+
      (url.endsWith('/signup')?['student','instructor','business','admin'].map(k=>`<input type="radio" name="workspace" value="${k}" required>`).join(''):'')+'</form>')
  assert.equal(await checkSite(fake(true)),true)
  assert.equal(await checkSite(fake(false)),false)
  assert.equal(await checkSite(fake(true,'/admin')),false)
})
