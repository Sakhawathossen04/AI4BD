import { cfg } from './db.mjs'
export const labName = 'AI4BD Research Lab'
export const tracks = [
  [
    'ai-ml',
    'AI & Machine Learning',
    'Deep technology',
    'Build, evaluate and explain machine learning models for Bangla and other local contexts.',
    'Python, linear algebra, calculus and introductory machine learning.',
    'Python and data preparation|Supervised learning and evaluation|Neural networks and NLP|Responsible AI and model cards',
    'A reproducible model, evaluation notebook and working prototype.',
    'code',
    'এআই ও মেশিন লার্নিং',
    'বাংলা ভাষা ও স্থানীয় সমস্যার জন্য মডেল তৈরি ও মূল্যায়ন শিখুন।',
  ],
  [
    'ai-product',
    'AI Product',
    'Applied engineering',
    'Turn language models and APIs into useful software. Test a prototype with real users.',
    'Basic programming, web development or data analysis experience.',
    'Prompt workflows and APIs|Semantic search and vector databases|Retrieval, evaluation and testing|Deployment and monitoring',
    'A working AI product with a technical report and user feedback.',
    'design',
    'এআই প্রোডাক্ট',
    'এপিআই আর ভাষা মডেল দিয়ে ব্যবহারযোগ্য সফটওয়্যার তৈরি করুন।',
  ],
  [
    'ai-marketing',
    'AI for Everyone / Marketing',
    'Business and creativity',
    'Use customer insights and forecasting to make better decisions about campaigns.',
    'An interest in business, economics or creative work. Advanced coding is optional.',
    'Customer segmentation|Campaign planning and content|Forecasting and experimentation|Responsible use of customer data',
    'A campaign prototype with a dashboard and evaluation plan.',
    'partners',
    'সবার জন্য এআই ও মার্কেটিং',
    'গ্রাহকের চাহিদা বুঝে প্রচারণার পরিকল্পনা ও ফলাফল বিশ্লেষণ করুন।',
  ],
  [
    'research-fellowship',
    'Research Fellowship',
    labName,
    'Develop a focused research question with a supervisor, from literature review to a reproducible result.',
    'A project or technical writing sample, familiarity with the research area and time for regular supervision.',
    'Define a question and review related work|Agree data permissions and a baseline|Run controlled experiments and log results|Write a technical report for review',
    'A research poster, report and reproducibility package. Publication depends on the results and peer review.',
    'analytics',
    'রিসার্চ ফেলোশিপ',
    'তত্ত্বাবধায়কের সঙ্গে গবেষণা প্রশ্ন থেকে ফলাফল যাচাই পর্যন্ত কাজ করুন।',
  ],
  [
    'research-internship',
    'Research Internship',
    labName,
    'Work alongside a project lead on a scoped task in data, experiments or evaluation.',
    'Students and early-career practitioners with basic Python skills and an example of previous work.',
    'Understand the study protocol|Reproduce the baseline|Test one change|Report findings and hand over the code',
    'Documented experiments, code and a technical handover.',
    'student',
    'রিসার্চ ইন্টার্নশিপ',
    'ডেটা, পরীক্ষা বা মূল্যায়নের নির্দিষ্ট কাজের মাধ্যমে গবেষণায় যোগ দিন।',
  ],
].map(
  (
    [
      id,
      title,
      tag,
      summary,
      requirements,
      modules,
      outcome,
      image,
      bnTitle,
      bnSummary,
    ],
    i,
  ) => ({
    id,
    title,
    tag,
    summary,
    requirements,
    modules,
    outcome,
    image,
    bnTitle,
    bnSummary,
    lab: i >= 3,
    href: (i >= 3 ? '/research/' : '/programs/') + id,
  }),
)
export const faq = [
  [
    'programs',
    'Which fellowship should I choose?',
    'AI & Machine Learning focuses on models, AI Product on software, and AI for Everyone / Marketing on business decisions. Compare prerequisites before applying.',
    'কোন ট্র্যাক বেছে নেব?',
    'মডেল তৈরির জন্য মেশিন লার্নিং, সফটওয়্যারের জন্য প্রোডাক্ট আর ব্যবসায়িক সিদ্ধান্তের জন্য মার্কেটিং দেখুন।',
  ],
  [
    'programs',
    'Do I pay tuition?',
    'Accelerate follows a six-month, tuition-free model. Check the intake for confirmed support, equipment and time commitments.',
    'টিউশন ফি আছে কি?',
    'অ্যাক্সেলেরেটের পরিকল্পনা ছয় মাসের ও টিউশন ফি ছাড়া। ব্যাচের শর্ত দেখে নিন।',
  ],
  [
    'programs',
    'May I rank several tracks?',
    'You can rank the tracks available within an intake. Submit once and accept one place per intake.',
    'একাধিক ট্র্যাক পছন্দ করতে পারি?',
    'একই ব্যাচের একাধিক ট্র্যাক পছন্দের ক্রমে দিন। চূড়ান্ত ভর্তি একটিতে।',
  ],
  [
    'research',
    'Is a paper guaranteed?',
    'No. Authorship follows documented contributions. A preprint and an accepted publication have distinct statuses.',
    'প্রকাশনা কি নিশ্চিত?',
    'না। অবদান ও মূল্যায়নের ভিত্তিতে লেখকত্ব এবং প্রকাশনার সিদ্ধান্ত হয়।',
  ],
  [
    'research',
    'How do I join the lab?',
    'Check research calls for eligibility, supervisor, hours and funding. Submit your application and track it on your dashboard.',
    'ল্যাবে কীভাবে যোগ দেব?',
    'বিজ্ঞপ্তিতে যোগ্যতা, সময় ও অর্থায়ন দেখে আবেদন করুন।',
  ],
  [
    'support',
    'How can I mentor or sponsor?',
    'Choose a technical or career mentoring role, or submit a sponsorship enquiry for training or compute.',
    'মেন্টর বা স্পনসর হব কীভাবে?',
    'মেন্টর ফর্মে সময় ও দক্ষতা দিন অথবা স্পনসর হিসেবে যোগাযোগ করুন।',
  ],
  [
    'support',
    'Where is my application?',
    'Sign in with the same email address to resume a draft, review a decision or respond to an offer.',
    'আবেদনের অবস্থা কোথায় পাব?',
    'একই ইমেইল দিয়ে ড্যাশবোর্ডে সাইন ইন করুন।',
  ],
].map(([topic, title, answer, bnTitle, bnAnswer], i) => ({
  topic,
  title,
  answer,
  bnTitle,
  bnAnswer,
  id: 'faq-' + i,
  published: true,
}))
export const collections = {
  projects: [
    'Project gallery',
    'Explore project briefs and approved work from the community.',
    'প্রকল্প',
    'program',
  ],
  studies: [
    'Research projects',
    `Approved studies, supervisors and project opportunities at ${labName}.`,
    'গবেষণা প্রকল্প',
    'design',
  ],
  publications: [
    'Research publications',
    `Browse papers and preprints from ${labName} by author, topic, year and status.`,
    'গবেষণা প্রকাশনা',
    'lab',
  ],
  researchers: [
    'Researchers',
    'Find approved researcher and supervisor profiles.',
    'গবেষক',
    'student',
  ],
  mentors: [
    'Mentor directory',
    'Find technical and career guidance for your project.',
    'মেন্টর',
    'mentor',
  ],
  team: [
    'Our team',
    'The people behind the programmes, research and operations.',
    'আমাদের টিম',
    'partners',
  ],
  alumni: [
    'Alumni',
    'Meet graduates who have chosen to share their next steps.',
    'প্রাক্তন শিক্ষার্থী',
    'cohort',
  ],
  events: [
    'Events & Project Showcase',
    'Join a workshop, book a clinic or meet teams presenting their work.',
    'ইভেন্ট',
    'seminar',
  ],
  opportunities: [
    'Student opportunities',
    'Fellowships, internships and early-career roles shared with our community.',
    'শিক্ষার্থীদের সুযোগ',
    'campus',
  ],
  careers: [
    'Careers at AI4BD',
    'Join our team in education, operations or research. Only approved vacancies appear here.',
    'AI4BD-তে কাজ',
    'mentor',
  ],
  stories: [
    'Stories & news',
    'Practical guides, technical notes and community perspectives.',
    'গল্প ও খবর',
    'cohort',
  ],
  reports: [
    'Reports',
    'Annual reviews, evidence and financial reports by period.',
    'রিপোর্ট',
    'analytics',
  ],
  press: [
    'Press room',
    'Media coverage and announcements. Contact us for speakers or interviews.',
    'সংবাদমাধ্যম',
    'seminar',
  ],
  funders: [
    'Supporters',
    'Organisations that have authorised public recognition of their support.',
    'সহায়তাকারী',
    'partners',
  ],
  learn: [
    'Learning hub',
    'Short practical lessons, research guidance and the interactive Bangla AI simulator.',
    'শেখার উপকরণ',
    'code',
  ],
  rd: [
    'AI R&D',
    'Technical questions we want to investigate with students, researchers and partners.',
    'এআই গবেষণা ও উন্নয়ন',
    'lab',
  ],
  results: [
    'Outcomes',
    'Verified measures with scope, reporting periods and supporting sources.',
    'ফলাফল',
    'analytics',
  ],
}
export const base = (k) =>
  k === 'studies'
    ? '/research/projects'
    : ['publications', 'researchers', 'rd'].includes(k)
      ? '/research/' + k
      : '/' + k
