import {returnPath,withReturn} from './return-path.mjs'
import {canSign,hash,neonLogin} from './db.mjs'
import {occupations,interests,securityInfo} from './identity.mjs'
import {button,esc,field,fields,form,hidden,kicker,link,note,page,panel,section,select,tick} from './ui.mjs'

export function memberFields(c,profile={}){
  const l=c.l
  return fields(field('name',l('Full name','পূর্ণ নাম'),profile.name,'text',true,'autocomplete="name" maxlength="110"')+
    field('email',l('Email address','ইমেইল'),c.user||'','email',true,c.user?'readonly':'autocomplete="email" maxlength="254" placeholder="name@example.com"'))+
    fields(field('phone',l('Phone with country code','দেশের কোডসহ ফোন'),profile.phone,'tel',true,'autocomplete="tel" maxlength="32" placeholder="+880 17XX XXXXXX"')+
    field('country',l('Country of residence','বসবাসের দেশ'),profile.country,'text',true,'autocomplete="country-name" maxlength="80"'))+
    fields(select('occupation',l('Current status','বর্তমান পরিচয়'),[['',l('Select status','বেছে নিন')],...occupations],profile.occupation)+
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
  const l=c.l, info=recovery?{}:await securityInfo(c.db,c.user)
  const target=recovery?returnPath(c.params.get('next')):'/dashboard'
  const title=recovery?l('Reset password','পাসওয়ার্ড পুনরায় সেট করুন'):l('Security','নিরাপত্তা')
  const attrs='autocomplete="new-password" minlength="15" maxlength="256"'
  const extra=field('newPassword',l('New password','নতুন পাসওয়ার্ড'),'','password',true,attrs)+
    field('confirmPassword',l('Confirm password','পাসওয়ার্ড নিশ্চিত করুন'),'','password',true,attrs)+
    '<small>'+l('Use at least 15 characters. Saving signs you out on every device.','অন্তত ১৫ অক্ষর দিন। সেভ করলে সব ডিভাইস থেকে সাইন আউট হবে।')+'</small>'+
    (recovery?note('Your existing two-step preference will be kept.'):info.required?
      note('Staff and team managers always confirm a password with an email code.'):
      tick('step',l('Require an email code after my password','পাসওয়ার্ডের পর ইমেইল কোড চাই'),info.step||!info.enabled))
  const start=form('code',hidden('intent',recovery?'recovery':'security')+
    field('email',l('Account email','ইমেইল'),recovery?'':c.user,'email',true,recovery?'autocomplete="email"':'readonly'),
    l('Send verification code','যাচাই কোড পাঠান'))
  const body=panel(recovery?'Verify your email':info.enabled?'Change password or two-step setting':'Set a password',
    '<p class="auth-hint">'+l('Verify your email, then enter a new password.','ইমেইল যাচাই করে নতুন পাসওয়ার্ড দিন।')+'</p>'+
    (canSign?start+verifyBlock(c,target,l('Save password & sign out','পাসওয়ার্ড সেভ করে সাইন আউট করুন'),extra):note('Email verification unavailable.')))
  if(recovery)return page(title,section('',`<div class="split formpage lp-login"><div>${kicker('AI4BD / Account recovery')}<h1>${title}</h1>${link(withReturn('/login?method=password',target),l('Back to sign in','লগইনে ফিরুন'))}</div><div>${body}</div></div>`,'','auth-section'))
  const count=(await c.db.list('session',c.user)).filter(s=>s.expires>Date.now()).length
  return page(title,section('',`<h1>${title}</h1><div class="account-grid"><div>${body}</div><div>${panel('Sign-in methods',
    note(info.enabled?'Password set':'Email code only')+(info.enabled?note(info.step||info.required?'Two-step verification on':'Password or email code'):'')+
    (info.required?'<p>When a password is set, your role requires an email code on every sign-in.</p>':'<p>To change your verification preference, set a new password with the option selected or cleared.</p>'))}
    ${panel('Account and devices','<p>Active sessions: '+count+'</p>'+form('logoutAll','','Sign out on all devices','mini confirm'))}</div></div>`))
}
export async function profilePage(c){
  if(c.onboarding)return page('Complete registration',section('',`<div class="split formpage lp-login">
    <div>${kicker('AI4BD / Email verified')}<h1>${c.l('Complete your profile','প্রোফাইল পূরণ করুন')}</h1>
    ${link('/privacy','Privacy notice')}${form('logout','','Sign out','mini')}</div>
    ${panel('Your details',form('details',memberFields(c),c.l('Create account','অ্যাকাউন্ট খুলুন')))}</div>`,'','auth-section registration'))
  const id=hash(c.user)
  const p=await c.db.get('profile',id)||{},contact=await c.db.get('contact',id)||{}
  return page('Profile',section('',`<h1>${c.l('My profile','আমার প্রোফাইল')}</h1>
    ${c.params.get('saved')==='1'?note('Details saved.'):''}
    ${panel('Personal details',form('details',memberFields(c,{...p,...contact}),'Save details'))}
    ${panel('Professional profile',form('profile',field('url','Public portfolio (optional)',p.url,'url',false)+
      field('bio','Professional summary',p.bio,'area',true,'maxlength="1500"')+
      tick('share','Share my professional profile with the partnerships team for introductions.',p.share),'Save preferences'))}
    ${link('/preferences','Email preferences')}`))
}
