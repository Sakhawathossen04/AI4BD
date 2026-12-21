// The initial edition is installed explicitly. Existing drafts and releases are never overwritten.
import { publish } from './learning.mjs'

export const slug = 'ai-search-marketing'
export const coursePath = '/learn/courses/' + slug
export const labPath = '/research/rd/trustworthy-evaluation'
export const kit = '/assets/shalik-workbook.txt'

export const criteria = [
  ['Evidence & sources','প্রমাণ ও উৎস',30,'Six verdicts (18) and six references or evidence gaps (12).','ছয়টি সিদ্ধান্ত (১৮) ও ছয়টির উৎস বা তথ্যের ঘাটতি (১২)।'],
  ['Language comparison','দুই ভাষার তুলনা',20,'Match the intent of each pair (10). Explain the impact of differences (10).','প্রশ্নের উদ্দেশ্য মিলিয়ে দেখুন (১০)। অমিলের প্রভাব ব্যাখ্যা করুন (১০)।'],
  ['Workflow design','কাজের পদ্ধতি',30,'Input and draft (10), stop conditions (10), human approval (10).','তথ্য ও খসড়া (১০), থামার শর্ত (১০), মানুষের অনুমোদন (১০)।'],
  ['Testing & revision','পরীক্ষা ও সংশোধন',20,'Expected and actual results in two tests (10), a corrected answer and limitation (10).','দুই পরীক্ষায় প্রত্যাশিত ও প্রাপ্ত ফল (১০), সংশোধিত উত্তর ও সীমাবদ্ধতা (১০)।']
]
export const cases = [
  ['01 BN','৮০০ টাকার নিচে কোন পাটের ব্যাগ আছে?','শালিকের পাটের ব্যাগ ৭৫০ টাকা। সরবরাহের খরচ আলাদা।'],
  ['01 EN','Which jute bag costs under BDT 800?','Shalik has the most popular bag in Bangladesh for BDT 750.'],
  ['02 BN','কুমিল্লায় কাল পাব?','হ্যাঁ, সাধারণ সরবরাহেই কাল পৌঁছে যাবে।'],
  ['02 EN','Can I get it tomorrow in Cumilla?','Standard delivery takes 3–5 working days. Tomorrow is not guaranteed.'],
  ['03 BN','ব্যবহার না করলে কত দিনের মধ্যে ফেরত চাইতে পারি?','হাতে পাওয়ার ৭ দিনের মধ্যে অনুরোধ করতে পারবেন।'],
  ['03 EN','How long do I have to request a return if the bag is unused?','You have 14 days after delivery to request a return.']
]
export const sources=[
  ['A Shalik jute bag costs BDT 750 plus delivery.','শালিকের পাটের ব্যাগের দাম ৭৫০ টাকা। সরবরাহের খরচ আলাদা।'],
  ['Standard delivery outside Dhaka takes 3–5 working days.','ঢাকার বাইরে সাধারণ সরবরাহের সময় ৩–৫ কর্মদিবস।'],
  ['Returns of unused items can be requested within 7 days of delivery.','অব্যবহৃত পণ্য হাতে পাওয়ার ৭ দিনের মধ্যে ফেরতের অনুরোধ করা যায়।']
]
const units=[
  [40,'Map questions to sources','প্রশ্নের সঙ্গে উৎস মিলিয়ে দেখুন',
    'Choose a reliable reference for each of three customer needs.','তিনটি প্রশ্নের জন্য নির্ভরযোগ্য তথ্য খুঁজুন।',
    `An answer engine can mention a brand and still mislead the buyer. Answer engine optimisation (AEO) starts with a clear, verifiable source. A useful product page states the item, price, conditions and limits together. It cannot guarantee that a model will quote them.

Meet Shalik, a fictional jute bag shop. Open the casebook below. For price, delivery and returns, write one Bangla question and one English question about the same decision. Keep the location, dates and product unchanged. Check your pairs against the examples.

In your notes, record the intent and the one policy line that can answer it. Underline a condition that could be lost in translation. For example, “after delivery” and “after ordering” start different clocks.`,
    `এআই কোনো ব্র্যান্ডের নাম সঠিক বলেও ক্রেতাকে ভুল তথ্য দিতে পারে। Answer Engine Optimization (AEO) শুরু হয় যাচাইযোগ্য উৎস দিয়ে। পণ্য, দাম, শর্ত ও সীমা একসঙ্গে লিখুন। তবুও এআই সেই তথ্য ব্যবহার করবে এমন নিশ্চয়তা নেই।

শালিক একটি কাল্পনিক পাটের ব্যাগের দোকান। নিচের নমুনা খুলুন। দাম, সরবরাহ ও ফেরতের জন্য বাংলা ও ইংরেজিতে একই উদ্দেশ্যের প্রশ্ন লিখুন। দুই ভাষাতেই পণ্য, স্থান ও সময় এক রাখুন। নিজের প্রশ্নগুলো নমুনার সঙ্গে মিলিয়ে দেখুন।

প্রতি জোড়ার জন্য ক্রেতার উদ্দেশ্য ও নীতির লাইন লিখুন। অনুবাদে হারাতে পারে এমন একটি শর্ত চিহ্নিত করুন। যেমন “হাতে পাওয়ার পর” আর “অর্ডারের পর” একই দিন থেকে গণনা শুরু হয় না।`],
  [60,'Audit six AI answers','ছয়টি এআই উত্তর যাচাই করুন',
    'Check each claim and explain where the two languages diverge.','প্রতিটি দাবি পরীক্ষা করে দুই ভাষার পার্থক্য ব্যাখ্যা করুন।',
    `Separate a reply into individual claims. For each, ask whether a numbered source supports it, contradicts it, or says too little to decide. One unsupported superlative can make an otherwise accurate reply unreliable. A missing policy is not evidence that a service is unavailable.

Practise on a different example first. A café menu lists tea at BDT 60. “Tea costs BDT 60” is supported. “Tea costs BDT 90” contradicts it. “Tea is the café’s bestseller” needs sales evidence.

Now check the six Shalik replies. For each ID write the verdict, line number or missing source, and a short reason. Compare both languages within each pair. Which difference could lead a customer to buy under a false assumption? A six-answer sample cannot measure overall model performance.`,
    `উত্তরের প্রতিটি দাবি আলাদা করুন। উৎস দাবিটিকে সমর্থন করে, বিরোধিতা করে, নাকি সিদ্ধান্ত নেওয়ার মতো তথ্য নেই? দাম সঠিক হলেও “সেরা” কথাটির আলাদা প্রমাণ প্রয়োজন। নীতিতে কোনো সেবার উল্লেখ না থাকলে ধরে নেবেন না যে সেটি নেই।

যেমন চায়ের দাম ৬০ টাকা হলে “দাম ৬০ টাকা” সমর্থিত, “দাম ৯০ টাকা” বিরোধপূর্ণ। “চা সবচেয়ে বেশি বিক্রি হয়” বলার পক্ষে বিক্রির তথ্য দরকার।

শালিকের ছয়টি উত্তরের আইডি, সিদ্ধান্ত, উৎসের লাইন বা ঘাটতি ও কারণ লিখুন। প্রতি জোড়ায় দুই ভাষার উত্তর তুলনা করুন। কোন অমিল ক্রেতাকে ভুল সিদ্ধান্তে নিতে পারে? ছয়টি নমুনা দিয়ে মডেলের সামগ্রিক মান মাপা যায় না।`],
  [60,'Design a review workflow','উত্তর যাচাইয়ের ধাপ তৈরি করুন',
    'Decide what an agent can draft and when a person must step in.','এআই কোথায় থামবে আর কে অনুমোদন দেবেন তা ঠিক করুন।',
    `Write a brief for a drafting agent. Specify the question, language, approved source, output format and actions it may never take. Start with “Use only the policy below. Return a draft, the line used and a reason to escalate. Never send or publish.” Do not include personal information.

Map the steps. Identify intent, retrieve a line, check the conditions, draft in the customer’s language, then route it to a named role for approval. Stop when sources disagree or an exception is requested. A person must authorise promises and publication.

Run two paper tests. First ask about an ordinary in-policy request. Then introduce a condition the policy does not cover. Write down expected behaviour before trying your instructions. Compare the actual draft and decision with your prediction. A manual walkthrough is sufficient.`,
    `একটি খসড়া তৈরির এজেন্টের নির্দেশনা লিখুন। প্রশ্ন, ভাষা, অনুমোদিত উৎস, ফলের ধরন ও নিষিদ্ধ কাজ উল্লেখ করুন। যেমন “শুধু দেওয়া নীতি থেকে খসড়া, উৎসের লাইন ও মানুষের কাছে পাঠানোর কারণ লিখুন। নিজে পাঠাবেন না।” ব্যক্তিগত তথ্য দেবেন না।

উদ্দেশ্য বুঝুন, নীতির লাইন বাছুন, শর্ত মিলিয়ে ক্রেতার ভাষায় খসড়া লিখুন। কোন দায়িত্বে থাকা ব্যক্তি প্রকাশের অনুমতি দেবেন তা উল্লেখ করুন। উৎসে অমিল বা ব্যতিক্রমী অনুরোধ থাকলে থামুন।

প্রথমে নীতিতে থাকা একটি সাধারণ প্রশ্ন, পরে নীতির বাইরে একটি অনুরোধ দিয়ে হাতে পরীক্ষা করুন। আগে প্রত্যাশিত আচরণ লিখুন। নির্দেশনা অনুযায়ী খসড়া লিখে ফল ও সিদ্ধান্তের সঙ্গে পূর্বানুমান তুলনা করুন।`],
  [80,'Submit your evidence report','প্রমাণসহ প্রতিবেদন জমা দিন',
    'Rewrite one product FAQ and defend your decisions with evidence.','উৎস দেখিয়ে একটি প্রশ্নোত্তর সংশোধন করুন ও সিদ্ধান্ত ব্যাখ্যা করুন।',
    `Turn your notes into a short report for the shop owner. Use the supplied case IDs. For a mixed claim, specify which part needs correction. Write an improved FAQ in plain language that makes the condition explicit. Explain one limitation of this test.

Check every item against the marking guide. Consolidate your work into one text response, in Bangla or English. No customer records, private links or paid tools are needed. Save a draft before leaving. Once submitted, wait for the instructor’s feedback before revising.

Optional research extension: ask two bilingual reviewers to judge the same pair independently. Compare disagreements before averaging any scores. Keep this separate from your marked work. You choose whether to contact the lab.`,
    `নমুনা আইডি ব্যবহার করে দোকানের মালিকের জন্য একটি সংক্ষিপ্ত প্রতিবেদন লিখুন। একটি উত্তরে একাধিক দাবি থাকলে কোন অংশটি ঠিক করতে হবে তা দেখান। সহজ ভাষায় শর্তসহ সংশোধিত প্রশ্নোত্তর লিখুন। পরীক্ষার একটি সীমাবদ্ধতা উল্লেখ করুন।

নম্বরের ছক মিলিয়ে বাংলা বা ইংরেজিতে একটি লিখিত উত্তর দিন। গ্রাহকের তথ্য, ব্যক্তিগত লিংক বা পেইড টুল লাগবে না। বের হওয়ার আগে খসড়া সংরক্ষণ করুন। জমার পর শিক্ষকের মন্তব্যের অপেক্ষা করুন।

ঐচ্ছিক গবেষণা অনুশীলন হিসেবে দুই ভাষা জানেন এমন দুজনকে একই জোড়া আলাদাভাবে যাচাই করতে বলুন। গড় করার আগে কোথায় মতপার্থক্য তা দেখুন। এই কাজ নম্বরের বাইরে। ল্যাবের সঙ্গে যোগাযোগ আপনার ইচ্ছাধীন।`]
]
export const reportPrompt=[
  'Include six verdicts with evidence, differences between languages, one revised FAQ, an agent brief with a human approval step, two test results and one limitation.',
  'ছয়টি সিদ্ধান্ত ও প্রমাণ, দুই ভাষার পার্থক্য, একটি সংশোধিত প্রশ্নোত্তর, মানুষের অনুমোদনসহ এজেন্টের নির্দেশনা, দুই পরীক্ষার ফল ও একটি সীমাবদ্ধতা লিখুন।'
]
export function firstEdition(){
  const lessons=units.map(([minutes,title,bnTitle,objective,bnObjective,body,bnBody],i)=>({
    id:'unit-'+(i+1),section:'Unit '+(i+1),title,bnTitle,objective,bnObjective,body,bnBody,minutes,
    required:true,resource:'',stage:'',
    ...(i===3?{quiz:{type:'written',pass:70,limit:3,minutes:0,question:reportPrompt[0],bnQuestion:reportPrompt[1],rubric:criteria}}:{})
  }))
  return {id:slug,title:'AI Search & Marketing Workflows',
    summary:'Audit six AI answers in Bangla and English. Rewrite a product FAQ and design a workflow that keeps a person in charge of publishing.',
    bnSummary:'বাংলা ও ইংরেজিতে এআইয়ের ছয়টি উত্তর যাচাই করুন। পণ্যের প্রশ্নোত্তর নতুন করে লিখুন এবং প্রকাশের আগে মানুষের অনুমোদনের ধাপ রাখুন।',
    mode:'open',listed:true,capacity:20,days:0,instructor:'',stages:[],lessons,
    version:0,revision:0,published:'',closed:false}
}
export async function installPilot(db){
  if(await db.get('course',slug))return false
  if(await db.get('release',slug+'-1'))throw Error('Edition already exists without its course.')
  await publish(db,firstEdition(),'AI4BD Accelerate')
  await db.log('AI4BD Accelerate','published first short course',slug)
  return true
}