export const photos =
  'cohort lab analytics design seminar student partners campus mentor program future code'.split(
    ' ',
  )
export const seed = [
  [
    'rd',
    'bangla-language',
    'Bangla beyond a single dialect',
    'Research direction',
    'How does a language model respond to regional Bangla?',
    'Collect a consented sample covering several dialects. Ask speakers to evaluate meaning and tone independently.\nCompare error types and report uncertainty. Avoid presenting a small sample as representative of a region.',
    'campus',
    'আঞ্চলিক বাংলার বৈচিত্র্য',
  ],
  [
    'rd',
    'trustworthy-evaluation',
    'Evaluating multilingual AI',
    'Research direction',
    'Does the same question get an equally useful answer in Bangla and English?',
    'Design paired prompts with bilingual reviewers. Compare human judgements against automatic scores.\nInspect disagreements by task, language and formality before averaging the results.',
    'code',
    'বহুভাষিক এআই মূল্যায়ন',
  ],
  [
    'rd',
    'efficient-systems',
    'AI on modest hardware',
    'Research direction',
    'What makes an AI tool practical on low-cost devices?',
    'Measure inference latency, peak memory and task accuracy on a documented device. Change one model setting at a time.\nReport where the system fails, including resource limits and unexpected changes in quality.',
    'lab',
    'সীমিত হার্ডওয়্যারে এআই',
  ],
  [
    'projects',
    'local-search',
    'Bangla campus search',
    'Sample brief',
    'Design a bilingual search tool for university notices.',
    'Use public notices with permission. Preserve dates and link each answer to the original notice.\nEvaluate retrieval quality on questions written by students. Verify the system recognises when no notice supports an answer.',
    'campus',
    'ক্যাম্পাস সার্চ',
    'ai-product',
  ],
  [
    'projects',
    'voice-of-customer',
    'Listening to customer feedback',
    'Sample brief',
    'Turn anonymised feedback into a campaign decision.',
    'Group example comments by topic and inspect model errors. Compare results with a manual review.\nBuild a dashboard that separates meaningful trends from uncertain samples.',
    'design',
    'গ্রাহকের মতামত',
    'ai-marketing',
  ],
  [
    'projects',
    'dialect-evaluation',
    'Fairness across dialects',
    'Sample brief',
    'Evaluate a classifier across forms of written Bangla.',
    'Write a short data statement, split data by contributor and compare performance by dialect. Describe the limits of your sample.\nDeliver an evaluation notebook and model card alongside a working prototype.',
    'student',
    'উপভাষা ও ন্যায্যতা',
    'ai-ml',
  ],
  [
    'learn',
    'research-notebook',
    'Keep a research notebook',
    'Research · 10 min',
    'Turn one experiment into a result someone else can check.',
    'Record your question, expected result and baseline before running an experiment. Save the environment, dataset version, split logic and random seeds.\nChange one factor and log successful and unsuccessful runs. Ask a teammate to reproduce the result without your help.\nExercise — write a one-page handover and list the information you had to reconstruct.',
    'lab',
    'গবেষণার নোটবুক',
  ],
  [
    'learn',
    'bangla-nlp',
    'A first Bangla NLP experiment',
    'Beginner · 15 min',
    'Explore how spelling and representation change model behaviour.',
    'Begin with two sentences such as “আমি যাচ্ছি” and “আমি যাইতেছি”. Ask speakers to describe any difference in meaning.\nCreate ten pairs, run both versions through a classifier and inspect changes. Repeat after normalising punctuation. Note which changes your preprocessing introduced.',
    'student',
    'বাংলা এনএলপি',
  ],
  [
    'stories',
    'a-capstone-people-can-use',
    'A capstone people can use',
    'Field guide',
    'A checklist for moving from a notebook to a working prototype.',
    'Choose a user and write down the decision your system will help them make. Build a simple baseline and compare the outcomes.\nDuring testing, ask someone outside your team to use the tool. Record one mistake and one improvement to the interface.',
    'program',
    'ব্যবহারযোগ্য প্রজেক্ট',
  ],
  [
    'stories',
    'preparing-for-review',
    'Prepare for your first code review',
    'Career guide',
    'Get more from a mentoring session by sharing the right evidence.',
    'Start with a two-sentence summary and a link to a runnable example. Explain what you tried and what changed.\nBring one specific question about a design choice. After the review, document your next experiment.',
    'mentor',
    'কোড রিভিউয়ের প্রস্তুতি',
  ],
].map(([type, slug, title, tag, summary, body, image, bnTitle, track]) => ({
  type,
  slug,
  title,
  tag,
  summary,
  body,
  image,
  bnTitle,
  track,
  id: type + '/' + slug,
  published: true,
}))
export function state(c, now = Date.now()) {
  if (!c.published) return 'Draft'
  if (c.paused) return 'Paused'
  if (!c.start || !c.end) return 'Unannounced'
  if (now < Date.parse(c.start)) return 'Upcoming'
  return now >= Date.parse(c.end) ? 'Closed' : 'Open'
}
export const sample = () =>
  !cfg.demo
    ? []
    : ['accelerate', 'research-lab'].map((slug, i) => ({
        id: 'demo-' + slug,
        title: i
          ? `${labName} · Practice call`
          : 'Accelerate · Practice intake',
        tracks: tracks.filter((t) => t.lab === !!i).map((t) => t.id),
        start: '2024-01-01T00:00:00Z',
        end: '2034-01-01T00:00:00Z',
        capacity: 30,
        published: true,
        demo: true,
        description:
          'Local test only. Use fictional details. Dates and places are for practice.',
      }))
