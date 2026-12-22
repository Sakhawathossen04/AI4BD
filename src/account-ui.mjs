import {returnPath,withReturn} from './return-path.mjs'
import {canRecover,hash,neonLogin} from './db.mjs'
import {occupations,interests} from './identity.mjs'
import {workspaces,workspaceForPath} from './workspaces.mjs'
import {button,esc,field,fields,form,hidden,kicker,link,note,page,panel,section,select,tick} from './ui.mjs'

function usernameField(c,value=''){
  return field('username',c.l('Username (optional)','ইউজারনেম (ঐচ্ছিক)'),value,'text',false,
    'minlength="3" maxlength="30" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="e.g. arif_24"')+
    '<small>'+c.l('3–30 characters. Use letters a–z, digits, dots, underscores or hyphens. Start with a letter or digit.','৩–৩০ অক্ষর। ইংরেজি অক্ষর বা সংখ্যা দিয়ে শুরু করুন। ডট, আন্ডারস্কোর ও হাইফেন ব্যবহার করা যাবে।')+'</small>'
}
export function passwordFields(c,signup=false){
  const l=c.l,attrs='autocomplete="new-password" minlength="15" maxlength="256"'
  const inputs=field(signup?'password':'newPassword',signup?l('Password','পাসওয়ার্ড'):l('New password','নতুন পাসওয়ার্ড'),'','password',true,attrs)+
    field('confirmPassword',l('Confirm password','পাসওয়ার্ড আবার লিখুন'),'','password',true,attrs)
  return (signup?fields(inputs):inputs)+'<small>'+l('Use at least 15 characters. A phrase of several words works well.','অন্তত ১৫ অক্ষর দিন। কয়েকটি শব্দ মিলিয়ে পাসওয়ার্ড বানাতে পারেন।')+'</small>'
}
export function workspaceField(c,target='') {
  const {l}=c
  const selected=workspaceForPath(target)
  return `<fieldset class="signup-workspace" aria-describedby="workspace-help">
    <legend>${l('Choose your workspace','আপনার ওয়ার্কস্পেস বেছে নিন')} <span aria-hidden="true">*</span></legend>
    <div>${workspaces.map(w=>`<label><input type="radio" name="workspace" value="${w.key}" required${selected===w.key?' checked':''}>
      ${l(w.en,w.bn)}</label>`).join('')}</div>
    <small id="workspace-help">${l('Student access starts immediately. Instructor, business and admin access require a separate assignment from AI4BD.',
      'শিক্ষার্থী হিসেবে এখনই শুরু করতে পারবেন। শিক্ষক, ব্যবসায়িক গ্রাহক ও অ্যাডমিনের বিশেষ অনুমতি আলাদাভাবে AI4BD দেয়।')}</small>
  </fieldset>`
}
export function memberFields(c,profile={},signup=false){
  const l=c.l
  const core=fields(field('name',l('Full name','পূর্ণ নাম'),profile.name,'text',true,'autocomplete="name" maxlength="110"')+
    field('email',l('Email address','ইমেইল'),c.user||'','email',true,c.user?'readonly':'autocomplete="email" maxlength="254" placeholder="name@example.com"'))+
    fields(field('phone',l('Phone with country code','দেশের কোডসহ ফোন'),profile.phone,'tel',true,'autocomplete="tel" maxlength="32" placeholder="+880 17XX XXXXXX"')+
    field('country',l('Country of residence','বসবাসের দেশ'),profile.country,'text',true,'autocomplete="country-name" maxlength="80"'))
  if(signup)return core+usernameField(c)
  return core+fields(select('occupation',l('Current status','বর্তমান পরিচয়'),[['',l('Select status','বেছে নিন')],...occupations],profile.occupation)+
    field('institution',l('Institution or employer','বিশ্ববিদ্যালয় বা কর্মস্থল'),profile.institution,'text',false,'autocomplete="organization" maxlength="180" aria-describedby="org-rule"'))+
    '<small id="org-rule">'+l('An institution is required for students.','শিক্ষার্থীদের জন্য শিক্ষাপ্রতিষ্ঠান আবশ্যিক।')+'</small>'+
    select('interest',l('Primary interest','মূল আগ্রহ'),[['',l('Select an area','বেছে নিন')],...interests],profile.interest)
}
export function verifyBlock(c,target,label,extra=''){
  const digits=neonLogin?6:8,l=c.l
  const verify=form('verify',hidden('email','')+hidden('challenge','')+
    field('code',l(digits+'-digit code',digits+' অঙ্কের কোড'),'','text',true,
      `autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{${digits}}" maxlength="${digits}"`)+
    hidden('next',target)+extra,label)
  return `<div id="verify" hidden><p data-instructions></p>${verify}
    <p class="code-window" data-code-window></p>
    <div class="auth-options"><button type="button" class="textbutton" data-resend>${l('Resend code','নতুন কোড পাঠান')}</button>
    <button type="button" class="textbutton" data-change-email>${c.user?l('Cancel','বাতিল'):l('Change email','ইমেইল পরিবর্তন')}</button></div></div>`
}
export async function security(c,recovery=false){
  const l=c.l
  if(recovery){
    const target=returnPath(c.params.get('next'))
    const title=l('Reset password','পাসওয়ার্ড পুনরায় সেট করুন')
    const start=form('code',hidden('intent','recovery')+
      field('email',l('Account email','অ্যাকাউন্টের ইমেইল'),'','email',true,'autocomplete="email" maxlength="254"'),
      l('Send reset code','রিসেট কোড পাঠান'))
    const body=panel(l('Recover your account','অ্যাকাউন্ট পুনরুদ্ধার'),canRecover?start+
      verifyBlock(c,target,l('Reset password','পাসওয়ার্ড সেভ করুন'),passwordFields(c)):
      note(l('Recovery email is unavailable.','এই মুহূর্তে ইমেইল পাঠানো যাচ্ছে না।')))
    return page(title,section('',`<div class="split formpage lp-login"><div>${kicker('AI4BD / Account recovery')}<h1>${title}</h1>
      <p>${l('Use your registered or invited email address. Resetting signs you out on every device.','নিবন্ধিত বা আমন্ত্রণ পাওয়া ইমেইল দিন। রিসেট করলে সব ডিভাইস থেকে সাইন আউট হবে।')}</p>
      ${link(withReturn('/login',target),l('Back to sign in','লগইনে ফিরুন'))}</div><div>${body}</div></div>`,'','auth-section'))
  }
  const [credential,sessions]=await Promise.all([c.db.get('credential',hash(c.user)),c.db.list('session',c.user)])
  const title=l('Security','নিরাপত্তা')
  const current=credential?field('password',l('Current password','বর্তমান পাসওয়ার্ড'),'','password',true,'autocomplete="current-password" maxlength="256"'):''
  const body=panel(credential?l('Change password','পাসওয়ার্ড পরিবর্তন করুন'):l('Set a password','পাসওয়ার্ড সেট করুন'),
    form('changePassword',field('email',l('Account email','ইমেইল'),c.user,'email',true,'readonly autocomplete="username"')+current+
      passwordFields(c),l('Save password & sign out','পাসওয়ার্ড সেভ করে সাইন আউট করুন'))+
      link('/forgot-password',l('Forgot password?','পাসওয়ার্ড ভুলে গেছেন?')))
  const count=sessions.filter(s=>s.expires>Date.now()).length
  return page(title,section('',`<h1>${title}</h1><div class="account-grid"><div>${body}</div><div>
    ${panel(l('Account and devices','অ্যাকাউন্ট ও ডিভাইস'),'<p>'+l('Active sessions: ','সক্রিয় সেশন ')+count+'</p><p>'+
      l('Changing your password signs you out on all devices.','পাসওয়ার্ড পরিবর্তন করলে সব ডিভাইস থেকে সাইন আউট হবে।')+'</p>'+
      form('logoutAll','',l('Sign out on all devices','সব ডিভাইস থেকে সাইন আউট করুন'),'mini confirm'))}</div></div>`))
}
export async function profilePage(c){
  if(c.onboarding)return page('Complete registration',section('',`<div class="split formpage lp-login">
    <div>${kicker('AI4BD / Email verified')}<h1>${c.l('Complete your profile','প্রোফাইল পূরণ করুন')}</h1>
    ${link('/privacy','Privacy notice')}${form('logout','','Sign out','mini')}</div>
    ${panel('Your details',form('details',workspaceField(c)+memberFields(c),c.l('Create account','অ্যাকাউন্ট খুলুন')))}</div>`,'','auth-section registration'))
  const id=hash(c.user)
  const account=await c.db.get('account',id)
  const p=await c.db.get('profile',id)||{},contact=await c.db.get('contact',id)||{}
  return page('Profile',section('',`<h1>${c.l('My profile','আমার প্রোফাইল')}</h1>
    ${c.params.get('saved')==='1'?note('Details saved.'):''}
    ${panel('Personal details',form('details',memberFields(c,{...p,...contact}),'Save details'))}
    ${c.params.get('username')==='1'?note(c.l('Username saved.','ইউজারনেম সেভ হয়েছে।')):''}
    ${panel(c.l('Sign-in username','লগইনের ইউজারনেম'),form('username',usernameField(c,account?.username),c.l('Save username','ইউজারনেম সেভ করুন')))}
    ${panel('Professional profile',form('profile',field('url','Public portfolio (optional)',p.url,'url',false)+
      field('bio','Professional summary',p.bio,'area',true,'maxlength="1500"')+
      tick('share','Share my professional profile with the partnerships team for introductions.',p.share),'Save preferences'))}
    ${link('/preferences','Email preferences')}`))
}
