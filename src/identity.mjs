import {returnPath,withReturn} from './return-path.mjs'
import {isWorkspace, registrationDestination, workspaceForPath} from './workspaces.mjs'
import { scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { cfg, canSign, canRecover, canMail, check, hash, token, otp, write, deliver, practice, neonLogin, database } from './db.mjs'
import { sendNeonCode, verifyNeonCode } from './neon-login.mjs'

export const occupations = ['Student','Professional','Researcher','Educator','Other']
export function registrationWorkspace(data) {
  check(isWorkspace(data.workspace), 'Choose a workspace to create your account.')
  return data.workspace
}
export const interests = ['AI & Machine Learning','AI Product','AI for Everyone / Marketing','Research & development','Career development','Other']
export function memberDetails(data,signup=false) {
  const required = (key, limit) => {
    const value = typeof data[key] === 'string' ? data[key].trim() : ''
    check(value.length > 0 && value.length <= limit, 'Check the '+key+' field.')
    return value
  }
  const name = required('name',110), country = required('country',80)
  const phone = required('phone',32).replace(/[ ()-]/g,'')
  check(/^\+[1-9]\d{7,14}$/.test(phone),'Include the country code, e.g. +8801712345678.')
  if(signup)return {name,phone,country}
  const occupation = required('occupation',40), interest = required('interest',80)
  check(occupations.includes(occupation) && interests.includes(interest),'Select a listed status and interest.')
  const institution = String(data.institution || '').trim()
  check(institution.length <= 180 && (occupation!=='Student'||institution),'Please enter your institution.')
  return {name, phone, country, occupation, institution, interest}
}

const derive = promisify(scrypt)
const digest = (secret,salt) => derive(secret,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})
const wrong='Incorrect email, username or password. If you previously signed in by code, use Forgot password.'
const invalid='Recovery code incorrect or expired. Request another code if needed.'
const reserved='This email is unavailable. Sign in or choose Forgot password to set a password.'
const normal=value=>String(value??'').trim().toLowerCase()
const usernamePattern=/^[a-z0-9][a-z0-9._-]{2,29}$/
function validatePassword(value,confirm){
  check(typeof value==='string'&&value.trim().length>=15&&value.length<=256,'Use 15 to 256 characters for your password.')
  check(value===confirm,'Passwords do not match.')
}
async function encode(password){
  const salt=token(16)
  return {salt,digest:(await digest(password,salt)).toString('hex'),version:token(16)}
}
async function matches(value,cred){
  check(typeof value==='string'&&value.length>0&&value.length<=256,wrong,401)
  const actual=await digest(value,cred?.salt||token(16))
  check(cred?.digest?.length===128&&timingSafeEqual(actual,Buffer.from(cred.digest,'hex')),wrong,401)
}
async function usernameFor(db,name,email){
  const username=normal(name)
  if(!username)return ''
  check(usernamePattern.test(username),'Use 3–30 letters (a–z), digits, dots, underscores or hyphens. Start with a letter or digit.')
  const old=await db.get('username',username)
  check(!old||old.owner===email,'That username is taken.',409)
  await db.set('username',username,{},email)
  return username
}
export async function updateUsername(db,user,value){
  const key=hash(user),account=await db.get('account',key)
  check(account,'Account unavailable.',401)
  const username=await usernameFor(db,value,user)
  check(username,'Enter a username.')
  if(account.username&&account.username!==username)await db.del('username',account.username)
  await db.set('account',key,{...account,username},user)
  return {ok:true,path:'/account/profile?username=1'}
}
export async function requiresClaim(db,email){
  return email===cfg.admin||await db.assignedAddress(email)
}
async function issue(db,email,session,account,next){
  const now=Date.now(),sid=token(32)
  await db.set('account',hash(email),{...account,lastLogin:now},email)
  if(session)await db.del('session',hash(session))
  await db.set('session',hash(sid),{expires:now+604800000,method:'password',unverified:!account.verifiedAt},email)
  return {ok:true,path:returnPath(next),cookie:sid}
}
async function rotate(db,email,credential,verified,next){
  const key=hash(email),account=await db.get('account',key)
  if(verified){
    await db.set('account',key,{...account,verifiedAt:Date.now()},email)
    await db.inferSignup(key)
  }
  await db.set('credential',key,credential,email)
  for(const row of await db.list('session',email))await db.del('session',row.id)
  for(const row of await db.list('otp',email))await db.del('otp',row.id)
  await db.log(email,'Password changed and sessions revoked','self')
  return {ok:true,cookie:'',path:withReturn('/login?updated=1',returnPath(next)),reauth:true}
}
export async function authenticate(d,{user,session,ip},quota,mail){
  check(canSign,'Account services unavailable.',503)
  const {read}=await database()
  if(d.action==='register'){
    const workspace=registrationWorkspace(d)
    const email=mail(d.email),key=hash(email)
    const {name,...contact}=memberDetails(d,true)
    validatePassword(d.password,d.confirmPassword)
    await write(async db=>{
      await db.cleanup()
      await quota(db,'registration:'+ip,20,900000)
    })
    const credential=await encode(d.password)
    return write(async db=>{
      check(!await db.get('account',key)&&!await db.get('credential',key)&&
        !await requiresClaim(db,email)&&!await db.hasMemberHistory(email),reserved,409)
      const username=await usernameFor(db,d.username,email)
      await db.set('profile',key,{name,bio:'',url:'',share:false},email)
      await db.set('contact',key,contact,email)
      await db.set('credential',key,credential,email)
      const next=registrationDestination(workspace,returnPath(d.next))
      const result=await issue(db,email,session,{createdAt:Date.now(),username},next)
      await db.recordSignup(key,workspace)
      return result
    })
  }
  if(d.action==='password'||d.action==='changePassword'){
    const change=d.action==='changePassword'
    if(change)check(user&&session,'Sign in first.',401)
    const identifier=change?user:normal(d.identifier??d.email)
    check(identifier&&identifier.length<=254,wrong,401)
    const email=identifier.includes('@')?identifier:
      (usernamePattern.test(identifier)?(await read.get('username',identifier))?.owner:null)
    const key=hash(email||identifier)
    const cred=await write(async db=>{
      await db.cleanup()
      await quota(db,'pw-ip:'+ip,60,900000)
      await quota(db,'pw:'+key,10,900000)
      return db.get('credential',key)
    })
    if(!change||cred)await matches(d.password,cred)
    if(change)validatePassword(d.newPassword,d.confirmPassword)
    const fresh=change?await encode(d.newPassword):null
    return write(async db=>{
      const account=await db.get('account',key),current=await db.get('credential',key)
      check(email&&account&&current?.version===cred?.version,wrong,401)
      if(!identifier.includes('@'))check(account.username===identifier,wrong,401)
      if(!account.verifiedAt)check(!await requiresClaim(db,email),'Use Forgot password to claim your assigned account.',403)
      if(!change){
        let next=returnPath(d.next)
        if(workspaceForPath(next)==='admin' && email!==cfg.admin){
          const role=(await db.get('role',email))?.role || 'student'
          if(['student','instructor'].includes(role))next='/dashboard'
        }
        return issue(db,email,session,account,next)
      }
      const active=await db.get('session',hash(session))
      check(active?.owner===email&&active.expires>Date.now()&&(cred||account.verifiedAt),'Sign in again.',401)
      return rotate(db,email,fresh,false,'/dashboard')
    })
  }
  // Only a password recovery request can issue a code. Legacy login challenges are invalid.
  check(d.action==='verify'||(d.action==='code'&&d.intent==='recovery'),'Sign in with your password. Codes are only for password recovery.')
  check(canRecover,'Recovery email is unavailable.',503)
  const email=mail(d.email),key=hash(email)
  if(d.action==='code'){
    const code=otp(),id=token(18),expires=Date.now()+(neonLogin?300000:600000)
    const eligible=await write(async db=>{
      await db.cleanup()
      await quota(db,'send:'+ip,40,600000)
      await quota(db,'otp:'+email,5,600000)
      if(!await db.get('account',key)&&!await requiresClaim(db,email)&&!await db.hasMemberHistory(email))return false
      const credential=await db.get('credential',key)
      for(const old of await db.list('otp',email))await db.del('otp',old.id)
      await db.set('otp',id,{purpose:'recover-password',version:credential?.version||null,tries:0,expires,
        ...(neonLogin?{provider:'neon'}:{digest:hash(id+code)})},email)
      return true
    })
    if(eligible)try{
      if(neonLogin)await sendNeonCode(email)
      else await deliver(email,'Reset your AI4BD password','Your password reset code is '+code+'. It expires in 10 minutes. Never share it. Ignore this email if you did not request it.',id)
    }catch(error){
      await write(db=>db.del('otp',id))
      throw error
    }
    return {ok:true,challenge:id,lifetime:Math.max(0,expires-Date.now()),...(eligible&&practice&&!canMail?{devCode:code}:{})}
  }
  const id=String(d.challenge||''),code=String(d.code||'').trim()
  check(/^[a-f0-9]{36}$/.test(id)&&/^\d{6,8}$/.test(code),invalid,401)
  const valid=r=>r?.owner===email&&r.purpose==='recover-password'&&r.expires>Date.now()
  const pending=await read.get('otp',id)
  check(valid(pending)&&pending.tries<5,invalid,401)
  validatePassword(d.newPassword,d.confirmPassword)
  if(neonLogin)await verifyNeonCode(id,email,code)
  const grant=await write(async db=>{
    const r=await db.get('otp',id)
    if(!valid(r)||(neonLogin?r.provider!=='neon':r.provider||r.tries>=5))return false
    if(!neonLogin&&hash(id+code)!==r.digest){
      await db.set('otp',id,{...r,tries:r.tries+1})
      return false
    }
    await db.del('otp',id)
    return true
  })
  check(grant,invalid,401)
  const credential=await encode(d.newPassword)
  return write(async db=>{
    const current=await db.get('credential',key)
    check((current?.version||null)===pending.version,invalid,401)
    return rotate(db,email,credential,true,d.next)
  })
}
