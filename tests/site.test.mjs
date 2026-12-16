import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const env = process.env,
  folder = mkdtempSync(join(tmpdir(), 'ai4bd-test-'))
const pg = env.AI4BD_TEST_PG === '1' ? env.DATABASE_URL : ''
if (pg)
  assert.match(pg, /^postgres(?:ql)?:\/\/test@127\.0\.0\.1:\d+\/postgres$/)
Object.assign(env, {
  NODE_ENV: 'test',
  AI4BD_HOSTED: '',
  VERCEL: '',
  DATABASE_URL: pg,
  DB_FILE: join(folder, 'test.db'),
  DEMO_DATA: 'true',
  RESEND_API_KEY: '',
  MAIL_FROM: '',
  ADMIN_EMAIL: 'admin@example.test',
  AI4BD_SITE_URL: 'https://example.test',
  AI4BD_ENABLE_INDEXING: 'true',
  VERCEL_ENV: '',
})
const { default: handler, paths } = await import('../src/server.mjs')
const { hash, database, close } = await import('../src/db.mjs')
const { state, catalog, topicLabel } = await import('../src/catalog.mjs')
const server = createServer(handler)
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port
after(async () => {
  await new Promise((r) => server.close(r))
  await close()
  rmSync(folder, { recursive: true, force: true })
})
const get = async (path, cookie = '', code = 200) => {
  const res = await fetch(base + path, { headers: { cookie } })
  const html = await res.text()
  assert.equal(res.status, code, path + ' ' + html.slice(0, 110))
  return html
}
const post = async (body, cookie = '', code = 200, origin = base) => {
  const res = await fetch(base + '/actions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-AI4BD': '1',
      cookie,
      origin,
    },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (code)
    assert.equal(
      res.status,
      code,
      JSON.stringify({ action: body.action, data }),
    )
  return {
    ...data,
    http: res.status,
    sid: res.headers.get('set-cookie')?.split(';')[0],
  }
}
async function login(email) {
  const { challenge, devCode } = await post({ action: 'code', email })
  assert.match(devCode, /^\d{8}$/)
  const req = { action: 'verify', email, challenge, code: devCode }
  await post({ ...req, code: '00000000' }, '', 401)
  const result = await post(req)
  assert.equal(result.cookie, undefined)
  assert.ok(result.sid)
  await post(req, '', 401)
  return result.sid
}
let admin, student, other
const studentMail = 'fellow@example.test',
  otherMail = 'second@example.test'
const cohort = 'demo-research-lab',
  track = 'research-internship',
  id = hash(studentMail + '|' + cohort)
