import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'

test('Hosted sample journey stays separate from live account access',async()=>{
  Object.assign(process.env,{AI4BD_HOSTED:'1',DATABASE_URL:'',NODE_ENV:'test',NEON_AUTH_BASE_URL:'',MAIL_FROM:''})
  const {default:handler}=await import('../src/server.mjs')
  const server=createServer(handler)
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  const base='http://127.0.0.1:'+server.address().port
  let cookie=''
  const post=(move,data={})=>fetch(base+'/actions',{method:'POST',headers:{'Content-Type':'application/json','x-ai4bd':'1',cookie},body:JSON.stringify({action:'tour',move,...data})})
  try{
    assert.match(await (await fetch(base+'/portals')).text(),/Create an account/)
    assert.match(await (await fetch(base+'/signup')).text(),/Create your account/)
    assert.equal((await post('5')).status,409)
    for (const prefix of ['', '/bn']) {
      for (const role of ['student','instructor','business','admin']) {
        const old = await fetch(base+prefix+'/demo/'+role+'?step=1',{redirect:'manual'})
        assert.equal(old.status,308)
        assert.equal(old.headers.get('location'),prefix+'/tour/'+role+'?step=1')
        const page = await (await fetch(base+prefix+'/tour/'+role)).text()
        assert.match(page,/Restart tour/)
        assert.doesNotMatch(page.normalize('NFC'),/demo|ডেমো/iu)
      }
    }
    const targets=['student','student','student','instructor','admin','student']
    for(let i=0;i<6;i++){
      if(i===3)assert.equal((await post('3',{answer:'overall'})).status,400)
      const response=await post(String(i),{answer:'dialect',feedback:'approved'})
      assert.equal(response.status,200)
      assert.equal((await response.json()).path,'/tour/'+targets[i]+'#activity')
      cookie=response.headers.get('set-cookie').split(';')[0]
      assert.equal(cookie,'ai4bd_tour='+(i+1))
    }
    const read=async path=>(await fetch(base+path,{headers:{cookie}})).text()
    assert.match(await read('/tour/student'),/Sample certificate/)
    assert.match(await read('/admin'),/Admin sign in/)
    assert.match(await read('/student'),/Student sign in/)
    assert.equal((await post('reset')).status,200)
    assert.equal((await fetch(base+'/tour/other')).status,404)
  }finally{server.close()}
})
