import { cfg, enabled, token } from './db.mjs'
import { collections, base, labName, locate, tickets } from './catalog.mjs'
import { courseList, courseDetails, shelf, pathFor } from './course-ui.mjs'
import { slug, coursePath } from './marketing-course.mjs'
import simulator from './simulator.mjs'
import {
  esc,
  icon,
  image,
  button,
  link,
  kicker,
  intro,
  section,
  grid,
  tiles,
  note,
  pill,
  when,
  day,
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
  cards,
  searchIndex,
} from './ui.mjs'
const rows = (data) =>
  `<div class="rows">${data.map(([title, copy, h], i) => `<a href="${esc(h)}"><b>${String(i + 1).padStart(2, '0')}</b><div><h3>${esc(title)}</h3><p>${esc(copy)}</p></div>${icon('arrow-up-right', 26)}</a>`).join('')}</div>`
const FAQs = (c, topic = '') =>
  `<div class="faqs">${c.cat.questions
    .filter((x) => !topic || x.topic === topic)
    .map(
      (q) =>
        `<details><summary>${esc(locate(q, c.bn).title)} ${icon('plus')}</summary><p>${esc((c.bn && q.bnAnswer) || q.answer)}</p></details>`,
    )
    .join('')}</div>`
import { portalIndex, guidedTour } from './tour.mjs'
const by = (c, k) => c.cat.items.filter((x) => x.type === k)
function home(c) {
  const { l } = c
  const left = `<section class="hero"><div class="wrap hero-inner"><div class="hero-text">${kicker(l('AI education & research', 'এআই শিক্ষা ও গবেষণা'))}
 <h1>${l('Building the<br>future of <em>AI</em><br>in Bangladesh.', 'বাংলাদেশে<br><em>এআইয়ের</em> ভবিষ্যৎ<br>গড়ছি আমরা।')}</h1>
 <p>${l('We connect emerging talent in Bangladesh with hands-on fellowships, expert mentors and original research.', 'ফেলোশিপ, অভিজ্ঞ মেন্টর ও মৌলিক গবেষণার মাধ্যমে বাংলাদেশের নতুন প্রজন্মকে এগিয়ে নিচ্ছি।')}</p>
 <div class="buttons">${button('/programs', l('Explore fellowships', 'ফেলোশিপ দেখুন'), '', 'arrow-right')}${button('/research', labName, 'outline')}</div></div>
 <div class="field"><canvas id="field" width="760" height="640" aria-label="Rotating network of connected points"></canvas><div class="figurebar"><span>${icon('audio-lines', 15)} FIG. 01 &nbsp; / &nbsp; NEURAL FIELD</span><button id="motion" aria-label="Pause animation">${icon('pause', 14)}${icon('play', 14)}</button></div></div>
 </div></section>`
  const divisions = section(
    l('Our two divisions', 'আমাদের দুই বিভাগ'),
    `<div class="duo">${[
      [
        l('Education & careers', 'শিক্ষা ও ক্যারিয়ার'),
        'AI4BD Accelerate',
        '/programs',
        'seminar',
        l(
          'Three tuition-free fellowship tracks, technical mentoring and career preparation.',
          'তিনটি ফেলোশিপ ট্র্যাক, মেন্টরিং ও ক্যারিয়ার প্রস্তুতি।',
        ),
      ],
      [
        l('Research & development', 'গবেষণা ও উন্নয়ন'),
        labName,
        '/research',
        'lab',
        l(
          'Research fellowships, internships, publications and applied AI projects.',
          'রিসার্চ ফেলোশিপ, ইন্টার্নশিপ, প্রকাশনা ও এআই গবেষণা।',
        ),
      ],
    ]
      .map(
        ([tag, name, href, im, copy], i) =>
          `<a href="${href}" class="division d${i}">${image(im)}<div><small>${icon(i ? 'atom' : 'graduation-cap', 22)} ${tag}</small><h3>${name}</h3><p>${copy}</p></div><span>${icon('arrow-up-right', 25)}</span></a>`,
      )
      .join('')}</div>`,
    link('/about', l('About AI4BD', 'আমাদের পরিচিতি')),
    'paths',
  )
  const open = c.cat.cohorts.filter((t) =>
    ['Open', 'Upcoming'].includes(t.state),
  )
  const gallery = (name, arr, url, cls = '') =>
    arr.length
      ? section(
          name,
          cards(arr.slice(0, 3), c, Math.min(arr.length, 3)),
          link(url, l('See all', 'সব দেখুন')),
          cls,
        )
      : ''
  return page(
    l(
      'AI education and research in Bangladesh',
      'বাংলাদেশে এআই শিক্ষা ও গবেষণা',
    ),
    left +
      divisions +
      (open.length
        ? section(
            l('Intake calendar', 'ব্যাচের সময়সূচি'),
            rows(
              open.map((t) => [
                t.title,
                t.state +
                  ' · ' +
                  (t.state === 'Open'
                    ? 'Deadline ' + when(t.end)
                    : 'Opens ' + when(t.start)),
                t.state === 'Open' ? '/apply/' + t.id : '/apply',
              ]),
            ),
            link('/apply', l('All intakes', 'সব ব্যাচ')),
          )
        : '') +
      `<section class="wrap feature"><figure>${image('student', 'A student working at a computer')}</figure><div>${kicker(l('Interactive lesson', 'ইন্টার‌্যাকটিভ পাঠ'))}<h2>${l('Whose Bangla does AI understand?', 'এআই কার বাংলা বোঝে?')}</h2><p>${l('Change the mix of dialects and see how data choices affect a simulated translation system.', 'উপভাষার বৈচিত্র্য বদলে দেখুন ডেটা নির্বাচনের প্রভাব।')}</p>${button('/learn/bangla-ai-simulator', l('Try the simulator', 'সিমুলেটর দেখুন'), 'outline')}</div></section>` +
      gallery(
        l('Project gallery', 'প্রকল্প'),
        by(c, 'projects'),
        '/projects',
        'soft',
      ) +
      gallery(
        l('Research publications', 'গবেষণা প্রকাশনা'),
        by(c, 'publications'),
        '/research/publications',
      ) +
      gallery(
        l('Upcoming events', 'আগামী ইভেন্ট'),
        by(c, 'events')
          .filter((e) => Date.parse(e.date) > Date.now())
          .sort((a, b) => a.date.localeCompare(b.date)),
        '/events',
      ) +
      gallery(
        l('From the community', 'কমিউনিটির খবর'),
        by(c, 'stories'),
        '/stories',
      ) +
      cta(c),
    l(
      `Explore AI4BD Accelerate fellowships, ${labName}, mentoring and practical AI education for Bangladesh.`,
      'বাংলাদেশের জন্য এআই শিক্ষা ও গবেষণা।',
    ),
  )
}
function cta(c) {
  return `<section class="cta"><div class="wrap"><h2>${c.l('Help someone take their next step.', 'নতুনদের যাত্রায় সঙ্গী হোন।')}</h2><div class="buttons">${button('/mentorship/apply', c.l('Become a mentor', 'মেন্টর হোন'), 'white')}${button('/partners', c.l('Partner with us', 'অংশীদার হোন'), 'outline')}</div></div></section>`
}
function trackCards(c, lab = false) {
  return grid(
    c.cat.tracks
      .filter((t) => t.lab === lab)
      .map((t, i) => {
        const a = locate(t, c.bn)
        return `<a href="${a.href}" class="trackcard"><div class="thumb">${lab ? image(a.image) : `<img loading="lazy" alt="" src="/assets/images/track-${i + 1}.svg">`}</div><div class="storytext"><span>${esc(a.tag)}</span><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p><b>${c.l('View details', 'বিস্তারিত দেখুন')} ${icon('arrow-right', 18)}</b></div></a>`
      })
      .join(''),
    lab ? 2 : 3,
  )
}
function intakes(c, t, filter = '') {
  const list = c.cat.cohorts.filter((a) =>
    t
      ? a.tracks.includes(t.id)
      : !filter || a.tracks[0].startsWith('research') === (filter === 'lab'),
  )
  const { l } = c
  if (!list.length)
    return empty(
      l('Next intake to be announced', 'পরবর্তী ব্যাচের ঘোষণা বাকি'),
      l(
        'Subscribe to hear when applications open.',
        'আবেদন শুরু হলে ইমেইলে জানতে নিবন্ধন করুন।',
      ),
      button('/subscribe', l('Get updates', 'আপডেট নিন'), 'outline'),
    )
  return list
    .sort((a, b) => b.start.localeCompare(a.start))
    .map(
      (a) =>
        `<div class="call">${pill(a.state)}<h3>${esc(a.title)}</h3><p>${esc(a.description)}</p><div class="metadata">${a.tracks
          .map((id) =>
            esc(
              locate(
                c.cat.tracks.find((x) => x.id === id),
                c.bn,
              ).title,
            ),
          )
          .join(
            ' / ',
          )}</div><small>${a.state === 'Upcoming' ? 'Opens ' + when(a.start) : 'Deadline ' + when(a.end)} · ${a.capacity} places</small><div class="buttons">${a.state === 'Open' ? button('/apply/' + a.id + (t ? '?track=' + t.id : ''), l('Start application', 'আবেদন শুরু করুন')) : button('/subscribe', l('Get updates', 'আপডেট নিন'), 'outline')}</div></div>`,
    )
    .join('')
}
function programmes(c) {
  const { l } = c
  return page(
    l('Accelerate fellowships', 'অ্যাক্সেলেরেট ফেলোশিপ'),
    intro(
      'AI4BD Accelerate',
      l('Find your path into AI.', 'এআই শেখার পথ বাছুন।'),
      l(
        'Six months of practical learning, a portfolio project and mentoring. Choose the track that fits your experience.',
        'ছয় মাসের হাতে-কলমে প্রশিক্ষণ, পোর্টফোলিও প্রজেক্ট ও মেন্টরিং।',
      ),
      button('/programs/compare', l('Compare tracks', 'ট্র্যাক তুলনা করুন')) +
        button('/apply', l('View intakes', 'ব্যাচ দেখুন'), 'outline'),
      'program',
    ) +
      section(l('Three fellowship tracks', 'তিনটি ফেলোশিপ'), trackCards(c)) +
      section(
        l('What supports your work', 'শেখার সুযোগ'),
        tiles([
          [
            'users',
            'Mentor feedback',
            'Bring a technical problem or a portfolio for review.',
            '/mentorship',
          ],
          [
            'cpu',
            'Compute access',
            'GPU slots and API credits depend on the resources of each intake.',
            '/sponsor',
          ],
          [
            'book-open',
            'Learning resources',
            'Start with a short lesson or an interactive exercise.',
            '/learn',
          ],
          [
            'layers',
            'Applied projects',
            'Compare the brief, evidence and limits of a solution.',
            '/projects',
          ],
          [
            'calendar-days',
            'Project showcase',
            'Prepare a portfolio and show what you built to a live audience.',
            '/events',
          ],
          [
            'briefcase-business',
            'Career preparation',
            'Practise interviews and explain the trade-offs behind a project.',
            '/career-support',
          ],
        ]),
        '',
        'soft',
      ) +
      section(
        l('Fellowship intakes', 'ফেলোশিপ ব্যাচ'),
        intakes(c, null, 'study'),
      ) +
      section(
        l('Questions about Accelerate', 'প্রশ্নোত্তর'),
        FAQs(c, 'programs'),
      ) +
      cta(c),
  )
}
function research(c) {
  const { l } = c
  return page(
    labName,
    intro(
      l('AI4BD  /  Research & development', 'এআইফরবিডি  /  গবেষণা ও উন্নয়ন'),
      labName,
      l(
        'An AI4BD research division exploring Bangla language technology, trustworthy evaluation and efficient AI systems.',
        'বাংলা ভাষা, এআইয়ের নির্ভরযোগ্যতা ও কম্পিউট দক্ষতা নিয়ে AI4BD-এর গবেষণা বিভাগ।',
      ),
      button('/research/rd', l('Explore AI R&D', 'গবেষণা দেখুন')) +
        button(
          '/research/publications',
          l('Publications', 'প্রকাশনা'),
          'outline',
        ),
      'lab',
    ) +
      section(
        l('Research pathways', 'গবেষণায় যুক্ত হোন'),
        trackCards(c, true),
        link('/research/researchers', l('Researchers', 'গবেষক')),
      ) +
      section(
        l('Research directions', 'গবেষণার বিষয়'),
        cards(by(c, 'rd').slice(0, 3), c),
        link('/research/rd', 'AI R&D'),
        'soft',
      ) +
      section(
        l('The lab in practice', 'ল্যাবের কাজ'),
        rows([
          [
            l('Research publications', 'গবেষণা প্রকাশনা'),
            'Read papers, preprints and supporting materials.',
            '/research/publications',
          ],
          [
            'Research projects',
            'Explore approved studies and calls for collaborators.',
            '/research/projects',
          ],
          [
            'Research teams',
            'Find supervisors and collaborators.',
            '/research/researchers',
          ],
          [
            'Education council',
            'Connect faculty and share teaching practice.',
            '/education-council',
          ],
          [
            'Research partnerships',
            'Propose a new investigation or support a project.',
            '/research/collaborate',
          ],
        ]),
      ) +
      section(
        l('Research calls', 'গবেষণার আবেদন'),
        intakes(c, null, 'lab'),
        '',
        'soft',
      ) +
      section('FAQs', FAQs(c, 'research')),
  )
}
async function programme(c, t) {
  const { l } = c,
    a = locate(t, c.bn)
  const stages = t.lab
    ? ['Scope', 'Protocol', 'Experiment', 'Review']
    : ['Foundations', 'Practice', 'Project', 'Presentation']
  const sub = t.lab ? labName : 'AI4BD Accelerate'
  return page(
    a.title,
    intro(
      sub +
        '  /  ' +
        (t.lab ? 'Research pathway' : '6 months · Tuition-free model'),
      a.title,
      a.summary,
      button('#intakes', l('View intakes', 'ব্যাচ দেখুন')) + link('/student',l('Already enrolled?', 'ইতিমধ্যে ভর্তি হয়েছেন?')) +
        button(
          t.lab ? '/research' : '/programs/compare',
          t.lab
            ? l('Lab overview', 'ল্যাবের পরিচিতি')
            : l('Compare tracks', 'তুলনা করুন'),
          'outline',
        ),
      a.image,
    ) +
      section(
        l('What to expect', 'কী শিখবেন'),
        tiles([
          ['user-round', l('Who should apply', 'কাদের জন্য'), a.requirements],
          ['file-text', l('What you will deliver', 'চূড়ান্ত কাজ'), a.outcome],
          [
            'clock',
            l('Commitment', 'সময়'),
            t.lab
              ? 'See each call for duration, hours, supervisor and any compensation.'
              : 'Six months, with mentoring, project reviews and a final presentation.',
          ],
        ]),
      ) +
      (t.id==='ai-marketing'&&(await shelf(c.db,slug)).length?
        '<div class="wrap sc-nudge">'+kicker(l('Short course','স্বল্পমেয়াদি কোর্স'))+
        link(coursePath,l('Try AI Search & Marketing Workflows first','আগে ছোট কোর্সটি দেখুন'))+'</div>':'')+
      section(
        l('Learning milestones', 'শেখার ধাপ'),
        `<ol class="timeline">${a.modules
          .split('|')
          .map(
            (v, i) =>
              `<li><span>${stages[i] || 'Module'}</span><h3>${esc(v)}</h3></li>`,
          )
          .join('')}</ol>`,
        '',
        'soft',
      ) +
      section(
        '',
        `<div class="split" id="intakes"><div><h2>${l('Intakes & applications', 'ব্যাচ ও আবেদন')}</h2><p>${l('Review the requirements, choose your preferences and submit one application per intake.', 'প্রতি ব্যাচের জন্য পছন্দের ক্রম অনুসারে একবার আবেদন করুন।')}</p>${link('/dashboard', l('Check your status', 'আবেদনের অবস্থা'))}</div><div>${intakes(c, t)}</div></div>`,
      ) +
      section('FAQs', FAQs(c, t.lab ? 'research' : 'programs')),
    a.summary,
  )
}
function compare(c) {
  const { l } = c,
    opts = c.cat.tracks.filter((t) => !t.lab).map((t) => locate(t, c.bn))
  return page(
    'Compare fellowships',
    intro(
      'AI4BD Accelerate',
      l('Compare tracks', 'ট্র্যাক তুলনা করুন'),
      l(
        'All three tracks follow the six-month fellowship model. Compare your starting point and final deliverable.',
        'শুরুর দক্ষতা ও চূড়ান্ত কাজের পার্থক্য দেখুন।',
      ),
    ) +
      section(
        '',
        `<div class="comparechecks">${opts.map((t) => tick('compare', t.title, true, false, t.id)).join('')}</div><div class="comparison">${opts.map((t) => `<article data-compare="${t.id}"><h2>${esc(t.title)}</h2><h4>Starting point</h4><p>${esc(t.requirements)}</p><h4>Topics</h4><p>${esc(t.modules.split('|').join(' · '))}</p><h4>Portfolio</h4><p>${esc(t.outcome)}</p>${link(t.href, l('View track', 'বিস্তারিত'))}</article>`).join('')}</div>`,
      ),
  )
}