export async function catalog(db, staff = false) {
  const [items, programmes, cohorts, settings, questions] = await Promise.all(
    ['content', 'track', 'cohort', 'settings', 'question'].map((k) =>
      db.list(k),
    ),
  )
  const merge = (a, b) =>
    [...new Map([...a, ...b].map((i) => [i.id, i])).values()]
      .filter((i) => (staff || i.published) && (!i.demo || cfg.demo))
      .sort((a, b) => (b.changed || 0) - (a.changed || 0))
  return {
    items: merge(seed, items),
    tracks: tracks.map((t) => ({
      ...t,
      ...programmes.find((x) => x.id === t.id),
    })),
    cohorts: merge(sample(), cohorts).map((c) => ({ ...c, state: state(c) })),
    settings: settings[0] || {},
    questions: merge(faq, questions),
  }
}
export function locate(t, bn) {
  return bn
    ? {
        ...t,
        title: t.bnTitle || t.title,
        summary: t.bnSummary || t.summary,
        body: t.bnBody || t.body,
      }
    : t
}
export const roles = [
  'admin',
  'director',
  'reviewer',
  'editor',
  'partner',
  'mentor',
  'instructor',
  'student',
]
export const roleFor = async (db, email) =>
  !email
    ? 'guest'
    : email === cfg.admin
      ? 'admin'
      : (await db.get('role', email))?.role || 'student'
