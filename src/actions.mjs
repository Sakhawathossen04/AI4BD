import {
  cfg,
  canSign,
  neonLogin,
  enabled,
  practice,
  canMail,
  check,
  hash,
  ref,
  token,
  otp,
  write,
  notify,
  deliver,
  flush,
  HTTPError,
} from './db.mjs'
import {
  catalog,
  collections,
  photos,
  roleFor,
  allowed,
  roles,
  transitions,
  labels,
  tickets,
  topics,
  partnerTicket,
} from './catalog.mjs'
import { assist } from './assistant.mjs'
import { sendNeonCode, verifyNeonCode } from './neon-login.mjs'
import { learningAction } from './learning-actions.mjs'
import { admit, project, notice } from './learning.mjs'
function mail(v) {
  const s = String(v || '')
    .toLowerCase()
    .trim()
  check(
    /^[a-z0-9._+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(s) && s.length <= 254,
    'Enter a valid email address.',
  )
  return s
}
function choice(v, options) {
  check(options.includes(v), 'Select a valid option.')
  return v
}
function url(v) {
  if (!v) return ''
  let u
  try {
    u = new URL(v)
  } catch {}
  check(
    u &&
      u.protocol === 'https:' &&
      !u.username &&
      !u.password &&
      v.length <= 800,
    'Use an HTTPS URL without credentials.',
  )
  return u.href
}
function date(s) {
  if (!s) return ''
  check(Number.isFinite(Date.parse(s)), 'Check the date.')
  return new Date(s).toISOString()
}
function slug(v) {
  check(
    typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,68}$/.test(v),
    'Use lowercase letters, numbers and dashes in the URL name.',
  )
  return v
}
function num(v, min, max = 10000) {
  const x = Number(v)
  check(Number.isInteger(x) && x >= min && x <= max, 'Invalid number.')
  return x
}
const go = (path) => ({ ok: true, path })
const saved = (message) => ({ ok: true, message })
const tab = (name) => go('/admin?tab=' + name)
async function quota(db, key, max, window) {
  const id = hash(key),
    r = await db.get('quota', id)
  const now = Date.now(),
    s = r && r.reset > now ? r : { count: 0, reset: now + window }
  check(s.count < max, 'Too many attempts. Please try later.', 429)
  await db.set('quota', id, { ...s, count: s.count + 1 })
}
export async function perform(d, c) {
  check(
    enabled,
    'Online storage is unavailable. Contact our team by email.',
    503,
  )
  const { action } = d,
    { user, ip, session } = c
  const val = (k, n = 180, required = true) => {
    const v = typeof d[k] === 'string' ? d[k].trim() : ''
    check(
      (v || !required) && v.length <= n,
      'Check the ' + k + ' field (maximum ' + n + ' characters).',
    )
    return v
  }
  const opt = (k, n) => val(k, n, false)
  const consent = () =>
    check(d.consent === 'yes', 'Confirm your consent before submitting.')
  if (action === 'code' || action === 'verify') {
    check(
      canSign,
      'Account services are not configured. Contact the programme team.',
      503,
    )
    const email = mail(d.email)
    if (action === 'code') {
      const code = otp(),
        id = token(18)
      const name = d.intent === 'signup' ? val('name', 110) : ''
      const onboarding = name ? {name} : {}
      await write(async (db) => {
        await db.cleanup()
        await quota(db, 'otp:' + email, 5, 600000)
        await quota(db, 'send:' + ip, 40, 600000)
        // Only the newest challenge is valid for this email.
        for (const old of await db.list('otp', email)) await db.del('otp', old.id)
        await db.set(
          'otp',
          id,
          neonLogin
            ? { ...onboarding, provider: 'neon', expires: Date.now() + 300000, tries: 0 }
            : { ...onboarding, digest: hash(id + code), expires: Date.now() + 600000, tries: 0 },
          email,
        )
      })
      try {
        if (neonLogin) await sendNeonCode(email)
        else await deliver(
          email,
          'Your AI4BD sign-in code',
          'Use ' + code + ' within ten minutes to sign in. If you did not request it, ignore this email.',
          id,
        )
      } catch (error) {
        await write(db => db.del('otp', id))
        throw error
      }
      return {
        ok: true,
        challenge: id,
        ...(practice && !canMail ? { devCode: code } : {}),
      }
    }
    const id = val('challenge', 40),
      sid = token(32)
    if (neonLogin) await verifyNeonCode(id, email, val('code', 12))
    const success = await write(async (db) => {
      const r = await db.get('otp', id)
      if (!r || r.owner !== email || Date.now() >= r.expires)
        return false
      if (neonLogin ? r.provider !== 'neon' : r.provider || r.tries >= 5) return false
      if (!neonLogin && hash(id + val('code', 12)) !== r.digest) {
        await db.set('otp', id, { ...r, tries: r.tries + 1 })
        return false
      }
      await db.del('otp', id)
      const accountId = hash(email)
      const account = await db.get('account', accountId)
      await db.set('account', accountId, {
        verifiedAt: account?.verifiedAt || Date.now(), lastLogin: Date.now(),
      }, email)
      if (!account && r.name && !(await db.get('profile', accountId))) {
        await db.set('profile', accountId, {name: r.name, share: false, bio:'', url:''}, email)
      }
      if (session) await db.del('session', hash(session))
      await db.set(
        'session',
        hash(sid),
        { expires: Date.now() + 604800000 },
        email,
      )
      return true
    })
    check(
      success,
      'Code incorrect or expired. Request another code if needed.',
      401,
    )
    return { ...go('/dashboard'), cookie: sid }
  }
  if (action==='assist.lesson'||action==='assist.draft')
    return assist(d,{user,val,quota})
  if (action === 'logoutAll') {
    check(user, 'Sign in to continue.', 401)
    await write(async db => {
      for (const s of await db.list('session', user)) await db.del('session', s.id)
      await db.log(user,'Signed out of all devices','self')
    })
    return { ...go('/login'), cookie: '' }
  }
  if (action === 'logout') {
    if (session) await write((db) => db.del('session', hash(session)))
    return { ...go('/'), cookie: '' }
  }
  const out = await write(async (db) => {
    if (action === 'inquiry') {
      await quota(db, 'contact:' + ip, 20, 3600000)
      consent()
      const email = mail(d.email),
        type = choice(d.type, Object.keys(tickets))
      const key = hash(type + email + val('nonce', 80)),
        old = await db.get('receipt', key)
      if (old)
        return {
          ...saved('Request already saved. Reference ' + old.ref),
          ref: old.ref,
        }
      const id = ref('BD'),
        amount = opt('amount', 12)
      if (amount) num(amount, 1, 10000000)
      await db.set(
        'ticket',
        id,
        {
          type,
          name: val('name', 100),
          org: opt('org'),
          topic: opt('topic'),
          message: val('message', 4000),
          track: opt('track'),
          time: opt('time'),
          url: url(opt('url', 800)),
          amount,
          currency: amount ? choice(d.currency, ['GBP', 'BDT', 'USD']) : '',
          status: 'New',
          created: Date.now(),
          policy: 'v1',
        },
        email,
      )
      await db.set('receipt', key, { ref: id })
      await db.count('inquiry_saved')
      return {
        ...saved(
          'Request received. Your reference is ' +
            id +
            '.' +
            (type === 'sponsor' ? ' No payment has been taken.' : ''),
        ),
        ref: id,
        mail: await notify(
          db,
          email,
          'AI4BD request ' + id,
          'Your enquiry has been recorded. Reference ' + id + '.',
        ),
      }
    }
    if (action === 'subscribe') {
      consent()
      const email = mail(d.email)
      check(
        email === user || canSign,
        'Email confirmation is unavailable.',
        503,
      )
      await quota(db, 'subscribe:' + ip, 20, 3600000)
      const key = hash(email),
        old = await db.get('subscriber', key),
        topic = choice(d.topics, topics)
      if (user === email) {
        if (!old?.active) await db.count('subscription_confirmed')
        await db.set(
          'subscriber',
          key,
          { topics: topic, active: true, confirmed: Date.now(), policy: 'v1' },
          email,
        )
        return saved(
          'Subscription confirmed. Manage your preferences from the dashboard.',
        )
      }
      if (!old?.active)
        await db.set(
          'subscriber',
          key,
          { pending: topic, requested: Date.now() },
          email,
        )
      return { ...go('/login?next=/preferences'), pending: email }
    }
    check(user, 'Sign in to continue.', 401)
    const role = await roleFor(db, user)
    function permit(...rs) {
      check(allowed(role, ...rs), 'This action is restricted.', 403)
    }
    const cat = await catalog(db, true)
    const getApp = async () => {
      const a = await db.get('application', val('id'))
      check(a, 'Application not found.', 404)
      return a
    }
    const log = (event, id) => db.log(user, event, id)
    if (typeof action === 'string' && action.startsWith('lms.'))
      return learningAction(d,{db,user,role,cat,val,opt,mail,num,choice,url,log,quota})
    if (action === 'readNotice') {
      const message = await db.get('mail', val('id'))
      check(message?.owner === user, 'Message not found.', 404)
      // Keep the outbox untouched so a read cannot restart email delivery.
      await db.set('readNotice', message.id, {readAt: Date.now()}, user)
      return go('/notifications')
    }
    if (action === 'unsubscribe') {
      await db.del('subscriber', hash(user))
      return go('/preferences')
    }
    if (action === 'profile') {
      await db.set(
        'profile',
        hash(user),
        {
          name: val('name', 110),
          bio: val('bio', 1500),
          url: url(opt('url', 800)),
          share: d.share === 'yes',
        },
        user,
      )
      return saved('Your profile preferences are saved.')
    }
    if (action === 'apply') {
      const cohort = cat.cohorts.find((x) => x.id === d.cohort)
      check(
        cohort?.state === 'Open',
        'This intake is unavailable. Your existing draft is safe.',
        409,
      )
      const id = hash(user + '|' + cohort.id),
        old = await db.get('application', id)
      if (old && old.status !== 'draft')
        return { ...go('/dashboard'), ref: old.reference, existing: true }
      check(
        Number(d.version || 0) === (old?.version || 0),
        'Draft changed in another window. Reload to continue.',
        409,
      )
      const prefs = [d.track, d.second, d.third].filter(Boolean)
      check(
        prefs[0] === d.track &&
          prefs.every((t) => cohort.tracks.includes(t)) &&
          new Set(prefs).size === prefs.length,
        'Choose distinct tracks within this intake.',
      )
      const submit = d.mode === 'submit'
      const info = {
        name: val('name', 110, submit),
        school: val('school', 180, submit),
        skills: val('skills', 2200, submit),
        statement: val('statement', 3600, submit),
        work: url(opt('work', 800)),
        hours: val('hours', 35, submit),
      }
      if (info.hours) num(info.hours, 1, 100)
      if (submit) consent()
      const reference =
        old?.reference ||
        ref(cohort.tracks[0].startsWith('research') ? 'AX' : 'AC')
      const rec = {
        ...info,
        preferences: prefs,
        cohort: cohort.id,
        title: cohort.title,
        created: old?.created || Date.now(),
        status: submit ? 'submitted' : 'draft',
        reference,
        version: (old?.version || 0) + 1,
        ...(submit
          ? {
              submitted: Date.now(),
              policy: 'v1',
              history: [{ at: Date.now(), status: 'submitted' }],
            }
          : {}),
      }
      await db.set('application', id, rec, user)
      if (!old) await db.count('application_started')
      if (!submit)
        return {
          ...saved('Draft saved. Continue from the dashboard.'),
          version: rec.version,
        }
      await db.count('application_submitted')
      await log('submitted', reference)
      return {
        ...go('/dashboard'),
        ref: reference,
        mail: await notify(
          db,
          user,
          'AI4BD application ' + reference,
          'Application received for ' +
            cohort.title +
            '. Reference ' +
            reference +
            '. Sign in for updates.',
        ),
      }
    }
    if (action === 'respond') {
      const a = await getApp()
      check(a.owner === user, 'This application is private.', 403)
      const status = choice(d.status, ['accepted', 'declined', 'withdrawn'])
      check(
        status === 'withdrawn'
          ? [
              'submitted',
              'review',
              'interview',
              'waitlist',
              'offered',
            ].includes(a.status)
          : a.status === 'offered',
        'This action is no longer available.',
        409,
      )
      await db.set('application', a.id, {
        ...a,
        status,
        history: [...a.history, { at: Date.now(), status }],
      })
      await log(status, a.reference)
      if (status === 'accepted') {
        const e = await admit(db,cat,a)
        return {...go('/dashboard'),mail:await notice(db,user,'Offer accepted',
          'Your project workspace is ready.',e?'/student/'+e.id:'/workspace/'+a.reference)}
      }
      return go('/dashboard')
    }
    if (action === 'rsvp') {
      const item = cat.items.find(
          (x) => x.type === 'events' && x.id === d.id && x.published,
        ),
        key = hash(user + '|' + val('id'))
      if (d.cancel === 'yes') {
        await db.del('booking', key)
        return go('/dashboard')
      }
      check(
        item && Date.parse(item.date) > Date.now(),
        'Registration closed.',
        409,
      )
      const bookings = await db.list('booking')
      if (bookings.some((x) => x.id === key)) return go('/dashboard')
      check(
        !bookings.some((x) => x.owner === user && x.date === item.date),
        'Another booking overlaps this session.',
        409,
      )
      check(
        bookings.filter((x) => x.event === d.id).length < item.capacity,
        'This session is full.',
        409,
      )
      await db.set(
        'booking',
        key,
        { event: d.id, title: item.title, date: item.date },
        user,
      )
      return {
        ...go('/dashboard'),
        mail: await notify(
          db,
          user,
          'AI4BD booking confirmed',
          item.title + ' — ' + item.date,
        ),
      }
    }
    if (action === 'milestone') {
      const a = await getApp()
      check(
        a.status === 'accepted' && a.owner === user,
        'Only the enrolled fellow can submit work.',
        403,
      )
      const p = await project(db,a)
      check(p.writable,'Learning access expired.',403)
      const stage = choice(d.stage, p.stages),
        key = hash(a.id + '|' + stage),
        old = await db.get('milestone', key)
      check(
        !old || old.status === 'Revise',
        'A submission is already on file.',
        409,
      )
      check(
        Number(d.version || 0) === (old?.version || 0),
        'Refresh for the latest version.',
        409,
      )
      await db.set(
        'milestone',
        key,
        {
          stage,
          app: a.id,
          summary: val('summary', 3200),
          url: url(val('url', 800)),
          status: 'Awaiting review',
          version: (old?.version || 0) + 1,
          submitted: Date.now(),
          comment: old?.comment || '',
          request: d.request === 'yes',
        },
        user,
      )
      if (old) await db.set('evidenceRevision',key+'-'+old.version,old,user)
      if(p.entry) await db.set('enrol',p.entry.id,{...p.entry,activity:Date.now()})
      await log('submitted work', a.reference)
      if(a.mentor) return {...go('/workspace/'+a.reference),mail:await notice(db,a.mentor,'Submission ready',
        'An assigned participant submitted work for review.','/workspace/'+a.reference)}
      return go('/workspace/' + a.reference)
    }
    if (action === 'assessment' || action === 'feedback') {
      permit('director', 'mentor')
      const a = await getApp()
      check(
        a.status === 'accepted' &&
          user !== a.owner &&
          (role !== 'mentor' || a.mentor === user),
        'You are not assigned to this fellow.',
        403,
      )
      const comment = val('comment', 3000)
      if (action === 'feedback') {
        await db.set('application', a.id, { ...a, feedback: comment })
        await log('mentor feedback', a.reference)
        return tab('reviews')
      }
      const row = await db.get('milestone', val('workId'))
      check(
        row &&
          row.app === a.id &&
          row.status === 'Awaiting review' &&
          Number(d.version) === row.version,
        'Please review the latest submission.',
        409,
      )
      await db.set('milestone', row.id, {
        ...row,
        comment,
        status: choice(d.status, ['Approved', 'Revise']),
        reviewer:user, reviewed: Date.now(),
      })
      await log('reviewed work', a.reference)
      return {
        ...go('/workspace/' + a.reference),
        mail: await notify(
          db,
          a.owner,
          'Feedback available',
          a.reference + ' — ' + row.stage + '. Sign in to see your feedback.',
        ),
      }
    }
    if (['assign', 'review', 'decision'].includes(action)) {
      permit('director', 'reviewer')
      const a = await getApp()
      check(
        a.status !== 'draft' && a.owner !== user,
        'This record cannot be reviewed by this account.',
        403,
      )
      if (action === 'review') {
        check(
          (role !== 'reviewer' || a.reviewer === user) && transitions[a.status],
          'Not an active assignment.',
          403,
        )
        await db.set(
          'review',
          hash(a.id + user),
          {
            app: a.id,
            score: num(d.score, 1, 5),
            comment: val('comment', 2500),
          },
          user,
        )
        await log('reviewed', a.reference)
        return tab('reviews')
      }
      permit('director')
      if (action === 'assign') {
        const who = mail(d.email),
          field = a.status === 'accepted' ? 'mentor' : 'reviewer'
        check(
          who !== a.owner && allowed(await roleFor(db, who), field, 'director'),
          'Give the team member the required role first.',
        )
        await db.set('application', a.id, { ...a, [field]: who })
        await log('assigned ' + field, a.reference)
        return tab('reviews')
      }
      const status = choice(d.status, transitions[a.status] || [])
      const offer = status === 'offered' ? choice(d.offer, a.preferences) : ''
      if (offer) {
        const cohort = cat.cohorts.find((x) => x.id === a.cohort)
        const total = (await db.list('application')).filter(
          (x) =>
            x.cohort === a.cohort && ['offered', 'accepted'].includes(x.status),
        ).length
        check(
          cohort && total < cohort.capacity,
          'No places left in this intake.',
          409,
        )
      }
      await db.set('application', a.id, {
        ...a,
        offer,
        status,
        note: opt('note', 1800),
        history: [...a.history, { at: Date.now(), status }],
      })
      await log('decision ' + status, a.reference)
      return {
        ...tab('reviews'),
        mail: await notify(
          db,
          a.owner,
          'AI4BD application update',
          a.reference + ' — ' + labels[status] + '. Sign in for details.',
        ),
      }
    }
    if (action === 'role') {
      permit()
      const who = mail(d.email)
      check(who !== cfg.admin, 'The administrator is configured on the server.')
      await db.set('role', who, { role: choice(d.role, roles.slice(1)) })
      await log('role ' + d.role, who)
      return tab('access')
    }
    if (action === 'ticket') {
      permit('partner', 'director')
      const t = await db.get('ticket', val('id'))
      check(
        t && (role !== 'partner' || partnerTicket(t)),
        'Request not found.',
        404,
      )
      const status = choice(d.status, [
          'New',
          'Assigned',
          'Answered',
          'Closed',
        ]),
        reply = opt('reply', 3000)
      await db.set('ticket', t.id, {
        ...t,
        status,
        assignee: user,
        firstReply: t.firstReply || (reply ? Date.now() : null),
        reply: reply || t.reply,
      })
      await log('ticket ' + status, t.id)
      return {
        ...tab('inbox'),
        mail: reply
          ? await notify(db, t.owner, 'AI4BD response ' + t.id, reply)
          : undefined,
      }
    }
    if (action === 'retry') {
      permit()
      return { ...tab('access'), mail: val('id') }
    }
    const published = d.published === 'yes'
    if (action === 'cohort') {
      permit('director')
      const id = slug(d.id),
        demo = id.startsWith('demo-')
      check(!demo || cfg.demo, 'Reserved intake name.')
      const tracks = Array.isArray(d.tracks) ? d.tracks : [d.tracks]
      check(
        tracks.length > 0 &&
          tracks.every((v) => cat.tracks.some((t) => t.id === v)) &&
          new Set(tracks.map((t) => t.startsWith('research'))).size === 1,
        'Choose tracks from one division.',
      )
      const start = date(d.start),
        end = date(d.end)
      check(
        start && end && start < end,
        'Choose a valid start and a later deadline.',
      )
      const current = cat.cohorts.find((x) => x.id === id)
      check(
        !current || d.edit === 'yes',
        'This intake already exists. Use Edit.',
        409,
      )
      const cohort = {
        title: val('title'),
        description: val('description', 2300),
        tracks,
        start,
        end,
        capacity: num(d.capacity, 1),
        paused: d.paused === 'yes',
        published,
        demo,
      }
      if (current) {
        const apps = (await db.list('application')).filter(
          (a) => a.cohort === id,
        )
        check(
          apps.every((a) => a.preferences.every((t) => tracks.includes(t))),
          'An applicant has selected a track you removed.',
        )
        check(
          apps.filter((a) => ['offered', 'accepted'].includes(a.status))
            .length <= cohort.capacity,
          'Capacity is below outstanding offers.',
        )
      }
      await db.set('cohort', id, cohort)
      await log('saved intake', id)
      return tab('intakes')
    }
    permit('director', 'editor')
    const translations = () => ({
      bnTitle: opt('bnTitle'),
      bnSummary: opt('bnSummary', 700),
    })
    if (action === 'track') {
      const t = cat.tracks.find((t) => t.id === d.id)
      check(t, 'Track not found.', 404)
      await db.set('track', t.id, {
        title: val('title'),
        summary: val('summary', 700),
        requirements: val('requirements', 900),
        modules: val('modules', 1800),
        outcome: val('outcome', 1000),
        ...translations(),
      })
      await log('edited programme', t.id)
      return tab('programmes')
    }
    if (action === 'question') {
      const id = d.id ? slug(d.id) : token(10)
      await db.set('question', id, {
        topic: choice(d.topic, ['programs', 'research', 'support']),
        title: val('title'),
        answer: val('answer', 2200),
        bnTitle: opt('bnTitle'),
        bnAnswer: opt('bnAnswer', 2200),
        published,
      })
      await log('saved FAQ', id)
      return tab('content')
    }
    if (action === 'content') {
      const type = choice(d.type, Object.keys(collections)),
        key = slug(d.slug),
        id = type + '/' + key
      const prev = cat.items.find((i) => i.id === id)
      check(
        !prev || d.edit === 'yes',
        'This URL already exists. Use Edit.',
        409,
      )
      check(
        ![
          'learn/bangla-ai-simulator',
          'alumni/join',
          'stories/submit',
          'opportunities/submit',
        ].includes(id),
        'Reserved URL.',
      )
      const item = {
        type,
        slug: key,
        title: val('title'),
        summary: val('summary', 700),
        body: val('body', 18000),
        image: choice(d.image, photos),
        tag: val('tag', 130),
        url: url(opt('url', 800)),
        date: date(d.date),
        authors: opt('authors', 600),
        capacity: type === 'events' ? num(d.capacity, 1) : 0,
        published,
        ...translations(),
        bnBody: opt('bnBody', 18000),
      }
      if (['publications', 'projects', 'studies', 'rd'].includes(type)) {
        item.venue = opt('venue', 240)
        item.track = d.track
          ? choice(
              d.track,
              cat.tracks.map((x) => x.id),
            )
          : ''
        for (const link of ['repo', 'dataset', 'demo', 'preprint'])
          item[link] = url(opt(link, 800))
      }
      if (type === 'publications')
        check(item.authors, 'Provide the paper authors.')
      if (type === 'studies' && published)
        check(item.authors, 'Name the project supervisor.')
      if (['events', 'opportunities', 'careers', 'publications'].includes(type))
        check(item.date, 'Please specify the date.')
      if (
        ['publications', 'opportunities', 'careers', 'results'].includes(type)
      )
        check(item.url, 'A public source is required.')
      if (type === 'events' && prev) {
        const booked = (await db.list('booking')).filter((b) => b.event === id)
        check(
          !booked.length ||
            (item.date === prev.date &&
              item.capacity >= booked.length &&
              published),
          'Existing reservations must be honoured. Create a separate event for a new date.',
          409,
        )
      }
      if (prev) await db.set('revision', token(16), { item: prev }, id)
      await db.set('content', id, item)
      await log(published ? 'published' : 'saved draft', id)
      return tab('content')
    }
    if (action === 'restore') {
      const rev = await db.get('revision', val('id'))
      check(
        rev && rev.item.type !== 'events',
        'Use the event editor to change an event.',
      )
      const old = await db.get('content', rev.owner)
      if (old) await db.set('revision', token(16), { item: old }, old.id)
      await db.set('content', rev.owner, rev.item)
      await log('restored', rev.owner)
      return tab('content')
    }
    if (action === 'settings') {
      const link = opt('link', 220)
      check(
        !link || (/^\/[a-z0-9/-]*$/.test(link) && !link.includes('//')),
        'Choose a local path, such as /apply.',
      )
      const s = {
        announcement: opt('announcement', 190),
        link,
        from: date(d.from),
        until: date(d.until),
      }
      check(
        !s.until || !s.from || s.from < s.until,
        'Check the announcement dates.',
      )
      await db.set('settings', 'site', s)
      await log('announcement', 'site')
      return tab('content')
    }
    throw new HTTPError('Unknown action.', 404)
  })
  if (out.mail) await flush(out.mail).catch(() => {})
  if(out.delivery){
    await Promise.all(out.delivery.slice(0,practice&&!canMail?100:5).map(id=>flush(id).catch(()=>{})))
    delete out.delivery
  }
  delete out.mail
  return out
}
