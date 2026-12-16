import {returnPath,withReturn} from './return-path.mjs'
import { scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { live, canSign, canMail, check, hash, token, otp, write, deliver, practice, neonLogin, database } from './db.mjs'
import { roleFor } from './catalog.mjs'
import { sendNeonCode, verifyNeonCode } from './neon-login.mjs'

export const occupations = ['Student','Professional','Researcher','Educator','Other']
export const interests = ['AI & Machine Learning','AI Product','AI for Everyone / Marketing','Research & development','Career development','Other']
export function memberDetails(data) {
  const required = (key, limit) => {
    const value = typeof data[key] === 'string' ? data[key].trim() : ''
    check(value.length > 0 && value.length <= limit, 'Check the '+key+' field.')
    return value
  }
  const name = required('name',110), country = required('country',80)
  const phone = required('phone',32).replace(/[ ()-]/g,'')
  check(/^\+[1-9]\d{7,14}$/.test(phone),'Include the country code, e.g. +8801712345678.')
  const occupation = required('occupation',40), interest = required('interest',80)
  check(occupations.includes(occupation) && interests.includes(interest),'Select a listed status and interest.')
  const institution = String(data.institution || '').trim()
  check(institution.length <= 180 && (occupation!=='Student'||institution),'Please enter your institution.')
  return {name, phone, country, occupation, institution, interest}
}

const derive = promisify(scrypt)
const digest = (secret,salt) => derive(secret,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})
const wrong = 'Email or password incorrect. You can also reset your password.'
const invalid = 'Code incorrect or expired. Request another code if needed.'
async function privileged(db,email){
  return await roleFor(db,email)!=='student' ||
    (await db.list('company',email)).some(x=>!x.disabled) ||
    (await db.list('course')).some(x=>x.instructor===email)
}
async function needsStep(db,email,cred){
  return !!cred && (cred.step || await privileged(db,email))
}
export async function securityInfo(db,email){
  const cred=await db.get('credential',hash(email))
  return {enabled:!!cred,step:!!cred?.step,required:await privileged(db,email)}
}
async function issue(db,email,session,method,destination){
  const next=returnPath(destination)
  const id=hash(email), account=await db.get('account',id), now=Date.now()
  // First-time direct sign-in verifies the address but does not skip enrolment.
  const onboarding=live && method==='email' && !account && !await privileged(db,email)
  if(!onboarding)await db.set('account',id,{verifiedAt:account?.verifiedAt||now,lastLogin:now},email)
  if(session) await db.del('session',hash(session))
  const sid=token(32)
  await db.set('session',hash(sid),{expires:now+(onboarding?1800000:604800000),method,onboarding,...(onboarding?{next}:{})},email)
  return {ok:true,path:onboarding?'/account/profile':next,onboarding,cookie:sid}
}
export async function authenticate(d,{user,session,ip},email,quota) {
  check(canSign,'Account services are unavailable.',503)
  const key=hash(email), {read}=await database()
  if(d.action!=='verify'){
    const passwordLogin=d.action==='password'
    const purpose=passwordLogin?'second':d.intent||'login'
    check(['login','signup','security','recovery'].includes(purpose)||passwordLogin,'Unknown sign-in method.')
    if(purpose==='security')check(user===email && session,'Sign in again.',401)
    const details=purpose==='signup'?memberDetails(d):null
    let checkedVersion
    if(passwordLogin){
      check(typeof d.password==='string' && d.password.length>0 && d.password.length<=256,wrong,401)
      const cred=await write(async db=>{
        await db.cleanup()
        await quota(db,'pw-ip:'+ip,60,900000)
        await quota(db,'pw:'+key,10,900000)
        return db.get('credential',key)
      })
      const actual=await digest(d.password,cred?.salt||token(16))
      check(cred && timingSafeEqual(actual,Buffer.from(cred.digest,'hex')),wrong,401)
      checkedVersion=cred.version
      const login=await write(async db=>{
        const current=await db.get('credential',key)
        check(current?.version===checkedVersion,wrong,401)
        if(!await needsStep(db,email,current))return issue(db,email,session,'password',d.next)
      })
      if(login)return login
    }
    const code=otp(),id=token(18),expires=Date.now()+(neonLogin?300000:600000)
    await write(async db=>{
      await db.cleanup()
      await quota(db,'otp:'+email,5,600000)
      await quota(db,'send:'+ip,40,600000)
      const credential=await db.get('credential',key)
      if(passwordLogin) check(credential?.version===checkedVersion,wrong,401)
      if(purpose==='signup'||purpose==='login')
        check(!await needsStep(db,email,credential),'Use Password first, then verify your email code.',403)
      for(const old of await db.list('otp',email))await db.del('otp',old.id)
      await db.set('otp',id,{
        purpose, details, version:credential?.version||null,
        binding:purpose==='security'?hash(session):null,
        tries:0, expires,
        ...(neonLogin?{provider:'neon'}:{digest:hash(id+code)})
      },email)
    })
    try{
      if(neonLogin)await sendNeonCode(email)
      else await deliver(email,'Your AI4BD verification code','Use '+code+' within ten minutes. Never share this code. If you did not request it, ignore this email.',id)
    }catch(error){
      await write(db=>db.del('otp',id))
      throw error
    }
    return {ok:true,challenge:id,lifetime:Math.max(0,expires-Date.now()),...(practice&&!canMail?{devCode:code}:{})}
  }
  const id=String(d.challenge||''), code=String(d.code||'').trim()
  check(/^[a-f0-9]{36}$/.test(id) && /^\d{6,8}$/.test(code),invalid,401)
  const pending=await read.get('otp',id)
  check(pending?.owner===email && pending.expires>Date.now() && pending.tries<5,invalid,401)
  const change=['security','recovery'].includes(pending.purpose)
  if(change){
    check(typeof d.newPassword==='string' && d.newPassword.trim().length>=15 && d.newPassword.length<=256,
      'Choose a password of 15 to 256 characters.')
    check(d.newPassword===d.confirmPassword,'Passwords do not match.')
    if(pending.purpose==='security')check(user===email && pending.binding===hash(session||''),'Sign in again.',401)
  }
  if(neonLogin)await verifyNeonCode(id,email,code)
  const granted=await write(async db=>{
    const r=await db.get('otp',id)
    if(!r || r.owner!==email || r.expires<=Date.now() || r.purpose!==pending.purpose)return null
    if(neonLogin?r.provider!=='neon':r.provider||r.tries>=5)return null
    if(!neonLogin && hash(id+code)!==r.digest){
      await db.set('otp',id,{...r,tries:r.tries+1})
      return null
    }
    const cred=await db.get('credential',key)
    check((cred?.version||null)===r.version,invalid,401)
    await db.del('otp',id)
    if(change){
      check(await db.get('account',key),'Create an account before setting a password.')
      if(r.purpose==='security'){
        const current=await db.get('session',r.binding)
        check(current?.owner===email && current.expires>Date.now(),'Please sign in again.',401)
      }
      return {rotate:true,step:r.purpose==='recovery'?!!cred?.step:d.step==='yes'}
    }
    if(r.purpose==='second')check(cred && r.version,invalid,401)
    else check(!await needsStep(db,email,cred),'Use Password first.',403)
    if(r.details && !await db.get('account',key)){
      const {name,...contact}=r.details
      await db.set('contact',key,contact,email)
      await db.set('profile',key,{name,bio:'',url:'',share:false},email)
    }
    return issue(db,email,session,r.purpose==='second'?'password+email':r.details?'signup':'email',d.next)
  })
  check(granted,invalid,401)
  if(!granted.rotate)return granted
  const salt=token(16),value=(await digest(d.newPassword,salt)).toString('hex')
  return write(async db=>{
    const current=await db.get('credential',key)
    check((current?.version||null)===pending.version,invalid,401)
    await db.set('credential',key,{salt,digest:value,version:token(16),step:granted.step},email)
    for(const row of await db.list('session',email))await db.del('session',row.id)
    await db.log(email,'Password changed and sessions revoked','self')
    return {ok:true,cookie:'',path:withReturn('/login?method=password&updated=1',pending.purpose==='recovery'?returnPath(d.next):'/dashboard'),reauth:true}
  })
}
