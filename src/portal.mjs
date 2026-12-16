import { cfg, canSign, canMail, neonLogin, practice, hash, check } from './db.mjs'
import {
  locate,
  labels,
  allowed,
  tickets,
  topics,
  labName,
  topicLabel,
  transitions,
} from './catalog.mjs'
import {
  esc,
  icon,
  button,
  link,
  kicker,
  section,
  grid,
  note,
  pill,
  when,
  fields,
  field,
  hidden,
  select,
  tick,
  consent,
  submit,
  form,
  panel,
  page,
  empty,
  details,
} from './ui.mjs'
import { staff } from './staff.mjs'
import { learningPage, hubLinks, learningRoute, entryChoices } from './learning-ui.mjs'
import { project } from './learning.mjs'
const notReady = () =>
  note(
    'Online sign-in is not connected. Please email ' +
      cfg.email +
      ' for assistance.',
    'mail',
  )
const local = () =>
  practice && !canMail
    ? note(
        'Local practice mode. Use a test email only. Your sign-in code will appear here.',
        'lock-keyhole',
      )
    : ''
const compact = (tag, title, desc, body) =>
  page(
    title,
    section(
      '',
      `<div class="split formpage"><div>${kicker(tag)}<h1>${esc(title)}</h1><p>${esc(desc)}</p></div>${body}</div>`,
    ),
  )
