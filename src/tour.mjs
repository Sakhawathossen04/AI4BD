import { button, esc, form, hidden, intro, kicker, link, page, section, select } from './ui.mjs'
import { check } from './db.mjs'

const roles = [
  ['student', 'Student', '/student'],
  ['instructor', 'Instructor', '/teaching'],
  ['business', 'Business', '/business'],
  ['admin', 'Admin', '/admin'],
]
export function portalIndex(c) {
  const {l}=c
  return page('AI4BD portals', intro('AI4BD  /  Portals',l('Choose your workspace','আপনার পোর্টাল বেছে নিন'),
    c.user?l('Choose your workspace.','আপনার পোর্টাল খুলুন।'):l('Create an account with a password. Teaching, business and admin access require an invitation or an assigned role.', 'পাসওয়ার্ড দিয়ে অ্যাকাউন্ট খুলুন। শিক্ষক, প্রতিষ্ঠান ও অ্যাডমিন পোর্টালে অনুমোদন প্রয়োজন।'),
    c.user ? button('/dashboard',l('My dashboard','ড্যাশবোর্ড'))+button('/notifications',l('Notifications','বার্তা'),'outline') :
      button('/login',l('Sign in','লগইন'))+button('/signup',l('Create an account','অ্যাকাউন্ট খুলুন'),'outline')))
}

// A fictional shared journey in one browser. The only state is a step number.
// It is deliberately untrusted and never used for identity, permissions or records.
const steps = [
  ['business','Allocate a seat','Invite Samira, a fictional colleague, to join the Bangla AI evaluation course. No email will be sent.','Allocate sample seat'],
  ['student','Accept the invitation','A place on Bangla AI evaluation is available for Samira. Accept to start the first lesson.','Enrol in course'],
  ['student','Lesson 1 · Fair evaluation','A model can work well on common dialects and struggle on others. Measure accuracy for each dialect to make gaps visible.','Complete lesson'],
  ['student','Knowledge check','Which evaluation would uncover a performance gap between two dialects?','Submit answer'],
  ['instructor','Review Samira’s submission','Answer: “Report accuracy separately for each dialect.” This meets the learning objective. Choose feedback for Samira.','Approve submission'],
  ['admin','Review completion','Samira completed the lesson and passed the instructor review. Approve a sample certificate for the course.','Approve sample certificate'],
  ['student','Sample certificate','Samira Rahman · Bangla AI evaluation. Lesson completed and assessment approved. This preview has no credential ID and cannot be verified.',''],
]
export const tourStep = req => Number(req.headers.cookie?.match(/(?:^|;\s*)ai4bd_tour=([0-6])(?:;|$)/)?.[1] || 0)
export function advanceTour(d,req,res,live){
  const i = tourStep(req)
  const reset = d.move==='reset'
  if(!reset){
    check(d.move===String(i) && i<6,'The guided tour has changed. Refresh this page.',409)
    if(i===3) check(d.answer==='dialect','A single average can hide a gap. Compare the groups separately.')
    if(i===4) check(d.feedback==='approved','Choose feedback that explains why the comparison matters.')
  }
  const next=reset?0:i+1
  res.setHeader('Set-Cookie','ai4bd_tour='+next+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+(reset?0:3600)+(live?'; Secure':''))
  return {ok:true,path:'/tour/'+steps[next][0]+'#activity'}
}
export function guidedTour(c){
  const role=roles.find(([key])=>c.path==='/tour/'+key)
  if(!role) return null
  const [key,title,url]=role, i=c.tourStep, [next,task,description,cta]=steps[i]
  const active=roles.find(r=>r[0]===next)
  const tabs=roles.map(([k,t])=>`<a href="/tour/${k}" ${k===key?'aria-current="page"':''}>${t}</a>`).join('')
  const [heading,summary]={
    business:['Team training',`${i?1:0} of 5 seats allocated · ${i>=2?1:0} enrolled · ${i===6?1:0} certified`],
    student:['My learning',i<1?'Awaiting a seat invitation':i<2?'Your invitation is ready':i<3?'1 lesson remaining':i<4?'Quiz available':i<5?'Awaiting instructor review':i<6?'Passed · Certificate pending':'Certificate available'],
    instructor:['Review queue',i<4?'No pending submissions':i===4?'1 submission awaiting review':'1 approved · 0 pending'],
    admin:['Certificate approvals',i<5?'No eligible learners yet':i===5?'1 completion ready for approval':'1 sample certificate approved'],
  }[key]
  const input=i===3 ? select('answer','Your answer',[['','Choose an answer'],['overall','Report one overall average'],['dialect','Report accuracy separately for each dialect']]) :
    i===4 ? select('feedback','Your feedback',[['','Choose feedback'],['approved','Good work. Separate scores reveal gaps an average can hide.'],['retry','Only report the overall average.']]) : ''
  const action=key!==next?button('/tour/'+next+'#activity','Continue as '+active[1]):
    cta?form('tour',hidden('move',String(i))+input,cta):link('/portals','Explore all portals')
  return page(title+' workspace tour',section('',`<div class="tour">${kicker('Guided tour  /  Fictional data')}<h1>${title} workspace</h1>
    <p>Try one course across all four roles. Progress stays in this browser for one hour. No account, email or real certificate is created.</p>
    <div class="role-tabs">${tabs}</div><div class="tour-body" id="activity">
      <aside>${kicker('Bangla AI evaluation')}<h2>${heading}</h2><p>${summary}</p><progress max="6" value="${i}" aria-label="Tour progress"></progress>
      <small>${i} of 6 steps complete</small>${form('tour',hidden('move','reset'),'Restart tour')}</aside>
      <article>${kicker((i===6?'Complete':'Next up')+'  /  '+active[1])}<h2>${esc(task)}</h2><p>${esc(description)}</p>${action}</article></div>
      <div class="buttons">${link(url,'Open '+title+' sign in')}${link('/portals','All portals')}</div></div>`))
}