const apply = {
  action: 'apply',
  cohort,
  track,
  second: 'research-fellowship',
  name: 'Example Student',
  school: 'Campus',
  hours: '10',
  skills: 'Python',
  statement: 'Evaluate dialect representation',
  consent: 'yes',
  mode: 'submit',
}
test('Public routes, static references, canonical links and bilingual navigation', async (t) => {
  const cat = await catalog((await database()).read)
  const routes = paths(cat),
    links = new Set()
  for (const prefix of ['', '/bn'])
    for (const path of routes) {
      const html = await get(prefix + path)
      assert.match(html, /<h1[> ]/)
      assert.doesNotMatch(
        html,
        /(?:href|src)="(?:\/bn\/)?undefined|<h[123]>undefined/,
      )
      for (const m of html.matchAll(/(?:href|src)="(\/[^"#]*)/g)) {
        const dest = m[1].split('?')[0]
        if (dest.startsWith('/assets/'))
          assert.ok(existsSync('public' + dest), dest)
        else links.add(dest)
      }
    }
  for (const dest of links)
    if (!routes.includes(dest.replace(/^\/bn/, '') || '/')) await get(dest)
  t.diagnostic(
    routes.length +
      ' public pages × 2 language routes, ' +
      links.size +
      ' internal targets',
  )
  assert.match(await get('/sitemap.xml'), /research\/publications/)
  assert.match(await get('/robots.txt'), /Sitemap:/)
  assert.match(await get('/api/site?__route=programs/compare'), /comparison/)
  assert.match(await get('/about.html'), /About AI4BD/)
  assert.match(await get('/programs.html'), /legacy.js/)
  assert.match(await get('/donate.html'), /Sponsor a cohort/)
  assert.match(await get('/search?q=Bangla'), /Bangla AI simulator/)
  await get('/absent', '', 404)
})
test('Time boundaries for unpublished, paused, upcoming, open and closed', () => {
  const c = {
    published: true,
    start: new Date(2000).toISOString(),
    end: new Date(5000).toISOString(),
  }
  assert.equal(state(c, 1999), 'Upcoming')
  assert.equal(state(c, 2000), 'Open')
  assert.equal(state(c, 4999), 'Open')
  assert.equal(state(c, 5000), 'Closed')
  assert.equal(state({ ...c, paused: true }, 3000), 'Paused')
  assert.equal(state({ ...c, published: false }, 3000), 'Draft')
})
test('Sign-in, one-use codes, request origin and role checks', async () => {
  await post(
    { action: 'code', email: studentMail },
    '',
    403,
    'https://invalid.test',
  )
  await post(apply, '', 401)
  admin = await login('admin@example.test')
  student = await login(studentMail)
  other = await login(otherMail)
  await get('/admin', student, 403)
  await post(
    { action: 'role', email: studentMail, role: 'director' },
    student,
    403,
  )
  assert.match(
    await get('/apply/' + cohort + '?track=' + track, student),
    /value="research-internship" selected/,
  )
})
test('Draft persistence, stale edits, consent, validation and idempotent submission', async () => {
  const draft = await post({ ...apply, mode: 'draft' }, student)
  assert.equal(draft.version, 1)
  assert.match(await get('/dashboard', student), /Resume draft/)
  assert.doesNotMatch(await get('/admin', admin), /Example Student/)
  await post(apply, student, 409)
  for (const bad of [
    { consent: 'no' },
    { second: track },
    { hours: '-1' },
    { work: 'http://example.test' },
  ])
    await post({ ...apply, version: 1, ...bad }, student, 400)
  const results = await Promise.all(
    [1, 2].map(() => post({ ...apply, version: 1 }, student)),
  )
  assert.equal(results.filter((a) => a.existing).length, 1)
  assert.equal(results[0].ref, results[1].ref)
  const { read } = await database()
  assert.equal((await read.list('application', studentMail)).length, 1)
  const ref = results[0].ref
  assert.ok((await get('/dashboard', student)).includes(ref))
  assert.ok(!(await get('/dashboard', other)).includes(ref))
  await post({ action: 'respond', id, status: 'withdrawn' }, other, 403)
})
test('Assigned review, admission, acceptance and mentor visibility', async () => {
  const assignment = { action: 'assign', id, email: otherMail }
  await post({ action: 'role', email: otherMail, role: 'reviewer' }, admin)
  const review = {
    action: 'review',
    id,
    score: 4,
    comment: 'Private assessment',
  }
  await post(review, other, 403)
  await post(assignment, admin)
  await post(review, other)
  const offer = {
    action: 'decision',
    status: 'offered',
    offer: track,
    id,
    note: 'Read the programme handbook',
  }
  await post(offer, other, 403)
  await post(offer, admin)
  const html = await get('/dashboard', student)
  assert.match(html, /Read the programme handbook/)
  assert.doesNotMatch(html, /Private assessment/)
  await post({ action: 'respond', id, status: 'accepted' }, student)
  await post({ action: 'respond', id, status: 'accepted' }, student, 409)
  await post({ action: 'role', email: otherMail, role: 'mentor' }, admin)
  const feedback = { action: 'feedback', id, comment: 'Document the baseline' }
  await post(feedback, other, 403)
  await post(assignment, admin)
  await post(feedback, other)
  assert.match(await get('/dashboard', student), /Document the baseline/)
  assert.doesNotMatch(await get('/admin', other), /Private assessment/)
  await post({ action: 'role', email: otherMail, role: 'student' }, admin)
})
test('Private workspace, revisions and milestone approval', async () => {
  const a = await (await database()).read.get('application', id)
  const path = '/workspace/' + a.reference
  await get(path, other, 404)
  const submit = {
    action: 'milestone',
    id,
    stage: 'Baseline',
    url: 'https://example.test/work',
    summary: 'First baseline',
  }
  await post(submit, other, 403)
  await post(submit, student)
  assert.match(await get(path, student), /First baseline/)
  const workId = hash(a.id + '|Baseline')
  const feedback = {
    action: 'assessment',
    id,
    workId,
    status: 'Revise',
    version: 1,
    comment: 'Check the split',
  }
  await post(feedback, other, 403)
  await post({ action: 'role', email: otherMail, role: 'mentor' }, admin)
  assert.match(await get(path, other), /First baseline/)
  await post(feedback, other)
  assert.match(await get(path, student), /Check the split/)
  await post(submit, student, 409)
  await post({ ...submit, version: 1 }, student)
  await post({ ...feedback, version: 2, status: 'Approved' }, other)
  assert.match(await get(path, student), /1 approved/)
  await post({ ...submit, version: 2 }, student, 409)
  await post({ action: 'role', email: otherMail, role: 'student' }, admin)
  await get(path, other, 404)
})
test('Cohort creation, application blocking, final seat and withdrawal', async () => {
  const call = {
    action: 'cohort',
    id: 'summer',
    title: 'Summer',
    published: 'yes',
    start: '2020-01-01',
    end: '2099-01-01',
    tracks: ['ai-ml'],
    capacity: 1,
    description: 'Practice',
  }
  await post({ ...call, tracks: ['ai-ml', track] }, admin, 400)
  await post({ ...call, paused: 'yes' }, admin)
  const form = { ...apply, cohort: 'summer', track: 'ai-ml', second: '' }
  await post(form, student, 409)
  await post({ ...call, edit: 'yes' }, admin)
  for (const user of [student, other]) await post(form, user)
  const decisions = [studentMail, otherMail].map((e) => ({
    action: 'decision',
    status: 'offered',
    offer: 'ai-ml',
    id: hash(e + '|summer'),
  }))
  await post(decisions[0], admin)
  await post(decisions[1], admin, 409)
  await post(
    { action: 'respond', id: decisions[0].id, status: 'withdrawn' },
    student,
  )
  await post(decisions[1], admin)
})
const entry = {
  action: 'content',
  type: 'publications',
  slug: 'test-paper',
  title: 'Example output',
  tag: 'Preprint',
  summary: 'Abstract',
  body: 'Methods\nFindings',
  authors: 'Example Author',
  date: '2026-01-05',
  url: 'https://example.test/paper',
  image: 'lab',
}
test('Editorial permissions, drafts, revisions, bilingual content, filters and announcements', async () => {
  await post(entry, student, 403)
  await post({ ...entry, url: '' }, admin, 400)
  await post(entry, admin)
  const path = '/research/publications/test-paper'
  await get(path, '', 404)
  await post(
    {
      ...entry,
      edit: 'yes',
      published: 'yes',
      bnTitle: 'বাংলা গবেষণা',
      body: '<example> text',
    },
    admin,
  )
  assert.match(await get(path), /&lt;example&gt;/)
  assert.match(await get('/bn' + path), /বাংলা গবেষণা/)
  assert.match(await get('/research/publications?year=2025'), /No matching/)
  const rev = (await (await database()).read.list('revision'))[0]
  await post({ action: 'restore', id: rev.id }, admin)
  await get(path, '', 404)
  await post(
    { action: 'settings', announcement: 'A new call', link: '/apply' },
    admin,
  )
  assert.match(await get('/'), /A new call/)
})
test('Concurrent bookings respect the last seat, cancellation and event edits', async () => {
  const event = {
    ...entry,
    type: 'events',
    slug: 'meet',
    title: 'Demo Day',
    date: '2099-01-01',
    published: 'yes',
    capacity: 1,
  }
  await post(event, admin)
  const reserve = { action: 'rsvp', id: 'events/meet' }
  const users = [student, other]
  const r = await Promise.all(users.map((u) => post(reserve, u, 0)))
  assert.deepEqual(r.map((x) => x.http).sort(), [200, 409])
  const winner = r.findIndex((x) => x.ok)
  assert.match(await get('/events/meet', users[winner]), /confirmed place/)
  await post({ ...event, edit: 'yes', published: 'no' }, admin, 409)
  await post({ ...reserve, cancel: 'yes' }, users[winner])
  await post(reserve, users[1 - winner])
})
test('Enquiry deduplication, replies, opt-in profiles and email preferences', async () => {
  const d = {
    action: 'inquiry',
    email: studentMail,
    name: 'Test',
    nonce: 'one-attempt',
    message: 'Help',
    consent: 'yes',
  }
  for (const type of ['partner', 'contact', 'sponsor']) {
    const r = await post({ ...d, type })
    assert.ok(r.ref)
    if (type === 'sponsor') assert.match(r.message, /No payment/)
    assert.ok((await post({ ...d, type })).message.includes(r.ref))
    await post(
      {
        action: 'ticket',
        id: r.ref,
        status: 'Answered',
        reply: 'Request logged',
      },
      admin,
    )
  }
  assert.match(await get('/dashboard', student), /Request logged/)
  const sub = {
    action: 'subscribe',
    email: studentMail,
    topics: 'All updates',
    consent: 'yes',
  }
  const { read } = await database()
  assert.equal((await post(sub)).pending, studentMail)
  assert.ok(!(await read.get('subscriber', hash(studentMail))).active)
  await post(sub, student)
  assert.ok((await read.get('subscriber', hash(studentMail))).active)
  const research = 'AI4BD Research Lab calls'
  assert.equal(topicLabel('Previous lab research calls'), research)
  await post({ ...sub, topics: research }, student)
  assert.ok(
    (await get('/preferences', student)).includes(
      'selected>AI4BD Research Lab calls</option>',
    ),
  )
  assert.ok(
    (await get('/admin?tab=access', admin)).includes(
      studentMail + ' · ' + research,
    ),
  )
  await post({ action: 'unsubscribe' }, student)
  assert.equal(await read.get('subscriber', hash(studentMail)), null)
  const profile = {
    action: 'profile',
    name: 'Test',
    bio: 'Career profile sample',
  }
  await post(profile, student)
  assert.doesNotMatch(
    await get('/admin?tab=inbox', admin),
    /Career profile sample/,
  )
  await post({ ...profile, share: 'yes' }, student)
  assert.match(await get('/admin?tab=inbox', admin), /Career profile sample/)
})
test('Research project links and filters, FAQs and restricted partnership inbox', async () => {
  const study = {
    ...entry,
    type: 'studies',
    slug: 'dialects',
    published: 'yes',
    track,
    repo: 'https://example.test/code',
    dataset: 'https://example.test/data',
  }
  await post({ ...study, authors: '' }, admin, 400)
  await post(study, admin)
  assert.match(await get('/research/projects/dialects'), /data statement/)
  assert.match(
    await get('/research/projects?track=research-internship'),
    /Example output/,
  )
  await post(
    {
      action: 'question',
      title: 'What is the topic?',
      answer: 'Dialect evaluation',
      topic: 'research',
      published: 'yes',
    },
    admin,
  )
  assert.match(await get('/faq?topic=research'), /Dialect evaluation/)
  await post({ action: 'role', role: 'partner', email: otherMail }, admin)
  const inbox = await get('/admin?tab=inbox', other)
  assert.doesNotMatch(inbox, /Contact AI4BD · Answered/)
  const record = (await (await database()).read.list('ticket')).find(
    (t) => t.type === 'contact',
  )
  await post({ action: 'ticket', id: record.id, status: 'Closed' }, other, 404)
  await post({ action: 'role', role: 'student', email: otherMail }, admin)
})
test('All staff areas render and sessions can be revoked', async () => {
  for (const tab of [
    'reviews',
    'intakes',
    'programmes',
    'content',
    'inbox',
    'events',
    'access',
    'reports',
  ])
    assert.match(await get('/admin?tab=' + tab, admin), /Staff workspace/)
  await post({ action: 'logout' }, student)
  assert.match(await get('/dashboard', student), /Email verification/)
})
test('Verified signup creates one private profile and resend replaces the old challenge',async()=>{
  const email='new-member@example.test', db=(await database()).read
  const page=await get('/signup')
  assert.match(page,/name="intent" value="signup"/)
  assert.match(page,/autocomplete="name"/)
  const request = {action:'code',intent:'signup',email,name:'New Fellow',phone:'+880 1712345678',country:'Bangladesh',occupation:'Student',institution:'Example University',interest:'AI Product',role:'admin'}
  const old = await post(request)
  const fresh = await post(request)
  const verify = ({challenge,devCode}) => ({action:'verify',email,challenge,code:devCode})
  assert.equal(await db.get('account',hash(email)),null)
  await post(verify(old),'',401)
  const {sid} = await post(verify(fresh))
  assert.ok((await db.get('account',hash(email))).verifiedAt)
  assert.equal((await db.get('profile',hash(email))).name,'New Fellow')
  await get('/admin',sid,403)
  const second = await post(verify(await post({...request,name:'Overwritten'})))
  assert.equal((await db.get('profile',hash(email))).name,'New Fellow')
  assert.match(await get('/account/security',sid),/Active sessions: 2/)
  await post({action:'logoutAll'},second.sid)
  for (const s of [sid,second.sid]) assert.match(await get('/student',s),/Student sign in/)
})

test('A member can read only their own in-app notifications, independent of delivery',async()=>{
  const {write,notify}=await import('../src/db.mjs')
  const email='notice@example.test'
  const sid=await login(email)
  const mid=await write(db=>notify(db,email,'Invitation for a single recipient','Check <my course>'))
  assert.doesNotMatch(await get('/notifications',other),/Invitation for a single recipient/)
  assert.match(await get('/notifications',sid),/Check &lt;my course&gt;/)
  await post({action:'readNotice',id:mid},other,404)
  assert.match(await get('/dashboard',sid),/rail-count">1</)
  assert.match(await get('/notifications?status=new',sid),/Invitation for a single recipient/)
  const marked=await post({action:'readNotice',id:mid,view:'new'},sid)
  assert.equal(marked.path,'/notifications?status=new')
  assert.doesNotMatch(await get(marked.path,sid),/Invitation for a single recipient/)
  assert.doesNotMatch(await get('/dashboard',sid),/rail-count/)
  assert.doesNotMatch(await get('/notifications',sid),/Mark as read/)
  assert.equal((await (await database()).read.get('mail',mid)).state,'pending')
})
test('Account navigation separates sign-in, new registration and authenticated dashboards',async()=>{
  const guest=await get('/portals')
  assert.match(guest,/href="\/login"/)
  assert.match(guest,/href="\/signup"/)
  const registration=await get('/signup')
  assert.match(registration,/Verify &amp; create account/)
  assert.doesNotMatch(registration,/Choose your workspace/)
  for (const url of ['/login','/admin','/business','/student','/teaching','/dashboard']){
    const html=await get(url)
    assert.match(html,/data-action="code"/)
    assert.match(html,/data-action="verify"/)
    assert.match(html,/data-resend/)
    assert.match(html,/data-change-email/)
    assert.match(html,/Verify &amp; sign in/)
  }
  const cookie=await login('navigation@example.test')
  const home=await get('/',cookie)
  assert.match(home,/class="onlyicon account" aria-label="My dashboard" href="\/dashboard"/)
  assert.doesNotMatch(await get('/portals',cookie),/Create an account/)
  assert.match(await get('/signup',cookie),/My dashboard/)
  assert.match(await get('/bn/login'),/লগইন কোড পাঠান/)
})

test('Verified profile validation, password setup, second step and recovery', async()=>{
  const email='auth-methods@example.test', db=(await database()).read
  const signup={action:'code',intent:'signup',email,name:'Example Member',phone:'+880 1712345678',country:'Bangladesh',occupation:'Student',institution:'Example College',interest:'AI Product'}
  await post({...signup,institution:''},'',400)
  await post({...signup,phone:'017'},'',400)
  const answer=({challenge,devCode})=>({action:'verify',email,challenge,code:devCode})
  const {sid}=await post(answer(await post(signup)))
  assert.match(await get('/account/profile',sid),/Example College/)
  assert.match(await get('/account/security',sid),/Set a password/)
  assert.doesNotMatch(await get('/dashboard',sid),/href="\/admin"/)
  await post({...signup,action:'details',occupation:'Educator',institution:''},sid)
  await get('/admin',sid,403)
  assert.equal((await db.get('contact',hash(email))).phone,'+8801712345678')
  const set=answer(await post({action:'code',intent:'security',email},sid))
  const password='local testing long passphrase'
  const change={...set,step:'yes',newPassword:password,confirmPassword:password}
  await post(change,'',401)
  await post({...change,confirmPassword:'mismatch'},sid,400)
  assert.ok((await post(change,sid)).reauth)
  assert.doesNotMatch(JSON.stringify(await db.get('credential',hash(email))),/passphrase/)
  assert.match(await get('/student',sid),/Student sign in/)
  const pwd={action:'password',email,password}
  await post({...pwd,password:'incorrect'},'',401)
  await post({action:'code',email},'',403)
  const otp=await post(pwd)
  assert.ok(otp.challenge && !otp.sid)
  const second=await post(answer(otp))
  await post(answer(otp),'',401)
  assert.match(await get('/dashboard',second.sid),/My dashboard/)
  const reset=answer(await post({action:'code',intent:'recovery',email}))
  const fresh=password+' new'
  const result=await post({...reset,newPassword:fresh,confirmPassword:fresh,next:'/student'})
  assert.equal(result.path,'/login?method=password&updated=1&next=%2Fstudent')
  await post(pwd,'',401)
  assert.match(await get('/student',second.sid),/Student sign in/)
  assert.ok((await post({...pwd,password:fresh})).challenge)
})
test('Password-only option and destination-specific sign-in forms',async()=>{
  const email='single-step@example.test',sid=await login(email)
  const {challenge,devCode}=await post({action:'code',email,intent:'security'},sid)
  const password='unique test fixture for single step'
  await post({action:'verify',email,challenge,code:devCode,newPassword:password,confirmPassword:password},sid)
  const next=await post({action:'password',email,password,next:'/student'})
  assert.equal(next.path,'/student')
  assert.ok(next.sid && !next.challenge)
  assert.match(await get('/account/security',next.sid),/Password or email code/)
  for(const dest of ['/student','/teaching','/business','/admin']){
    const html=await get(dest+'?method=password')
    assert.ok(html.includes('name="next" value="'+dest+'"'))
    assert.match(html,/autocomplete="current-password"/)
  }
})
test('Direct first sign-in is limited to profile completion, samples stay outside reviews',async()=>{
  const email='pending-person@example.test',db=(await database()).read
  const secret='c'.repeat(64),sid='ai4bd='+secret
  const {write}=await import('../src/db.mjs')
  await write(async tx=>{
    await tx.set('session',hash(secret),{onboarding:true,next:'/events/demo',expires:Date.now()+300000},email)
    await tx.set('sample_case','EX-01',{name:'Asha Example',programme:'AI Product',status:'submitted'},'sample')
  })
  assert.match(await get('/dashboard',sid),/Complete your profile/)
  await post({action:'lms.join'},sid,403)
  const completed=await post({action:'details',name:'Member Example',phone:'+880 1712345678',country:'Bangladesh',occupation:'Professional',interest:'Other'},sid)
  assert.equal(completed.path,'/events/demo')
  assert.ok(await db.get('account',hash(email)))
  assert.match(await get('/dashboard',sid),/My dashboard/)
  assert.doesNotMatch(await get('/dashboard',sid),/Asha Example/)
  const staff=await login('admin@example.test')
  const html=await get('/admin?tab=reviews&status=missing',staff)
  assert.match(html,/0 accessible records/)
  assert.match(html,/EX-01 · Asha Example/)
  assert.match(html,/href="\/admin\/learning"/)
})

test('Registration and password recovery retain the requested workspace and tab',async()=>{
  const route='/teaching/example?tab=people'
  const html=await get(route+'&method=password')
  assert.ok(html.includes('href="/business?method=password"'))
  assert.ok(html.includes('href="/teaching/example?tab=people"'))
  const query='?next='+encodeURIComponent(route)
  for(const page of ['/signup','/forgot-password']){
    assert.ok(html.includes('href="'+page+query+'"'))
    const form=await get(page+query)
    assert.ok(form.includes('name="next" value="'+route+'"'))
  }
  const email='new-registration-flow@example.test'
  const otp=await post({action:'code',intent:'signup',email,name:'Example',phone:'+8801712345678',country:'Bangladesh',occupation:'Researcher',interest:'AI Product'})
  assert.ok(otp.lifetime>0&&otp.lifetime<=600000)
  const next='/apply/demo-research-lab?track=research-internship'
  const account=await post({action:'verify',email,challenge:otp.challenge,code:otp.devCode,next})
  assert.equal(account.path,next)
  assert.match(await get(account.path,account.sid),/Research/)
  assert.match(await get('/admin',account.sid,403),/Return to my dashboard/)
})
test('Return routes stay inside AI4BD and preserve supported selection fields',async()=>{
  const {returnPath}=await import('../src/return-path.mjs')
  for(const value of ['https://other.example','//other.example','/\\other.example','/actions','/login','/signup','/student/../actions','/student/%2f%2fother.example'])
    assert.equal(returnPath(value),'/dashboard')
  assert.equal(returnPath('/admin?tab=reviews&method=password&status=submitted'),'/admin?tab=reviews&status=submitted')
  assert.equal(returnPath('/student/course/item'),'/student/course/item')
})

test('Teaching access enforces a second step even when the member did not opt in',async()=>{
  const email='instructor-check@example.test',sid=await login(email)
  const {write}=await import('../src/db.mjs')
  await write(db=>db.set('role',email,{role:'instructor'}))
  const {challenge,devCode}=await post({action:'code',intent:'security',email},sid)
  const password='example only for a teaching role'
  await post({action:'verify',email,challenge,code:devCode,newPassword:password,confirmPassword:password},sid)
  await post({action:'code',email},'',403)
  const step=await post({action:'password',email,password,next:'/teaching'})
  assert.ok(step.challenge&&!step.sid)
  const result=await post({action:'verify',email,challenge:step.challenge,code:step.devCode,next:'/teaching'})
  assert.equal(result.path,'/teaching')
  assert.match(await get(result.path,result.sid),/Teaching studio/)
  await get('/admin',result.sid,403)
})