const idField = (id) => hidden('id', id)
function login(c) {
  const signup = c.path === '/signup'
  const digits = neonLogin ? 6 : 8
  const { l } = c,
    target =
      signup ? '/student' : c.path === '/login'
        ? c.params.get('next') || '/dashboard'
        : c.path + c.query
  const codeForm = form('code',
    (signup ? hidden('intent','signup') +
      field('name',l('Full name','পুরো নাম'),'','text',true,'autocomplete="name" maxlength="110"') : '') +
    field('email',l('Email address','ইমেইল'),'','email',true,
      'autocomplete="email" placeholder="name@example.com" maxlength="254"'),
    signup ? l('Send verification code','যাচাই কোড পাঠান') : l('Send sign-in code','লগইন কোড পাঠান'))
  const verifyForm = form('verify',
    hidden('email','') + hidden('challenge','') +
    field('code', l(digits+'-digit code',digits+' অঙ্কের কোড'),'','text',true,
      `autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{${digits}}" maxlength="${digits}"`) +
    hidden('next',target),
    signup ? l('Verify & create account','যাচাই করে অ্যাকাউন্ট খুলুন') : l('Verify & sign in','যাচাই করে লগইন করুন'))
  const body = codeForm + `<div id="verify" hidden><p data-instructions></p>${verifyForm}
    <div class="auth-options"><button type="button" class="textbutton" data-resend>${l('Resend code','নতুন কোড পাঠান')}</button>
    <button type="button" class="textbutton" data-change-email>${l('Change email','ইমেইল পরিবর্তন')}</button></div></div>`
  const modes = Object.assign(Object.create(null),{
    student:[l('Student sign in','শিক্ষার্থী লগইন'),l('Resume lessons, submit a project or accept your course invitation.','পাঠ চালিয়ে যান, প্রকল্প জমা দিন অথবা আমন্ত্রণ গ্রহণ করুন।')],
    teaching:[l('Instructor sign in','শিক্ষক লগইন'),l('Prepare course materials, review written answers and follow your learners.','পাঠ সাজান, উত্তর মূল্যায়ন করুন এবং শিক্ষার্থীদের অগ্রগতি দেখুন।')],
    business:[l('Business sign in','প্রতিষ্ঠানের লগইন'),l('Invite colleagues and track training across your team.','সহকর্মীদের আমন্ত্রণ জানান এবং প্রশিক্ষণের অগ্রগতি দেখুন।')],
    admin:[l('Admin sign in','অ্যাডমিন লগইন'),l('Manage intakes, applications, teaching access and certificates.','ভর্তি, আবেদন, শিক্ষকের দায়িত্ব ও সনদ পরিচালনা করুন।')]
  })
  const workspace = target.split(/[?#]/, 1)[0].split('/')[1]
  const demo = workspace==='teaching'?'instructor':modes[workspace]?workspace:'student'
  const [title,desc]=signup ? [l('Create a student account','শিক্ষার্থী অ্যাকাউন্ট খুলুন'),l('Verify your email to start learning. If you already have an account, the code signs you in.','ইমেইল যাচাই করে শুরু করুন। আগে অ্যাকাউন্ট খুলে থাকলে একই কোড দিয়ে লগইন হবে।')] : modes[workspace] || [l('Sign in','সাইন ইন'),l('Use your email to apply, resume a course or check a decision.','আবেদন, কোর্স ও সিদ্ধান্ত দেখতে ইমেইল দিয়ে প্রবেশ করুন।')]
  const other = signup ? link('/login',l('Already registered? Sign in','অ্যাকাউন্ট আছে? লগইন করুন')) :
    link('/signup',l('New student? Create an account','নতুন শিক্ষার্থী? অ্যাকাউন্ট খুলুন'))
  const steps = signup ? `<ol class="account-steps"><li>${l('Enter your name and email.','নাম ও ইমেইল দিন।')}</li>
      <li>${l('Enter the code from your inbox.','ইমেইলে পাওয়া কোড লিখুন।')}</li>
      <li>${l('Open your personal learning dashboard.','আপনার কোর্স ড্যাশবোর্ড খুলুন।')}</li></ol>` : entryChoices(c,'/'+workspace)
  const access = canSign ? local() + body : notReady()
  return page(title,section('',`<div class="split formpage lp-login">
    <div>${kicker('AI4BD  /  '+l('Member portal','সদস্য পোর্টাল'))}<h1>${title}</h1><p>${desc}</p>${steps}</div>
    <div>${panel(l('Email verification','ইমেইল যাচাই'),
      `<p class="auth-hint">${l('Use a one-time email code. No password required.','ইমেইলে পাঠানো একবারের কোড ব্যবহার করুন। পাসওয়ার্ড প্রয়োজন নেই।')}</p>${access}
      <div class="auth-switch">${other}</div>`)}
      <div class="auth-options">${link('/portals',l('All portals','সব পোর্টাল'))}
        ${link('/demo/'+demo,l('Try a sample workspace','নমুনা পোর্টাল দেখুন'))}</div>
    </div></div>`,'','auth-section'))

}
async function notifications(c) {
  const [rows, read] = await Promise.all([c.db.list('mail',c.user,100), c.db.list('readNotice',c.user)])
  const seen = new Set(read.map(r=>r.id))
  rows.sort((a,b)=>(b.created || b.changed)-(a.created || a.changed))
  const cards = rows.map(m => panel(m.subject,
      '<small>'+esc(when(m.created || m.changed))+' · '+(seen.has(m.id)?'Read':'New')+'</small>'+
      '<p class="notice-body">'+esc(m.body)+'</p>'+
      (seen.has(m.id)?'':form('readNotice',idField(m.id),'Mark as read','mini')))).join('')
  return page('Notifications',section('',`<div class="line"><h1>${c.l('Notifications','বার্তা')}</h1>${link('/dashboard','Dashboard')}</div>
    <p>Latest course, invitation and application updates for your verified email.</p>
    ${cards || empty('No notifications yet','Your updates will appear here.',link('/student','My learning'))}`))
}
function newsletter(c, sub) {
  const confirm = c.path === '/preferences',
    pending = sub?.pending || '',
    at = c.user || ''
  const text = confirm
    ? sub?.active
      ? 'Update your interests or unsubscribe at any time.'
      : 'Confirm the topics you want to receive.'
    : 'Choose an area of interest. A verified email is required to activate a subscription.'
  const content =
    form(
      'subscribe',
      field('email', 'Email address', at, 'email', true, at ? 'readonly' : '') +
        select(
          'topics',
          'Email topics',
          topics,
          topicLabel(pending || sub?.topics) || 'All updates',
        ) +
        tick(
          'consent',
          'I agree to receive updates on my chosen topic.',
          false,
          true,
        ),
      c.user ? 'Confirm preferences' : 'Continue to verification',
    ) +
    (sub?.active || pending
      ? form('unsubscribe', '', 'Remove subscription', 'secondary-form')
      : '')
  return compact(
    'AI4BD  /  Email',
    confirm ? 'Email preferences' : 'Stay connected',
    text,
    panel('Newsletter', canSign ? content : notReady()),
  )
}
function wizard(c, cohort, old) {
  const { l } = c
  if (old && old.status !== 'draft')
    return compact(
      'Admissions',
      'Application already recorded',
      'There is one application per intake.',
      panel('Reference ' + old.reference, link('/dashboard', 'See status')),
    )
  const a = old || {},
    options = cohort.tracks.map((t) => [
      t,
      locate(
        c.cat.tracks.find((x) => x.id === t),
        c.bn,
      ).title,
    ])
  const pref = a.preferences || [c.params.get('track') || cohort.tracks[0]]
  const steps = [
    [
      l('Your details', 'আপনার তথ্য'),
      field(
        'name',
        'Full name',
        a.name,
        'text',
        true,
        'maxlength="110" autocomplete="name"',
      ) +
        field(
          'school',
          'University or organisation',
          a.school,
          'text',
          true,
          'maxlength="180"',
        ) +
        field('email', 'Verified email', c.user, 'email', true, 'readonly'),
    ],
    [
      l('Skills & experience', 'দক্ষতা ও অভিজ্ঞতা'),
      field(
        'skills',
        'Relevant skills and project experience',
        a.skills,
        'area',
        true,
        'maxlength="2200"',
      ) +
        field(
          'work',
          'Portfolio or repository (HTTPS, optional)',
          a.work,
          'url',
          false,
          'maxlength="800" pattern="https://.*"',
        ) +
        field(
          'hours',
          'Hours available per week',
          a.hours,
          'number',
          true,
          'min="1" max="100"',
        ),
    ],
    [
      l('Track preferences', 'ট্র্যাকের পছন্দ'),
      options
        .map((_, i) =>
          select(
            ['track', 'second', 'third'][i],
            [
              'First choice',
              'Second choice (optional)',
              'Third choice (optional)',
            ][i],
            i ? [['', 'No additional choice'], ...options] : options,
            pref[i],
            i === 0,
          ),
        )
        .join('') +
        field(
          'statement',
          'Why this pathway? Describe one problem you want to work on.',
          a.statement,
          'area',
          true,
          'maxlength="3600"',
        ),
    ],
    [
      l('Review & submit', 'যাচাই ও জমা'),
      '<dl id="review-summary"></dl>' + consent(),
    ],
  ]
  return page(
    'Application',
    section(
      '',
      `<div class="split formpage"><div>${kicker('Application  /  ' + (cohort.tracks[0].startsWith('research') ? labName : 'Accelerate'))}<h1>${esc(cohort.title)}</h1><p>${esc(cohort.description)}</p><small>Deadline · ${when(cohort.end)}</small><ol class="steps">${steps.map(([a]) => '<li>' + esc(a) + '</li>').join('')}</ol>${link('/dashboard', 'Dashboard')}</div>
 <div class="panel">${form('apply', hidden('cohort', cohort.id) + hidden('version', a.version || 0) + steps.map(([title, body], i) => `<div data-step="${i}" ${i ? 'hidden' : ''}><small>STEP ${i + 1} OF 4</small><h2>${title}</h2>${body}</div>`).join('') + `<div class="buttons"><button type="button" class="btn outline" data-back hidden>Back</button><button type="button" class="btn" data-next>Continue ${icon('arrow-right')}</button>${submit('Submit application', 'data-submit hidden')}</div><button type="button" class="textbutton" data-save>Save draft</button><small class="draft-time" aria-live="polite">${a.changed ? 'Last saved · ' + when(a.changed) : 'Continuing saves each completed step.'}</small>`, '', 'wizard')}</div></div>`,
    ),
  )
}
function applicationCard(a, c) {
  const selected = a.preferences.map(
    (x) => c.cat.tracks.find((t) => t.id === x)?.title || x,
  )
  const track = c.cat.tracks.find((t) => t.id === a.offer)?.title
  const resume = c.cat.cohorts.find(
    (x) => x.id === a.cohort && x.state === 'Open',
  )
  return `<article class="panel"><div class="line">${pill(labels[a.status])}<small>${esc(a.reference)}</small></div><h3>${esc(a.title)}</h3><p>${esc(selected.join(' → '))}</p>
 ${track ? note('Track · ' + track) : ''}${a.note ? '<p>' + esc(a.note) + '</p>' : ''}${a.feedback ? '<h4>Mentor feedback</h4><p>' + esc(a.feedback) + '</p>' : ''}
 ${a.history ? '<details><summary>History ' + icon('chevron-down') + '</summary>' + a.history.map((h) => '<p>' + labels[h.status] + ' · ' + when(h.at) + '</p>').join('') + '</details>' : ''}
 ${a.status === 'accepted' ? button('/workspace/' + a.reference, 'Project workspace') : ''}
 ${a.status === 'draft' ? (resume ? button('/apply/' + a.cohort, 'Resume draft') : note('Intake closed. Draft kept.', 'clock')) : ''}
 ${a.status === 'offered' ? `<div class="buttons">${form('respond', idField(a.id) + hidden('status', 'accepted'), 'Accept offer', 'confirm') + form('respond', idField(a.id) + hidden('status', 'declined'), 'Decline', 'confirm')}</div>` : transitions[a.status] ? form('respond', idField(a.id) + hidden('status', 'withdrawn'), 'Withdraw application', 'secondary-form confirm') : ''}</article>`
}
async function dashboard(c) {
  const [apps, bookings, p, requests, sessions] = await Promise.all(
    ['application', 'booking', 'profile', 'ticket', 'session'].map((k) =>
      c.db.list(k, c.user),
    ),
  )
  const profile = p[0] || {}
  return page(
    'Dashboard',
    section(
      '',
      `<div class="line">${kicker(c.user)}${form('logout', '', 'Sign out', 'mini')}</div><h1>${c.l('My dashboard', 'আমার ড্যাশবোর্ড')}</h1>
 ${profile.name ? '<p>'+esc(c.l('Welcome, ','স্বাগতম, ')+profile.name)+'</p>':''}
 <div class="buttons">${!['student','instructor'].includes(c.role) ? button('/admin', 'Staff workspace') : ''}${button('/apply', 'Applications', 'outline') + button('/preferences', 'Email preferences', 'outline')}</div>`,
    ) +
      await hubLinks(c) + section('',details('Account and devices',
        '<p>Active sessions: '+sessions.filter(s=>s.expires>Date.now()).length+'</p>'+
        form('logoutAll','','Sign out on all devices','mini confirm'))) + section(
        'Applications',
        apps.length
          ? grid(apps.map((a) => applicationCard(a, c)).join(''), 2)
          : empty(
              'No applications yet',
              'Choose an intake and save your first draft.',
              button('/apply', 'Browse intakes'),
            ),
        '',
        'soft',
      ) +
      section(
        'Your bookings',
        bookings.length
          ? grid(
              bookings
                .map((b) =>
                  panel(
                    b.title,
                    `<p>${when(b.date)}</p>${form('rsvp', idField(b.event) + hidden('cancel', 'yes'), 'Cancel booking', 'secondary-form confirm')}`,
                  ),
                )
                .join(''),
              2,
            )
          : link('/events', 'Browse events and mentoring sessions'),
      ) +
      (requests.length
        ? section(
            'Your requests',
            grid(
              requests
                .map((t) =>
                  panel(
                    tickets[t.type],
                    pill(t.status) +
                      `<p>${t.id}</p><p>${esc(t.reply || '')}</p>`,
                  ),
                )
                .join(''),
              2,
            ),
          )
        : '') +
      section(
        'Your professional profile',
        form(
          'profile',
          fields(
            field('name', 'Name', profile.name) +
              field(
                'url',
                'Public portfolio (optional)',
                profile.url,
                'url',
                false,
              ),
          ) +
            field(
              'bio',
              'Professional summary',
              profile.bio,
              'area',
              true,
              'maxlength="1500"',
            ) +
            tick(
              'share',
              'Let AI4BD’s partnerships team view this profile to arrange employer introductions. I can withdraw permission here.',
              profile.share,
            ),
          'Save preferences',
          'panel',
        ),
        '',
        'soft',
      ),
  )
}
async function workspace(c) {
  const { db, role, user, cat } = c
  const key = c.path.split('/').pop()
  const apps = await db.list(
    'application',
    allowed(role, 'director', 'mentor') ? undefined : user,
  )
  const a = apps.find((a) => a.reference === key && a.status === 'accepted'),
    own = a?.owner === user
  check(
    a &&
      (own ||
        allowed(role, 'director') ||
        (role === 'mentor' && a.mentor === user)),
    'Workspace unavailable.',
    404,
  )
  const track = cat.tracks.find((t) => t.id === a.offer)
  const work = (await db.list('milestone', a.owner)).filter(
    (m) => m.app === a.id,
  )
  const {stages,entry,writable}=await project(db,a)
  const revisions=(await db.list('evidenceRevision',a.owner)).filter(m=>m.app===a.id)
  const count = work.filter((x) => x.status === 'Approved').length
  const header = section(
    '',
    `<div class="line">${kicker(track.lab ? labName : 'AI4BD Accelerate')}${link(own ? '/dashboard' : '/admin?tab=reviews', own ? 'Dashboard' : 'Applications')}</div><h1>${c.l('Project workspace', 'প্রকল্পের কাজ')}</h1><p>${esc(a.name)} · ${esc(track.title)} · ${esc(a.reference)}</p>${note(count + ' approved milestones · ' + work.length + ' submitted. ' + (a.mentor ? 'Mentor assigned.' : 'Programme staff can review work until a mentor is assigned.'))}`,
  )
  function editor(entry) {
    const current = entry || {}
    return form(
      'milestone',
      idField(a.id) +
        hidden('version', current.version || 0) +
        (entry
          ? hidden('stage', entry.stage)
          : select(
              'stage',
              'Milestone',
              stages.filter((s) => !work.some((m) => m.stage === s)),
            )) +
        field(
          'summary',
          'Question, work completed, evidence and limitations',
          current.summary,
          'area',
          true,
          'maxlength="3200"',
        ) +
        field(
          'url',
          'Report, notebook or repository (HTTPS)',
          current.url,
          'url',
          true,
        ) +
        '<small>Grant the team access to the document. Do not include credentials, raw personal data or restricted datasets.</small>' +
        tick(
          'request',
          'I would like to discuss sharing this work. Publication requires a separate editorial review and permission.',
          current.request,
        ),
      entry ? 'Send revision' : 'Submit for review',
    )
  }
  const rows = work
    .map((m) => {
      let controls = ''
      if (own && writable && m.status === 'Revise') controls = editor(m)
      if (!own && m.status === 'Awaiting review')
        controls = form(
          'assessment',
          idField(a.id) +
            hidden('workId', m.id) +
            hidden('version', m.version) +
            select('status', 'Assessment', ['Revise', 'Approved']) +
            field(
              'comment',
              'Feedback for the fellow',
              '',
              'area',
              true,
              'maxlength="3000"',
            ),
          'Send assessment',
          'confirm',
        )
      return panel(
        m.stage,
        `<div class="line">${pill(m.status)}<small>Version ${m.version} · ${when(m.submitted)}</small></div><p class="pre">${esc(m.summary)}</p>${link(m.url, 'Open submitted work')}${m.comment ? note('Reviewer feedback · ' + m.comment) : ''}${m.request ? note('Discussion requested about sharing. This work remains private.', 'lock-keyhole') : ''}${revisions.filter(r=>r.stage===m.stage).map(r=>details('Previous submission · '+r.version,'<p>'+esc(r.summary)+'</p>'+link(r.url,'View previous work')+note(r.comment))).join('')}${controls}`,
      )
    })
    .join('')
  return page(
    'Private project workspace',
    header + (entry && own ? '<div class="wrap">'+button('/student/'+entry.id,'Learning & quizzes','outline')+
        (writable?'':note('Access expired. Contact the programme team.'))+'</div>' : '') +
      section(
        '',
        `<div class="split formpage"><div>${own && writable && stages.some(s=>!work.some(m=>m.stage===s)) ? panel('New milestone', editor()) : panel('Programme brief', '<p>' + esc(track.outcome) + '</p>' + link(track.href, 'View pathway'))}</div><div>${rows || empty('No milestones yet', 'Once work is submitted, this page will show its status and reviewer feedback.')}</div></div>`,
        '',
        'soft',
      ),
  )
}
export async function portal(c) {
  const { path, user } = c
  if(learningRoute(path)){
    c.private=true
    if(!user && !path.startsWith('/verify/'))return login(c)
    return learningPage(c)
  }
  if (path === '/subscribe')
    return newsletter(c, user && (await c.db.get('subscriber', hash(user))))
  if (
    ![
      '/admin',
      '/dashboard',
      '/login',
      '/signup',
      '/notifications',
      '/preferences',
      '/application/status',
    ].includes(path) &&
    !path.startsWith('/apply/') &&
    !path.startsWith('/workspace/')
  )
    return null
  if (!user) return login(c)
  if (path === '/notifications') return notifications(c)
  if (path === '/admin') return staff(c)
  if (path.startsWith('/workspace/')) return workspace(c)
  if (path === '/preferences')
    return newsletter(c, await c.db.get('subscriber', hash(user)))
  if (path.startsWith('/apply/')) {
    const t = c.cat.cohorts.find((r) => r.id === path.slice(7))
    check(t, 'Intake not found.', 404)
    if (t.state !== 'Open')
      return compact(
        'Applications',
        'Intake unavailable',
        'Applications are currently ' + t.state.toLowerCase() + '.',
        panel('Next step', link('/apply', 'Other intakes')),
      )
    return wizard(c, t, await c.db.get('application', hash(user + '|' + t.id)))
  }
  return dashboard(c)
}