function resources(a, c) {
  if (!['publications', 'projects', 'studies', 'rd'].includes(a.type)) return ''
  const links = [
    [a.repo, 'Source code'],
    [a.dataset, 'Dataset or data statement'],
    [a.demo, c.l('Open project', 'প্রকল্প দেখুন')],
    [a.preprint, 'Manuscript'],
  ].filter(([url]) => url)
  const part = ['studies', 'rd'].includes(a.type)
    ? button(
        '/research/collaborate?study=' + a.slug,
        'Discuss this research',
        'outline',
      )
    : ''
  const track = c.cat.tracks.find((x) => x.id === a.track)
  return (
    (track ? '<p>' + link(track.href, track.title) + '</p>' : '') +
    (a.venue ? '<p>' + esc(a.venue) + '</p>' : '') +
    (links.length || part
      ? '<div class="buttons resources">' +
        links.map(([url, text]) => button(url, text, 'outline')).join('') +
        part +
        '</div>'
      : '')
  )
}
async function collection(c, type, part) {
  const { l, params } = c
  const [en, sub, bn, im] = collections[type],
    label = l(en, bn),
    path = base(type)
  const actions = {
    studies: ['/research/collaborate', 'Discuss a study'],
    events: ['/subscribe', 'Get event updates'],
    careers: ['/subscribe', 'Get role alerts'],
    opportunities: ['/opportunities/submit', 'Share an opportunity'],
    mentors: ['/mentorship/apply', 'Become a mentor'],
    alumni: ['/alumni/join', 'Join the network'],
    stories: ['/stories/submit', 'Share your story'],
    funders: ['/sponsor', 'Sponsor a cohort'],
    reports: ['/impact', 'View impact'],
    press: ['/contact?topic=speaker', 'Media enquiry'],
    researchers: ['/research/collaborate', 'Collaborate'],
    publications: ['/research/rd', 'Explore AI R&D'],
    projects: ['/programs', 'Explore fellowships'],
    rd: ['/research/collaborate', 'Propose a project'],
    team: ['/careers', 'See careers'],
    learn: ['/learn/bangla-ai-simulator', 'Try the simulator'],
    results: ['/impact', 'Our approach'],
  }
  const all = by(c, type).sort((a, b) =>
    String(b.date || '').localeCompare(a.date || ''),
  )
  const job = ['careers', 'opportunities'].includes(type)
  if (part) {
    const raw = all.find((x) => x.slug === part)
    if (!raw) return null
    const a = locate(raw, c.bn),
      past = Date.parse(a.date) <= Date.now()
    let end = resources(a, c)
    if (type === 'events') {
      const registered = (await c.db.list('booking')).filter(
        (b) => b.event === a.id,
      )
      const booked = c.user && registered.some((x) => x.owner === c.user)
      end = past
        ? note('Registration has ended.', 'clock')
        : booked
          ? note('You have a confirmed place.') +
            link('/dashboard', 'Manage booking')
          : registered.length >= a.capacity
            ? note('This session is full.', 'users')
            : c.user
              ? form('rsvp', hidden('id', a.id), 'Reserve a place')
              : button('/login?next=' + path + '/' + part, 'Sign in to book')
    }
    return page(
      a.title,
      intro(
        label + '  /  ' + a.tag,
        a.title,
        a.summary,
        link(path, 'All ' + label.toLowerCase()),
        a.image,
      ) +
        section(
          '',
          `<div class="article"><div class="metadata">${esc(a.authors)} ${a.date ? (job ? 'Deadline · ' : '') + (type === 'publications' ? day(a.date) : when(a.date)) : ''}</div>${a.body
            .split(/\n+/)
            .map((p) => '<p>' + esc(p) + '</p>')
            .join(
              '',
            )}${end}${job && past ? pill('Applications closed') : a.url ? button(a.url, job ? 'View original vacancy' : type === 'publications' ? 'Read paper / DOI' : 'Visit source', 'outline') : ['studies', 'rd'].includes(type) ? '' : link(...actions[type])}</div>`,
        ),
      a.summary,
    )
  }
  const q = (params.get('q') || '').trim().toLowerCase(),
    tag = params.get('tag') || '',
    year = params.get('year') || '',
    period = params.get('period') || '',
    track = params.get('track') || ''
  const timed = type === 'events' || job
  const filtered = all.filter(
    (x) =>
      (!track || x.track === track) &&
      (!tag || x.tag === tag) &&
      (!year || x.date?.startsWith(year)) &&
      (!q ||
        [
          x.title,
          x.bnTitle,
          x.authors,
          x.tag,
          x.summary,
          x.body,
          x.bnSummary,
          x.bnBody,
          x.venue,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)) &&
      (!timed ||
        period === 'all' ||
        (period === 'past'
          ? Date.parse(x.date) < Date.now()
          : Date.parse(x.date) >= Date.now())),
  )
  if (timed && period !== 'past') filtered.reverse()
  const pg = Math.min(
    Math.max(1, Number.parseInt(params.get('page')) || 1),
    Math.max(1, Math.ceil(filtered.length / 9)),
  )
  const pager = (i) => {
    const u = new URLSearchParams(params)
    u.set('page', String(i))
    return path + '?' + u
  }
  const opts = (arr, all) => [['', all], ...new Set(arr.filter(Boolean))]
  const filter = all.length
    ? `<form action="${path}" class="filter" method="get">${field('q', l('Search', 'খুঁজুন'), params.get('q') || '', 'search', false)}${select(
        'tag',
        'Topic or status',
        opts(
          all.map((x) => x.tag),
          'All topics',
        ),
        tag,
        false,
      )}${all.some((x) => x.track) ? select('track', 'Track', [['', 'All tracks'], ...c.cat.tracks.map((t) => [t.id, t.title])], track, false) : ''}${
        all.some((x) => x.date)
          ? select(
              'year',
              'Year',
              opts(
                all.map((x) => x.date?.slice(0, 4)),
                'All years',
              ),
              year,
              false,
            )
          : ''
      }${
        timed
          ? select(
              'period',
              'Show',
              [
                ['', job ? 'Open' : 'Upcoming'],
                ['past', 'Past'],
                ['all', 'All'],
              ],
              period,
              false,
            )
          : ''
      }${submit(l('Filter', 'ফিল্টার'))}${link(path, 'Reset')}</form>`
    : ''
  const none = all.length
    ? 'No matching entries'
    : job
      ? 'No open positions at present'
      : type === 'publications'
        ? 'No papers published here yet'
        : type === 'events'
          ? 'New sessions will be announced here'
          : 'No published entries yet'
  const copy = all.length
    ? 'Try a different filter.'
    : type === 'publications'
      ? 'Once a manuscript is ready to share, this index will show authors, publication status and a source link.'
      : 'Request updates or get in touch with our team.'
  const body = filtered.length
    ? cards(filtered.slice((pg - 1) * 9, pg * 9), c)
    : empty(
        none,
        copy,
        link(
          all.length ? path : '/subscribe',
          all.length ? 'Clear filters' : 'Request updates',
        ),
      )
  return page(
    label,
    (type==='learn'?await courseList(c):intro(
      path.startsWith('/research') ? labName : 'AI4BD',
      label,
      sub,
      button(...actions[type]),
      im,
    )) +
      section(
        '',
        filter +
          body +
          `<div class="buttons">${pg > 1 ? button(pager(pg - 1), 'Previous', 'outline') : ''}${pg * 9 < filtered.length ? button(pager(pg + 1), 'Next page') : ''}</div>`,
      ),
    sub,
  )
}
const info = {
  '/about': [
    'About AI4BD',
    'A UK-based organisation focused on AI education, research and career pathways for Bangladesh.',
    'cohort',
    'আমাদের পরিচিতি',
    ['/team', 'Our team'],
    [
      [
        'graduation-cap',
        'AI4BD Accelerate',
        'Build a portfolio in machine learning, product engineering or marketing.',
        '/programs',
      ],
      [
        'atom',
        labName,
        'Investigate local questions with rigorous and reproducible methods.',
        '/research',
      ],
      [
        'users',
        'Community',
        'Share technical experience, resources or a mentoring session.',
        '/partners',
      ],
    ],
  ],
  '/career-support': [
    'Career support',
    'Turn a technical project into a portfolio and prepare to explain your work.',
    'design',
    'ক্যারিয়ার সহায়তা',
    ['/events', 'Find a session'],
    [
      [
        'file-text',
        'CV and portfolio review',
        'Connect each claim to a public artefact. Make your contribution clear.',
        '/mentorship',
      ],
      [
        'calendar-days',
        'Mock interviews',
        'Look for technical interviews, code clinics and presentation rehearsals.',
        '/events',
      ],
      [
        'briefcase-business',
        'Opportunities',
        'Explore published jobs and internships.',
        '/opportunities',
      ],
    ],
  ],
  '/mentorship': [
    'Mentorship',
    'Get targeted feedback on technical work, career choices and project communication.',
    'mentor',
    'মেন্টরশিপ',
    ['/mentorship/apply', 'Become a mentor'],
    [
      [
        'user-round',
        'Technical guidance',
        'Share a reproducible issue and review possible approaches with a mentor.',
        '/mentors',
      ],
      [
        'calendar-days',
        'Career clinics',
        'Explore CV reviews, interviews and portfolio sessions.',
        '/events',
      ],
      [
        'heart-handshake',
        'Become a mentor',
        'Tell us your specialism, availability and preferred role.',
        '/mentorship/apply',
      ],
    ],
  ],
  '/partners': [
    'Partner with AI4BD',
    'Connect a university, company or practitioner with learners and project teams.',
    'partners',
    'অংশীদার হোন',
    ['/partners/inquiry', 'Discuss a partnership'],
    [
      [
        'building-2',
        'Academic partners',
        'Propose a campus workshop, student referral or faculty collaboration.',
        '/partners/inquiry?role=academic',
      ],
      [
        'handshake',
        'Sponsors and investors',
        'Support a cohort, compute resources or the project showcase.',
        '/sponsor?role=investor',
      ],
      [
        'users',
        'Industry partners',
        'Offer an internship or meet consenting fellows.',
        '/hire-talent',
      ],
    ],
  ],
  '/impact': [
    'Impact and evidence',
    'Our goal is to make technical learning accessible and help learners produce work others can inspect.',
    'analytics',
    'প্রভাব ও ফলাফল',
    ['/reports', 'Reports'],
    [
      [
        'chart-no-axes-combined',
        'Learning outcomes',
        'We separate admissions, completion and career follow-up. Published measures include scope and sources.',
        '/results',
      ],
      [
        'layers',
        'Project evidence',
        'Compare ideas and published artefacts by status.',
        '/projects',
      ],
      [
        'handshake',
        'Supporters',
        'Organisations that help make this work possible.',
        '/funders',
      ],
    ],
  ],
  '/services': [
    'Consulting & workshops',
    'Explore engagements with our education and research teams. Agree on scope and timing through an enquiry.',
    'seminar',
    'পরামর্শ ও কর্মশালা',
    ['/contact?topic=service', 'Discuss training'],
    [
      [
        'compass',
        'AI readiness',
        'Map the problem, risks and evidence your team needs before adopting AI.',
        '/contact?topic=service',
      ],
      [
        'graduation-cap',
        'Faculty development',
        'Discuss a practical session on responsible AI and evaluation.',
        '/contact?topic=service',
      ],
      [
        'network',
        'Research partnerships',
        'Propose a question or a joint research study.',
        '/research/collaborate',
      ],
    ],
  ],
  '/education-council': [
    'Education council',
    'A proposed forum for educators in Bangladesh and the UK. Register interest to shape the first discussion.',
    'campus',
    'শিক্ষা ফোরাম',
    ['/partners/inquiry?role=academic', 'Register interest'],
    [
      [
        'users',
        'Join the discussion',
        'Share an idea for a roundtable or a teaching challenge.',
        '/partners/inquiry?role=academic',
      ],
      [
        'book-open',
        'Teaching materials',
        'Explore short lessons and interactive exercises.',
        '/learn',
      ],
      [
        'file-text',
        'Outputs',
        'Read publicly released research.',
        '/research/publications',
      ],
    ],
  ],
}
const inquire = {
  '/contact': 'contact',
  '/partners/inquiry': 'partner',
  '/mentorship/apply': 'mentor',
  '/sponsor': 'sponsor',
  '/hire-talent': 'hire',
  '/volunteer': 'volunteer',
  '/stories/submit': 'story',
  '/opportunities/submit': 'opportunity',
  '/alumni/join': 'alumni',
  '/research/collaborate': 'collaborate',
}
const topics = {
  partner: ['Academic partner', 'Industry partner', 'Campus society', 'Other'],
  mentor: [
    'Technical mentor',
    'Career mentor',
    'Code reviewer',
    'Guest speaker',
  ],
  sponsor: [
    'Cohort funding',
    'GPU & API credits',
    'Workshop support',
    'Project showcase',
    'Other',
  ],
  hire: ['Internship', 'Research role', 'Graduate employment', 'Other'],
  volunteer: [
    'Workshop',
    'Portfolio review',
    'Community outreach',
    'Fundraising',
  ],
  opportunity: [
    'Internship',
    'Fellowship',
    'Employment',
    'Research',
    'Competition',
  ],
  alumni: ['Accelerate graduate', `${labName} alumnus`],
  story: ['Student story', 'Project guide', 'Campus news'],
  collaborate: ['Project proposal', 'Supervision', 'Data partnership'],
  contact: [
    'Fellowship question',
    'Technical help',
    'Research collaboration',
    'Training and consulting',
    'Press and speakers',
    'Data request',
    'General enquiry',
  ],
}
function contactPage(c) {
  const { l, path, params } = c,
    type = inquire[path],
    sponsor = type === 'sponsor',
    mentor = type === 'mentor',
    title = tickets[type]
  const focus = {
    academic: 'Academic partner',
    service: 'Training and consulting',
    collaborate: 'Research collaboration',
    speaker: 'Press and speakers',
    fellowship: 'Fellowship question',
  }[params.get('topic') || params.get('role')]
  const study =
    type === 'collaborate' &&
    c.cat.items.find(
      (r) =>
        ['studies', 'rd'].includes(r.type) && r.slug === params.get('study'),
    )
  const body =
    (study
      ? note('Regarding · ' + study.title) + hidden('track', study.title)
      : '') +
    hidden('type', type) +
    hidden('nonce', token(16)) +
    fields(
      field(
        'name',
        'Full name',
        '',
        'text',
        true,
        'autocomplete="name" maxlength="100"',
      ) +
        field('email', 'Email', c.user, 'email', true, 'autocomplete="email"'),
    ) +
    fields(
      field(
        'org',
        type === 'alumni'
          ? 'Programme and cohort'
          : 'Organisation or university',
        '',
        'text',
        ['hire', 'partner', 'alumni', 'opportunity'].includes(type),
      ) +
        select(
          'topic',
          l('Area of interest', 'আগ্রহের বিষয়'),
          topics[type],
          focus,
        ),
    ) +
    (mentor || type === 'volunteer'
      ? fields(
          select('track', 'Preferred area', [
            'All tracks',
            ...c.cat.tracks.map((x) => x.title),
          ]) + field('time', 'Languages and availability'),
        )
      : '') +
    (sponsor
      ? `<div class="choices amounts">${[25, 50, 100, 250, 500, 1000].map((v) => `<button class="choice" type="button" data-amount="${v}">${v}</button>`).join('')}</div>` +
        fields(
          field(
            'amount',
            'Proposed amount (optional)',
            '',
            'number',
            false,
            'min="1" step="1" max="10000000"',
          ) + select('currency', 'Currency', ['GBP', 'BDT', 'USD']),
        )
      : '') +
    ([
      'mentor',
      'opportunity',
      'alumni',
      'story',
      'hire',
      'collaborate',
    ].includes(type)
      ? field('url', 'Relevant link (HTTPS)', '', 'url', type === 'opportunity')
      : '') +
    field(
      'message',
      mentor
        ? 'What can you help learners with?'
        : type === 'story'
          ? 'Your story pitch'
          : type === 'opportunity'
            ? 'Eligibility, funding and deadline'
            : 'Your message',
      '',
      'area',
      true,
      'maxlength="4000"',
    ) +
    consent()
  const words = sponsor
    ? 'Fund training, offer cloud credits or sponsor a workshop. This form records an enquiry and takes no payment.'
    : type === 'hire'
      ? 'Tell us about the role and skills you need. We share opportunities with consenting learners.'
      : 'Share your details and our team will review your message. Keep private data out of links.'
  const donate =
    sponsor && /^https:\/\/[a-z0-9.-]+\//i.test(cfg.donate)
      ? button(cfg.donate, 'Donate via provider', 'outline')
      : ''
  return page(
    title,
    section(
      '',
      `<div class="split formpage"><div>${kicker('AI4BD  /  Get involved')}<h1>${title}</h1><p>${words}</p><p>${icon('mail')} <a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a></p>${donate}${link('/faq', 'Frequently asked questions')}</div>${panel('Send your enquiry', enabled ? form('inquiry', body, l('Send enquiry', 'পাঠান')) : note('Online enquiries are not connected yet. Please email our team.', 'mail'))}</div>`,
    ),
  )
}
export const knownPaths = [
  '/portals',
  '/',
  '/apply',
  '/programs',
  '/research',
  '/programs/compare',
  '/learn/bangla-ai-simulator',
  '/faq',
  '/search',
  '/privacy',
  '/terms',
  '/subscribe',
  ...Object.keys(inquire),
  ...Object.keys(info),
  ...Object.keys(collections).map(base),
]
export async function publicView(c) {
  const { path, l, params, cat } = c
  if (path === '/') return home(c)
  if (path === '/portals') return portalIndex(c)
  if (path.startsWith('/tour/')) return guidedTour(c)
  if (path === '/programs') return programmes(c)
  if (path === '/programs/compare') return compare(c)
  if (path === '/research') return research(c)
  if (path === '/apply')
    return page(
      'Admissions',
      intro(
        'AI4BD  /  Admissions',
        l('Applications', 'আবেদন'),
        l(
          'Select an intake to start. You can return to a saved draft with your email address.',
          'আবেদন করতে ব্যাচ বাছুন। পরে ইমেইলে প্রবেশ করে খসড়া শেষ করতে পারবেন।',
        ),
        link('/dashboard', l('Check application status', 'আবেদনের অবস্থা')),
      ) +
        section(
          '',
          grid(
            `<div><h2>AI4BD Accelerate</h2>${intakes(c, null, 'study')}</div><div><h2>${labName}</h2>${intakes(c, null, 'lab')}</div>`,
            2,
          ),
        ),
    )
  const detail=/^\/learn\/courses\/([a-z0-9-]+)$/.exec(path)
  if(detail)return courseDetails(c,detail[1])
  if (path === '/learn/bangla-ai-simulator')
    return page(
      'Bangla AI simulator',
      intro(
        'Learning hub',
        l('Whose Bangla does AI understand?', 'এআই কার বাংলা বোঝে?'),
        l(
          'Explore how representation and data cleaning change a simulated score. Every number in this lesson is synthetic.',
          'বৈচিত্র্য ও পরিচ্ছন্নতার প্রভাব দেখুন। ফলগুলো শিক্ষামূলক ও কৃত্রিম।',
        ),
      ) +
        section(
          '',
          simulator +
            note(
              'The illustration weights diversity by 58% and cleaning by 42%. A real evaluation requires independent tests.',
              'book-open',
            ),
        ),
    )
  if (path === '/faq') {
    const topic = ['programs', 'support', 'research'].includes(
      params.get('topic'),
    )
      ? params.get('topic')
      : ''
    return page(
      'Frequently asked questions',
      intro(
        'AI4BD',
        'Frequently asked questions',
        'Choose a topic or browse all answers.',
        link('/contact', 'Ask the team'),
      ) +
        section(
          '',
          `<div class="pills">${['', 'programs', 'research', 'support'].map((t) => button('/faq' + (t ? '?topic=' + t : ''), t || 'All questions', topic === t ? 'compact' : 'compact outline', '')).join('')}</div>` +
            FAQs(c, topic),
        ) +
        section(
          l('Intakes', 'ব্যাচ'),
          intakes(
            c,
            null,
            topic === 'research' ? 'lab' : topic === 'programs' ? 'study' : '',
          ),
        ),
    )
  }
  if (path === '/search') {
    const q = (params.get('q') || '').slice(0, 100),
      res = [...(await shelf(c.db)).map(x=>({url:pathFor(x.id),title:x.r.title,tag:l('Short course','স্বল্পমেয়াদি কোর্স'),text:x.r.summary+' '+(x.r.bnSummary||'')})),...searchIndex(c)].filter((x) =>
        (x.title + ' ' + x.tag + ' ' + x.text)
          .toLowerCase()
          .includes(q.toLowerCase().trim()),
      )
    return page(
      'Search',
      section(
        '',
        `<h1>${l('Search AI4BD', 'খুঁজুন')}</h1><form class="filter" action="/search">${field('q', 'Search programmes, projects, publications and people', q, 'search', false, 'autofocus maxlength="100"')}${submit('Search')}</form>${res.length ? rows(res.map((a) => [a.title, a.tag, a.url])) : empty('No results', 'Try “Bangla”, “research” or “mentorship”.', link('/search', 'Clear search'))}`,
      ),
    )
  }
  if (path in inquire) return contactPage(c)
  if (path in info) {
    const [t, desc, img, bn, actions, ts] = info[path],
      title = l(t, bn)
    return page(
      title,
      intro('AI4BD', title, desc, button(...actions), img) +
        section('', tiles(ts)) +
        (path === '/about'
          ? section(
              'What guides our work',
              rows([
                [
                  'Access to technical learning',
                  'We focus on practical skills, affordable participation and career preparation.',
                  '/programs',
                ],
                [
                  'Locally useful technology',
                  'Build for Bangla and the needs of local communities.',
                  '/research/rd',
                ],
                [
                  'International exchange',
                  'Connect Bangladesh-based learners and UK-based collaborators.',
                  '/partners',
                ],
              ]),
              '',
              'soft',
            )
          : '') +
        cta(c),
      desc,
    )
  }
  if (['/privacy', '/terms'].includes(path)) {
    const priv = path === '/privacy',
      title = priv ? 'Data handling notice' : 'Terms of use'
    const sections = priv
      ? [
          [
            'Information you provide',
            'We store your email for sign-in. Your personal account includes your name, contact number, country, current status, institution if supplied and primary interest. Your phone is private and is not a verified sign-in method. We store a salted password hash and your optional username. Applications include profile information, choices, links, responses, status and review history. Project workspaces hold submitted links, summaries and feedback. We record booking, newsletter and enquiry details separately.',
          ],
          [
            'Access and use',
            'We record the workspace you select when you register. The administrator can group accounts by this choice. Earlier accounts are grouped by existing assignments. Access to teaching, business and staff tools is assigned separately. Programme staff process applications. Assigned reviewers and mentors have limited access. Professional profile sharing and newsletter subscriptions are separate choices.',
          ],
          [
            'Courses, teams and credentials',
            'We keep enrolment dates, lesson progress, quiz submissions, feedback and completion records. Course instructors can see their roster and mark answers. When you accept a team invitation, the team manager can see your email, progress and access status. You can separately allow certificate downloads by that organisation. Anyone with a verification link can check the course, issue date and validity. Displaying your name is optional.',
          ],
          [
            'Optional AI assistance',
            'When enabled and requested, the configured AI provider receives the question and lesson text or the topic you enter. Do not submit private information, confidential project details or restricted datasets. Check generated content before using it.',
          ],
          [
            'Services',
            'The site uses a seven-day session cookie. Hosting, database and email providers process information for these services when enabled. Daily counters record activity without contact details.',
          ],
          [
            'Retention and your choices',
            'Only password recovery uses an email code. It expires after five or ten minutes depending on the email service. You can withdraw applications, cancel bookings and change email preferences. Applications and staff records remain until removed under the operator’s retention process. Contact us for access, correction or deletion.',
          ],
        ]
      : [
          [
            'Participation',
            'Confirm the dates and conditions of a published intake before applying. Selection is subject to review. Local practice calls do not accept real applications.',
          ],
          [
            'Learning and certificates',
            'A free course or business seat gives access to training. Research internship places require a separate offer. A certificate requires completion of the published course requirements and approval by AI4BD. Programme deadlines and access periods are shown in your workspace.',
          ],
          [
            'Research and work',
            'Share only material you have permission to provide. Do not submit personal datasets. Authorship requires documented contributions. Admission, publication and employment are not guaranteed.',
          ],
          [
            'Examples and external services',
            'The simulator uses synthetic values. Sample projects and stock photographs are illustrative. A sponsorship request is an enquiry. Any linked payment provider handles its own transaction.',
          ],
        ]
    return page(
      title,
      intro(
        'AI4BD  /  Version 2  /  16 December 2026',
        title,
        'Contact the team with questions about these terms or your records.',
      ) +
        section(
          '',
          `<div class="article">${sections.map(([a, b]) => '<h2>' + a + '</h2><p>' + b + '</p>').join('')}${link('/contact', 'Contact AI4BD')} <p>${esc(cfg.email)}</p></div>`,
        ),
    )
  }
  const t = cat.tracks.find((t) => t.href === path)
  if (t) return programme(c, t)
  for (const k of Object.keys(collections)) {
    const prefix = base(k)
    if (path === prefix || path.startsWith(prefix + '/'))
      return collection(c, k, path.slice(prefix.length + 1))
  }
  return null
}