export const allowed = (role, ...rs) => role === 'admin' || rs.includes(role)
export const labels = {
  draft: 'Draft',
  submitted: 'Submitted',
  review: 'In review',
  interview: 'Interview',
  waitlist: 'Waitlisted',
  offered: 'Offer received',
  accepted: 'Enrolled',
  declined: 'Offer declined',
  rejected: 'Not selected',
  withdrawn: 'Withdrawn',
}
export const transitions = {
  submitted: ['review', 'interview', 'offered', 'waitlist', 'rejected'],
  review: ['interview', 'offered', 'waitlist', 'rejected'],
  interview: ['offered', 'waitlist', 'rejected'],
  waitlist: ['offered', 'rejected'],
}
const researchCalls = `${labName} calls`
// Stored preferences used to include the lab's former name.
export const topicLabel = (topic) =>
  topic?.endsWith(' research calls') ? researchCalls : topic
export const topics = [
  'All updates',
  'Accelerate fellowships',
  researchCalls,
  'Mentorship & events',
  'Careers',
  'University partnerships',
]
export const milestones = [
  'Proposal',
  'Literature review',
  'Data & permissions',
  'Baseline',
  'Experiment',
  'Prototype',
  'Evaluation',
  'Report',
  'Final presentation',
]
export const tickets = {
  mentor: 'Become a mentor',
  partner: 'Partnership enquiry',
  sponsor: 'Sponsor a cohort',
  contact: 'Contact AI4BD',
  hire: 'Hire talent',
  volunteer: 'Volunteer with us',
  alumni: 'Join the alumni network',
  collaborate: 'Research collaboration',
  story: 'Share a story',
  opportunity: 'Share an opportunity',
}
export const partnerTicket = (t) =>
  ['hire', 'sponsor', 'partner'].includes(t.type)
