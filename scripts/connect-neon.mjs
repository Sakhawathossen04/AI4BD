// Owner-operated setup. Use the Vercel CLI's normal local login.
// The CLI receives each value on stdin. Never write secrets to the repository.
import { spawnSync } from 'node:child_process'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { pathToFileURL } from 'node:url'
import { checkSite, origin } from './live-check.mjs'

const project='prj_hIzQuATi9y9uwj17Auh7xmD6MZOy'
const team='team_Bc5cWqzj1iOEjy8OPD0lQaTV'
const scope='sakhawathossen04s-projects'

export function validConnection(pg,auth){
  if(!URL.canParse(pg)||!URL.canParse(auth)) return false
  const d=new URL(pg), a=new URL(auth)
  return ['postgresql:','postgres:'].includes(d.protocol) &&
    d.hostname.endsWith('.neon.tech') && !!d.password && !!d.username &&
    !d.hash && (!d.port || d.port==='5432') && d.pathname.length>1 &&
    a.protocol==='https:' && a.hostname.endsWith('.neon.tech') && !a.port &&
    !a.username && !a.password && !a.search && !a.hash &&
    a.pathname.replace(/\/$/,'')===d.pathname+'/auth'
}
function cli(args,value){
  // Only static arguments go through cmd.exe. No user data goes on the command line.
  const windows = process.platform==='win32'
  const cmd=windows?'cmd.exe':'npx'
  const terms=['--yes','vercel',...args]
  const params=windows?['/d','/s','/c','npx '+terms.join(' ')]:terms
  const result=spawnSync(cmd,params,{
    stdio:value===undefined?'inherit':['pipe','ignore','ignore'],
    input:value,env:{...process.env,VERCEL_PROJECT_ID:project,VERCEL_ORG_ID:team},
    windowsHide:false,
  })
  return result.status===0
}
async function prompt(label,secret=false){
  if(!process.stdin.isTTY) throw Error('Use a private interactive terminal.')
  const out=secret?new Writable({write(_data,_format,done){done()}}):process.stdout
  const rl=createInterface({input:process.stdin,output:out,terminal:true,historySize:0})
  process.stdout.write(label)
  try{ return (await rl.question('')).trim() }
  finally {rl.close();if(secret)console.log()}
}
async function setup(){
  if(Number(process.versions.node.split('.')[0])<24) throw Error('Install Node.js 24 LTS first.')
  console.log('Target: '+origin+' · '+scope+' / ai4bd · production only')
  console.log('Requires an existing Neon Free project with email OTP enabled and the site origin trusted.')
  if(!cli(['whoami']) && !cli(['login'])) throw Error('Vercel login did not complete.')
  if(!cli(['env','ls','production','--scope',scope])) throw Error('Cannot access this Vercel project.')
  const pg=await prompt('Neon pooled DATABASE_URL (hidden): ',true)
  const auth=await prompt('Neon Auth URL ending in /auth (hidden): ',true)
  if(!validConnection(pg,auth)) throw Error('Check both Neon URLs. Use the same database and branch.')
  const answer=await prompt('Initialise the database, replace DATABASE_URL and NEON_AUTH_BASE_URL, then redeploy ai4bd? Type CONNECT: ')
  if(answer!=='CONNECT') return console.log('Cancelled. No changes made.')
  const check=spawnSync(process.execPath,['scripts/init.mjs'],{
    env:{...process.env,AI4BD_HOSTED:'1',DATABASE_URL:pg},stdio:'ignore',timeout:45000
  })
  if(check.status!==0) throw Error('Database preflight failed. Check npm ci, Neon access and database permissions. Vercel unchanged.')
  for(const [key,value] of [['DATABASE_URL',pg],['NEON_AUTH_BASE_URL',auth]]) {
    if(!cli(['env','add',key,'production','--sensitive','--force','--scope',scope],value))
      throw Error('Could not set '+key+'. Check Production environment settings. No redeploy started.')
    console.log('Updated '+key)
  }
  if(!cli(['redeploy',origin,'--scope',scope]))
    throw Error('Redeploy the current production build in Vercel, then run npm run check:live.')
  if(!await checkSite()) throw Error('Readiness is incomplete. Confirm the production deployment and both variables.')
  console.log('All sign-in forms available. Recovery codes are available at '+origin+'/forgot-password.')
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  setup().catch(error=>{
    console.error(error.constructor===Error && !/https?:|postgres:|postgresql:|@/i.test(error.message)
      ?error.message:'Setup did not finish. Check the connection and Vercel deployment.')
    process.exitCode=1
  })
}
