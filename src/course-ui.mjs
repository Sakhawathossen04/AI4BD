import {esc,icon,button,link,kicker,section,page,details,field,hidden,form,note,pill,when,panel} from './ui.mjs'
import {slug,labPath,kit,cases,sources} from './marketing-course.mjs'
import {available,joinId,active,ready,progress} from './learning.mjs'

export const pathFor=id=>'/learn/courses/'+id
const published=k=>k?.listed && k.mode==='open' && available(k)
export async function shelf(db,id){
  const courses=id?[await db.get('course',id)]:await db.list('course')
  return (await Promise.all(courses.filter(published).map(async k=>{
    const [r,taken]=await Promise.all([db.get('release',k.published),db.seatsUsed(k.id)])
    if(!r||r.owner!==k.id)return null
    return {id:k.id,left:Math.max(0,k.capacity-taken),capacity:k.capacity,days:k.days,r}
  }))).filter(Boolean)
}
const local=(c,x,key)=>c.bn&&x['bn'+key[0].toUpperCase()+key.slice(1)]||x[key]
const duration=(c,r)=>{
  if(!r.lessons.every(x=>x.minutes))return ''
  const n=r.lessons.reduce((a,b)=>a+b.minutes,0)
  return n%60?n+c.l(' min',' মিনিট'):(n/60)+c.l(' hours',' ঘণ্টা')
}
const facts=(c,x)=>{
  const l=c.l, r=x.r
  const bits=[l('Free','বিনামূল্যে'),duration(c,r),r.lessons.length+l(' lessons','টি পাঠ')]
  if(x.id===slug)bits.push(l('Beginner','প্রাথমিক স্তর'),l('Bangla & English','বাংলা ও ইংরেজি'))
  return '<ul class="sc-facts">'+bits.filter(Boolean).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>'
}
const seats=(c,x)=>x.left?c.l(x.left+' of '+x.capacity+' places left',x.capacity+'টির মধ্যে '+x.left+'টি আসন খালি'):c.l('Class full','আসন পূর্ণ')
const print=(n)=>String(n).padStart(2,'0')
export function markingGuide(c,rows,marks){
  return '<div class="sc-criteria">'+rows.map(([en,bn,max,description,bnDescription],i)=>
    '<div><strong>'+esc(c.l(en,bn))+'</strong><b>'+(marks?marks[i]+' / ':'')+max+'</b><p>'+esc(c.l(description,bnDescription))+'</p></div>').join('')+'</div>'
}
function art(c){
  const l=c.l
  return `<div class="sc-art" aria-hidden="true">
    <img src="/assets/images/shalik.svg" alt="">
    <div class="sc-question">${icon('search',19)}${l('How soon will it arrive?','কুমিল্লায় কবে পাব?')}</div>
    <div class="sc-source">${icon('circle-check',19)}${l('Source 02','উৎস ০২')} <b>${l('3–5 working days','৩–৫ কর্মদিবস')}</b></div>
  </div>`
}
export async function courseList(c){
  const l=c.l, courses=await shelf(c.db)
  return `<section id="courses" class="wrap sc-hub">
    ${kicker('AI4BD Accelerate')}<h1>${l('Learning hub','শেখার উপকরণ')}</h1>
    <p>${l('Choose a short course, explore a single lesson or try the Bangla AI simulator.','স্বল্পমেয়াদি কোর্স, ছোট পাঠ বা বাংলা এআই সিমুলেটর দিয়ে শুরু করুন।')}</p>
    <div class="sc-heading"><h2>${l('Short courses','স্বল্পমেয়াদি কোর্স')}</h2>${c.user?link('/student',l('My learning','আমার কোর্স')):''}</div>
    ${courses.map(x=>`<article class="sc-feature">
      ${x.id===slug?art(c):'<div class="sc-image"><img alt="" src="/assets/images/analytics.jpg"></div>'}
      <div class="sc-desc">${facts(c,x)}<h3>${esc(x.r.title)}</h3>
      <p>${esc(local(c,x.r,'summary'))}</p><div class="buttons">${button(pathFor(x.id),l('View course','কোর্স দেখুন'),'','arrow-right')}<span>${seats(c,x)}</span></div></div>
    </article>`).join('')||note(l('No short courses open right now. Explore a lesson below.','এখন ভর্তি বন্ধ। নিচের পাঠগুলো দেখুন।'))}
    <div class="sc-heading"><h2>${l('Individual lessons','একক পাঠ')}</h2>${link('/learn/bangla-ai-simulator',l('Try the simulator','সিমুলেটর দেখুন'))}</div>
  </section>`
}
export async function courseDetails(c,id){
  const [x]=await shelf(c.db,id)
  if(!x)return null
  const {r}=x, {l,user}=c, pilot=id===slug
  const entry=user&&await c.db.get('enrol',joinId(user,id))
  const target='/student?course='+id
  const action=entry?button(target,active(entry)?l('Continue to my course','আমার কোর্সে যান'):l('Check access','প্রবেশাধিকার দেখুন')):
    x.left?button(user?target:'/login?next='+encodeURIComponent(target),user?l('Review enrolment','ভর্তির তথ্য দেখুন'):l('Sign in to enrol','ভর্তি হতে লগইন করুন'),'','arrow-right'):''
  const project=r.lessons.find(t=>t.quiz?.rubric)?.quiz
  const outline=r.lessons.map((u,i)=>`<li><span>${print(i+1)}</span><div><h3>${esc(local(c,u,'title'))}</h3>
    <p>${esc(local(c,u,'objective')||u.section)}${u.required?'':l(' (optional)',' (ঐচ্ছিক)')}</p></div>
    <small>${u.minutes?u.minutes+l(' min',' মিনিট'):''}</small></li>`).join('')
  const summary=local(c,r,'summary')
  return page(r.title,`<section class="sc-top"><div class="wrap">
    <a class="sc-back" href="/learn#courses">${icon('arrow-left',17)} ${l('Learning hub','শেখার উপকরণ')}</a>
    <div class="sc-lead"><div>${kicker('AI4BD Accelerate')}<h1>${esc(r.title)}</h1>
      <p>${esc(summary)}</p>${facts(c,x)}<div class="buttons">${action}<span>${seats(c,x)}</span></div>
      ${x.days?'<small>'+x.days+l(' days of access',' দিন প্রবেশাধিকার')+'</small>':''}
    </div>${pilot?art(c):'<div class="sc-image"><img src="/assets/images/analytics.jpg" alt=""></div>'}</div>
    </div></section>
    <div class="wrap sc-grid">
      <div><h2>${l('Course outline','কোর্সের পাঠক্রম')}</h2><ol class="sc-outline">${outline}</ol>
      ${pilot?'<h2>'+l('Try a sample','একটি নমুনা দেখুন')+'</h2>'+example(c):''}
      </div><aside class="sc-info">
      ${pilot?'<h3>'+l('Who is this for?','কাদের জন্য?')+'</h3><p>'+l('For students, marketers and small business teams. No coding, subscription or AI account required.','শিক্ষার্থী, মার্কেটার ও ছোট ব্যবসার জন্য। কোডিং, সাবস্ক্রিপশন বা এআই অ্যাকাউন্ট লাগবে না।')+'</p>':''}
      <h3>${l('AI4BD certificate','AI4BD সনদ')}</h3>
      <p>${l('Finish all required lessons and pass the assessments. A director reviews completion before issuing a verifiable certificate.','আবশ্যিক পাঠ শেষে মূল্যায়নে পাস করুন। পরিচালক শর্ত যাচাই করে যাচাইযোগ্য সনদ দেবেন।')}</p>
      ${project?'<h3>'+l('Final report','চূড়ান্ত প্রতিবেদন')+'</h3><p>'+l('Instructor review. Up to 4,000 characters.','শিক্ষক মূল্যায়ন করবেন। সর্বোচ্চ ৪,০০০ অক্ষর।')+' '+l('Pass mark ','পাস নম্বর ')+project.pass+'/100 · '+project.limit+l(' attempts',' বার জমা')+'</p>'+markingGuide(c,project.rubric):''}
      ${pilot?link('/programs/ai-marketing',l('Explore the six-month fellowship','ছয় মাসের ফেলোশিপ দেখুন')):''}
      </aside>
    </div>`,summary)
}
function example(c){
  const {l}=c
  return `<div class="sc-example"><strong>${l('A customer asks','ক্রেতার প্রশ্ন')}</strong><p>${l('“Can you promise delivery in Cumilla tomorrow?”','“কুমিল্লায় কাল পৌঁছানোর নিশ্চয়তা দিতে পারবেন?”')}</p>
    <p>${l('Policy','নীতি')} — ${l(...sources[1])}</p>
    ${details(l('Compare your response','নমুনা উত্তরের সঙ্গে মিলিয়ে নিন'),esc(l('We cannot promise delivery tomorrow. Please allow 3–5 working days. Refer urgent exceptions to a staff member.','আগামীকালের নিশ্চয়তা দিতে পারছি না। সাধারণত ৩–৫ কর্মদিবস লাগে। জরুরি অনুরোধ কর্মীকে পাঠান।')))}
    <a class="arrowlink" href="${kit}" download>${l('Download free workbook (TXT)','অনুশীলন ডাউনলোড করুন (TXT)')}${icon('arrow-up-right',18)}</a></div>`
}
export function casebook(c,unit){
  const {l}=c
  return `<div class="sc-case"><h3>${l('Shalik casebook','শালিকের নমুনা')}</h3>
    <p>${l('Fictional shop. Use these three lines as your only sources.','কাল্পনিক দোকান। শুধু এই তিনটি লাইন উৎস হিসেবে নিন।')}</p>
    <ol>${sources.map(row=>'<li>'+l(...row)+'</li>').join('')}</ol>
    ${details(l('Read all six sample replies','ছয়টি নমুনা উত্তর পড়ুন'),cases.map(([id,q,a])=>'<div class="sc-pair"><b>'+id+'</b> '+q+'<p>'+a+'</p></div>').join(''))}
    <a class="arrowlink" href="${kit}" download>${l('Download workbook','অনুশীলন ডাউনলোড করুন')}${icon('arrow-up-right',16)}</a>
    ${unit.quiz?.rubric?'<div>'+link(labPath,l('Optional lab exercise: compare languages','ঐচ্ছিক গবেষণা অনুশীলন'))+'</div>':''}
  </div>`
}
export {local}
