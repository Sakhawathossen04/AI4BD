import { check } from './db.mjs'
import { workspaceDirectory } from './workspace-ui.mjs'
import {
  catalog,
  roles,
  collections,
  base,
  photos,
  allowed,
  tickets,
  labels,
  transitions,
  partnerTicket,
  topicLabel,
} from './catalog.mjs'
import {
  esc,
  button,
  link,
  kicker,
  section,
  grid,
  note,
  when,
  dt,
  fields,
  field,
  hidden,
  select,
  tick,
  form,
  page,
  panel,
  details,
  empty,
} from './ui.mjs'
const idField = (id) => hidden('id', id)
const lines = (arr) =>
  '<dl>' +
  arr.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('') +
  '</dl>'
const none = () => empty('No records yet', 'New records will appear here.')
const dateField = (k, label, v, req = true) =>
  field(k, label + ' (Dhaka)', dt(v), 'datetime-local', req)
function cohortEditor(cat, t = {}) {
  return form(
    'cohort',
    hidden('edit', t.id ? 'yes' : 'no') +
      fields(
        field(
          'id',
          'URL name',
          t.id,
          'text',
          true,
          t.id ? 'readonly' : 'placeholder="accelerate-spring"',
        ) + field('title', 'Intake title', t.title),
      ) +
      '<fieldset><legend>Tracks from one division</legend>' +
      cat.tracks
        .map((p) =>
          tick('tracks', p.title, t.tracks?.includes(p.id), false, p.id),
        )
        .join('') +
      '</fieldset>' +
      fields(
        dateField('start', 'Opens', t.start) +
          dateField('end', 'Closes', t.end),
      ) +
      field(
        'capacity',
        'Total available places',
        t.capacity || 20,
        'number',
        true,
        'min="1" max="10000"',
      ) +
      field(
        'description',
        'Conditions, fee, supervisor, format and time commitment',
        t.description,
        'area',
        true,
        'maxlength="2300"',
      ) +
      tick('published', 'Publish this intake', t.published) +
      tick('paused', 'Temporarily pause applications', t.paused),
    'Save intake',
  )
}
function questionEditor(q = {}) {
  return form(
    'question',
    idField(q.id) +
      select('topic', 'Topic', ['programs', 'research', 'support'], q.topic) +
      field('title', 'Question', q.title) +
      field('answer', 'Answer', q.answer, 'area') +
      field('bnTitle', 'প্রশ্ন', q.bnTitle, 'text', false) +
      field('bnAnswer', 'উত্তর', q.bnAnswer, 'area', false) +
      tick('published', 'Publish this answer', q.published),
    'Save question',
  )
}
function contentEditor(cat, a = {}) {
  const update = a.id
    ? hidden('edit', 'yes') +
      hidden('type', a.type) +
      hidden('slug', a.slug) +
      note('URL · ' + base(a.type) + '/' + a.slug)
    : fields(
        select(
          'type',
          'Collection',
          Object.entries(collections).map(([k, v]) => [k, v[0]]),
        ) +
          field(
            'slug',
            'URL name',
            '',
            'text',
            true,
            'placeholder="my-article"',
          ),
      )
  return form(
    'content',
    update +
      field('title', 'Title or name', a.title) +
      field('tag', 'Topic, status or professional role', a.tag) +
      field('summary', 'Summary', a.summary, 'area', true, 'maxlength="700"') +
      field(
        'body',
        'Body (plain text, one paragraph per line)',
        a.body,
        'area',
        true,
        'maxlength="18000"',
      ) +
      fields(
        field(
          'authors',
          'Authors, project supervisor or affiliation',
          a.authors,
          'text',
          false,
        ) +
          field(
            'url',
            'Source, DOI or profile URL (HTTPS)',
            a.url,
            'url',
            false,
          ),
      ) +
      '<small>Publications require authors, date and a source. Vacancies require a closing date and source. Events need a date and capacity. Name a supervisor for each public study.</small>' +
      fields(
        dateField('date', 'Date or deadline', a.date, false) +
          field(
            'capacity',
            'Event places',
            a.capacity || 25,
            'number',
            false,
            'min="1"',
          ),
      ) +
      select('image', 'Photo', photos, a.image) +
      details(
        'Research and project links',
        field(
          'venue',
          'Venue, cohort or project group',
          a.venue,
          'text',
          false,
        ) +
          select(
            'track',
            'Pathway',
            [
              ['', 'No associated pathway'],
              ...cat.tracks.map((t) => [t.id, t.title]),
            ],
            a.track,
            false,
          ) +
          fields(
            field('repo', 'Source code (HTTPS)', a.repo, 'url', false) +
              field(
                'dataset',
                'Data statement (HTTPS)',
                a.dataset,
                'url',
                false,
              ),
          ) +
          fields(
            field('projectLink', 'Live project (HTTPS)', a.demo, 'url', false) +
              field('preprint', 'Manuscript (HTTPS)', a.preprint, 'url', false),
          ),
      ) +
      details(
        'বাংলা সংস্করণ',
        field('bnTitle', 'শিরোনাম', a.bnTitle, 'text', false) +
          field('bnSummary', 'সারাংশ', a.bnSummary, 'area', false) +
          field('bnBody', 'মূল লেখা', a.bnBody, 'area', false),
      ) +
      tick(
        'published',
        'Publish publicly. I have verified the source and permission to share.',
        a.published,
      ),
    'Save entry',
  )
}
async function reporting(db) {
  const [counts, applications, requests, places, subscribers] =
    await Promise.all(
      ['counts', 'application', 'ticket', 'booking', 'subscriber'].map((k) =>
        db.list(k),
      ),
    )
  const names = {
    program_view: 'Programme views',
    compare_open: 'Comparison views',
    application_started: 'First saves or submissions',
    application_submitted: 'Submitted applications',
    inquiry_saved: 'Enquiries',
    subscription_confirmed: 'Confirmed subscriptions',
    project_view: 'Project pages viewed',
  }
  const sum = (k) => counts.reduce((n, row) => n + (row[k] || 0), 0)
  const submitted = applications.filter((a) => a.submitted).length
  const duration = requests
    .filter((t) => t.firstReply)
    .map((t) => (t.firstReply - t.created) / 3600000)
    .sort((a, b) => a - b)
  const median = duration.length
    ? (
        (duration[Math.floor(duration.length / 2)] +
          duration[Math.floor((duration.length - 1) / 2)]) /
        2
      ).toFixed(1) + ' h'
    : 'No replies yet'
  const metric = (k, v) =>
    '<article class="tile"><span>' +
    esc(k) +
    '</span><h2>' +
    esc(v) +
    '</h2></article>'
  return (
    '<p>All-time operational counts. Views include repeat page loads. Practice mode includes test data.</p>' +
    grid(
      Object.entries(names)
        .map(([k, v]) => metric(v, sum(k)))
        .join('') +
        metric(
          'Submitted / started',
          applications.length
            ? Math.round((100 * submitted) / applications.length) + '%'
            : 'No data',
        ) +
        metric(
          'Enrolled',
          applications.filter((a) => a.status === 'accepted').length,
        ) +
        metric('Current bookings', places.length) +
        metric(
          'Active subscriptions',
          subscribers.filter((s) => s.active).length,
        ) +
        metric('Median time to first reply', median),
    ) +
    note(
      'Daily counts are stored in UTC without application identifiers or contact information.',
      'chart-no-axes-combined',
    )
  )
}
export async function staff(c) {
  const { db, role, user } = c
  check(!['student','instructor'].includes(role), 'This workspace is for authorised staff.', 403)
  if(c.params.get('tab')==='workspaces')check(role==='admin','Administrator access required.',403)
  const manage = allowed(role, 'director'),
    edit = allowed(role, 'director', 'editor'),
    review = allowed(role, 'reviewer', 'director', 'mentor'),
    inbox = allowed(role, 'director', 'partner')
  const opts = [
    ['reviews', role === 'mentor' ? 'My fellows' : 'Applications', review],
    ['intakes', 'Intakes', manage],
    ['programmes', 'Programmes', edit],
    ['content', 'Publishing', edit],
    ['inbox', 'Enquiries', inbox],
    ['events', 'Bookings', manage],
    ['reports', 'Insights', manage],
    ['workspaces', c.l('Workspace accounts','ওয়ার্কস্পেস অ্যাকাউন্ট'), role === 'admin'],
    ['access', 'Access & mail', role === 'admin'],
  ].filter((v) => v[2])
  const tab = opts.find((x) => x[0] === c.params.get('tab'))?.[0] || opts[0][0]
  const cat = await catalog(db, true)
  let body = ''
  if (tab === 'workspaces') body = await workspaceDirectory(c)
  if (tab === 'reports') body = await reporting(db)
  if (tab === 'intakes')
    body =
      details('Create intake', cohortEditor(cat)) +
      cat.cohorts
        .map((t) => details(t.title + ' · ' + t.state, cohortEditor(cat, t)))
        .join('')
  if (tab === 'programmes') {
    body = cat.tracks
      .map((t) =>
        details(
          t.title,
          form(
            'track',
            idField(t.id) +
              field('title', 'Title', t.title) +
              field('summary', 'Description', t.summary, 'area') +
              field('requirements', 'Eligibility', t.requirements, 'area') +
              field('modules', 'Modules, separated by |', t.modules, 'area') +
              field('outcome', 'Expected work', t.outcome, 'area') +
              field('bnTitle', 'বাংলা শিরোনাম', t.bnTitle, 'text', false) +
              field('bnSummary', 'বাংলা সারাংশ', t.bnSummary, 'area', false),
            'Save programme',
          ),
        ),
      )
      .join('')
  }
  if (tab === 'content') {
    const s = cat.settings
    body =
      details(
        'Site announcement',
        form(
          'settings',
          field(
            'announcement',
            'Message (blank to remove)',
            s.announcement,
            'text',
            false,
          ) +
            field('link', 'Internal link', s.link, 'text', false) +
            fields(
              dateField('from', 'From', s.from, false) +
                dateField('until', 'Until', s.until, false),
            ),
          'Save announcement',
        ),
      ) +
      details('Create entry', contentEditor(cat)) +
      details(
        'Manage FAQs',
        details('Add FAQ', questionEditor()) +
          cat.questions
            .map((q) => details(q.title, questionEditor(q)))
            .join(''),
      ) +
      cat.items
        .map((a) =>
          details(
            collections[a.type][0] +
              ' / ' +
              a.title +
              (a.published ? '' : ' · Draft'),
            link('/admin?tab=content&preview=' + a.id, 'Preview') +
              contentEditor(cat, a),
          ),
        )
        .join('')
    const preview = cat.items.find((x) => x.id === c.params.get('preview'))
    if (preview)
      body =
        panel(
          preview.title,
          '<p>' +
            esc(preview.summary) +
            '</p><p class="pre">' +
            esc(preview.body) +
            '</p>' +
            link('/admin?tab=content', 'Close preview'),
        ) + body
    const rev = (await db.list('revision', undefined, 40)).filter(
      (r) => r.item.type !== 'events',
    )
    if (rev.length)
      body += details(
        'Recent revisions',
        rev
          .map((r) =>
            form(
              'restore',
              idField(r.id) + esc(r.item.title + ' · ' + when(r.changed)),
              'Restore',
              'mini confirm',
            ),
          )
          .join(''),
      )
  }
  if (tab === 'reviews') {
    const [apps, revs] = await Promise.all([
      db.list('application'),
      db.list('review', manage ? undefined : user),
    ])
    const visible = apps.filter(
      (a) =>
        a.status !== 'draft' &&
        (manage ||
          (role === 'reviewer' && a.reviewer === user) ||
          (role === 'mentor' && a.status === 'accepted' && a.mentor === user)),
    )
    const status=c.params.get('status')||''
    const filtered=visible.filter(a=>!status||a.status===status)
    const choices=Object.entries(labels).filter(([k])=>k!=='draft')
    const examples=manage?await db.list('sample_case'):[]
    body = `<form method="get" action="/admin" class="review-filter">${hidden('tab','reviews')}
      ${select('status','Application status',[['','All statuses'],...choices],status,false)}<button type="submit" class="btn compact">Filter</button></form>
      <p>${filtered.length} accessible records · ${filtered.filter(v=>['submitted','review'].includes(v.status)).length} awaiting review</p>`
    if(examples.length)body+=details('Sample applications · read only',
      '<p>These fictional examples are excluded from all totals. Student submissions appear here after submission. Review the application, record a decision and check the applicant’s dashboard for the result.</p>'+
      examples.map(v=>'<p><strong>'+esc(v.id+' · '+v.name)+'</strong> — '+esc(v.programme)+' · '+esc(labels[v.status])+'</p>').join(''))
    if(!filtered.length)body+=note('No applications match this view.')
    body +=
      filtered
        .map((a) => {
          const meta = lines([
            ['Intake', a.title],
            ['Choices', a.preferences.join(', ')],
            ['Institution', a.school],
            ['Skills', a.skills],
            ['Portfolio', a.work],
            ['Hours', a.hours],
            ...(role === 'mentor'
              ? []
              : [
                  ['Statement', a.statement],
                  ['Submitted', when(a.submitted)],
                ]),
            ...(manage
              ? [
                  ['Contact', a.owner],
                  ['Reviewer', a.reviewer],
                  ['Mentor', a.mentor],
                ]
              : []),
          ])
          const reviewNotes =
            role === 'mentor'
              ? ''
              : revs
                  .filter((r) => r.app === a.id)
                  .map((r) =>
                    note(
                      r.owner + ' · ' + r.score + '/5 · ' + r.comment,
                      'notebook-pen',
                    ),
                  )
                  .join('')
          const assign =
            manage &&
            a.owner !== user &&
            (transitions[a.status] || a.status === 'accepted')
              ? form(
                  'assign',
                  idField(a.id) +
                    field(
                      'email',
                      a.status === 'accepted'
                        ? 'Mentor email'
                        : 'Reviewer email',
                      '',
                      'email',
                    ),
                  'Assign',
                )
              : ''
          const review =
            transitions[a.status] && a.owner !== user && role !== 'mentor'
              ? form(
                  'review',
                  idField(a.id) +
                    field(
                      'score',
                      'Score 1–5',
                      3,
                      'number',
                      true,
                      'min="1" max="5"',
                    ) +
                    field('comment', 'Private review notes', '', 'area'),
                  'Save review',
                )
              : ''
          const decision =
            manage && a.owner !== user && transitions[a.status]
              ? form(
                  'decision',
                  idField(a.id) +
                    fields(
                      select(
                        'status',
                        'Publish status',
                        transitions[a.status].map((t) => [t, labels[t]]),
                      ) + select('offer', 'Track for offer', a.preferences),
                    ) +
                    field(
                      'note',
                      'Message visible to applicant',
                      '',
                      'area',
                      false,
                    ),
                  'Publish decision',
                  'confirm',
                )
              : ''
          const feedback =
            a.status === 'accepted' && a.owner !== user
              ? form(
                  'feedback',
                  idField(a.id) +
                    field(
                      'comment',
                      'Feedback visible to fellow',
                      a.feedback,
                      'area',
                    ),
                  'Share feedback',
                )
              : ''
          return details(
            a.reference + ' · ' + a.name + ' · ' + labels[a.status],
            meta +
              reviewNotes +
              assign +
              review +
              decision +
              feedback +
              (a.status === 'accepted'
                ? button('/workspace/' + a.reference, 'Review milestones')
                : ''),
          )
        })
        .join('') || none()
  }
  if (tab === 'inbox') {
    const requests = (await db.list('ticket')).filter(
      (t) => role !== 'partner' || partnerTicket(t),
    )
    body =
      requests
        .map((t) =>
          details(
            t.id + ' · ' + tickets[t.type] + ' · ' + t.status,
            lines([
              ['Name', t.name],
              ['Email', t.owner],
              ['Organisation', t.org],
              ['Topic', t.topic],
              ['Details', t.message],
              ['Availability', t.time],
              ['Track', t.track],
              ['Link', t.url],
              ['Amount', t.amount + ' ' + t.currency],
              ['Last reply', t.reply],
            ]) +
              form(
                'ticket',
                idField(t.id) +
                  select(
                    'status',
                    'Status',
                    ['New', 'Assigned', 'Answered', 'Closed'],
                    t.status,
                  ) +
                  field(
                    'reply',
                    'Reply to requester (optional)',
                    '',
                    'area',
                    false,
                  ),
                'Save and queue reply',
              ),
          ),
        )
        .join('') || none()
    const profiles = (await db.list('profile')).filter((p) => p.share)
    body += details(
      'Opt-in professional profiles',
      profiles
        .map((p) =>
          panel(
            p.name,
            `<p>${esc(p.bio)}</p><p>${esc(p.url)} · ${esc(p.owner)}</p>`,
          ),
        )
        .join('') || none(),
    )
  }
  if (tab === 'events')
    body =
      (await db.list('booking'))
        .map((b) =>
          note(
            b.title + ' · ' + when(b.date) + ' · ' + b.owner,
            'calendar-days',
          ),
        )
        .join('') || none()
  if (tab === 'access') {
    const people = await db.list('role'),
      mail = await db.list('mail', undefined, 150),
      audit = await db.list('audit', undefined, 100),
      subs = await db.list('subscriber')
    body =
      link('/admin?tab=workspaces',c.l('View accounts by workspace','ওয়ার্কস্পেস অনুযায়ী অ্যাকাউন্ট দেখুন')) +
      details(
        'Team permissions',
        form(
          'role',
          field('email', 'Team member email', '', 'email') +
            select('role', 'Permission', roles.slice(1), 'student'),
          'Set permission',
          'confirm',
        ) + people.map((r) => note(r.id + ' · ' + r.role)).join(''),
      ) +
      details(
        'Confirmed newsletter subscribers',
        subs
          .filter((s) => s.active)
          .map((s) => note(s.owner + ' · ' + topicLabel(s.topics), 'mail'))
          .join('') || none(),
      ) +
      details(
        'Outbox · ' +
          mail.filter((r) => r.state === 'pending').length +
          ' pending',
        mail
          .map(
            (m) =>
              note(m.owner + ' · ' + m.subject + ' · ' + m.state, 'mail') +
              (m.state === 'pending'
                ? form('retry', idField(m.id), 'Retry', 'mini')
                : ''),
          )
          .join('') || none(),
      ) +
      details(
        'Audit history',
        audit
          .map((a) =>
            note(
              when(a.changed) +
                ' · ' +
                a.owner +
                ' · ' +
                a.event +
                ' · ' +
                a.target,
              'history',
            ),
          )
          .join('') || none(),
      )
  }
  return page(
    'Staff workspace',
    section(
      '',
      `${kicker('Staff  /  ' + role)}<h1>Staff workspace</h1><div class="lp-tabs staff-tabs">${opts.map(([v,k])=>'<a href="/admin?tab='+v+'" '+(v===tab?'aria-current="page"':'')+'>'+esc(k)+'</a>').join('')}</div><div class="adminbody">${body}</div>`,
    ),
  )
}
