# AI4BD লগইন ও ডেটাবেস

[সার্ভারের অবস্থা](https://ai4bd.vercel.app/health/ready) থেকে সংযোগ ও কনফিগারেশন দেখা যায়। ইমেইল ডেলিভারি আলাদাভাবে যাচাই করতে হয়।

## নিজের কম্পিউটারে চারটি পোর্টাল

Node.js 24 ইনস্টল করে ZIP খুলুন। Windows-এ `START-LOCAL.cmd` চালান। অন্য সিস্টেমে `npm run demo` চালান। [পোর্টাল](http://localhost:3000/portals) খুলুন। একাধিক রোল একসঙ্গে পরীক্ষা করতে আলাদা ব্রাউজার প্রোফাইল ব্যবহার করুন।

| রোল | লোকাল ঠিকানা | নমুনা ইমেইল |
|---|---|---|
| Student | /student | student@example.test |
| Instructor | /teaching | instructor@example.test |
| Business | /business | business@example.test |
| Admin | /admin | admin@example.test |

শুধু লোকাল ডেমোর পাসওয়ার্ড `Local demo account only`। ডেমো বন্ধ হলে এই ডেটা মুছে যায়।

## লাইভ সাইটে একবারের সেটআপ

১. [Neon Console](https://console.neon.tech/) থেকে AI4BD-এর জন্য আলাদা Free প্রজেক্টে যান। একই production branch-এর **Connect** থেকে pooled PostgreSQL URL নিন। এটি পাসওয়ার্ডসহ গোপন তথ্য। GitHub বা চ্যাটে দেবেন না।

২. ওই branch-এ Auth অথবা Managed Better Auth চালু করুন। ইমেইল দিয়ে Sign-up ও Sign-in চালু রাখুন। Verification method হিসেবে Verification code নির্বাচন করুন। Trusted domains-এ `https://ai4bd.vercel.app` যোগ করুন। Auth-এর সম্পূর্ণ URL নিন। প্রচলিত URL-এর শেষে `/neondb/auth` থাকে। নিজের ডেটাবেসের নাম ভিন্ন হলে সেই নাম থাকবে।

৩. নতুন কোড GitHub-এর main-এ রাখুন। Vercel-এর ai4bd প্রজেক্টে Production-এর জন্য `ADMIN_EMAIL` ও `AI4BD_SITE_URL` আগেই সেট করা আছে। সাইট বদলালে এগুলোও যাচাই করুন। Neon ও Vercel আগে থেকেই কানেক্টেড হলে পুরোনো ডেটাবেস বদলাবেন না।

৪. Windows-এ `SETUP-NEON.cmd` চালাতে পারেন। এটি npm দিয়ে নির্ভরতা ইনস্টল করে ও Vercel CLI চালায়। অন্য সিস্টেমে `npm ci` এবং `npm run setup:neon` ব্যবহার করুন। এই সহায়ক স্ক্রিপ্ট শুধু Sakhawathossen04-এর বর্তমান ai4bd প্রজেক্টের জন্য। টার্মিনালের দুইটি গোপন ঘরে আগে pooled URL, পরে Auth URL দিন। লক্ষ্য প্রজেক্ট যাচাই করে CONNECT লিখলে ডেটাবেসের টেবিল ও ইনডেক্স তৈরি হবে। এটি Production-এর `DATABASE_URL` ও `NEON_AUTH_BASE_URL` সেট বা প্রতিস্থাপন করে বর্তমান বিল্ড পুনরায় ডেপ্লয় করবে। নিজস্ব Neon ডোমেইন থাকলে নিচের ম্যানুয়াল পদ্ধতি ব্যবহার করুন।

বিকল্পভাবে [Vercel Environment Variables](https://vercel.com/sakhawathossen04s-projects/ai4bd/settings/environment-variables)-এ Production বেছে একই দুটি ভ্যারিয়েবল সংরক্ষণ করুন। তারপর Deployments থেকে সর্বশেষ Production আবার Deploy করুন। প্রথম অনুরোধে সার্ভার নিজেই টেবিল তৈরি করবে। GitHub-এ ZIP বা কোড পুশ করলে গোপন ভ্যারিয়েবলগুলো স্বয়ংক্রিয়ভাবে যোগ হয় না।

## পোর্টাল পরীক্ষা

- `npm run check:live` ডেটাবেস, সাইনআপ, লগইন ও পাসওয়ার্ড রিকভারির ফর্ম পরীক্ষা করে। ইমেইল পাঠায় না।
- [Create account](https://ai4bd.vercel.app/signup) থেকে নাম, ফোন, দেশ, ইমেইল ও অন্তত ১৫ অক্ষরের পাসওয়ার্ড দিন। ইউজারনেম ঐচ্ছিক। ইমেইল বা ইউজারনেম এবং পাসওয়ার্ড দিয়ে লগইন করুন। শুধু [Forgot password](https://ai4bd.vercel.app/forgot-password) থেকে ইমেইলে কোড যায়। নতুন স্টাফ বা আমন্ত্রিত ইমেইল আগে নিশ্চিত না হলে প্রথমবার এই পথেই পাসওয়ার্ড সেট করুন।
- [Admin](https://ai4bd.vercel.app/admin)-এ `ADMIN_EMAIL` দিয়ে যাচাই করুন। Access & mail থেকে Instructor-কে অনুমতি দিন। [Learning administration](https://ai4bd.vercel.app/admin/learning)-এ কোর্স তৈরি করে পাঠ যোগ করুন ও প্রকাশ করুন। Free enrolment কোর্সে শিক্ষার্থী সরাসরি ভর্তি হতে পারেন।
- [Instructor](https://ai4bd.vercel.app/teaching)-এ সংশ্লিষ্ট ইমেইল দিয়ে পাঠ ও মূল্যায়ন দেখুন। Business invitations মোডের প্রকাশিত কোর্সে প্রতিষ্ঠান ও ম্যানেজারের ইমেইল যোগ করুন। [Business](https://ai4bd.vercel.app/business)-এ ম্যানেজার একটি অনুমোদিত পরীক্ষার ঠিকানায় আসন বরাদ্দ করতে পারবেন। [Student](https://ai4bd.vercel.app/student)-এ সেই ইমেইলের আমন্ত্রণ গ্রহণ করুন।
- Neon Auth-এর কোড ৬ অঙ্কের। পাবলিক ব্যবহারের আগে নিজস্ব SMTP প্রেরক দিয়ে ডেলিভারি পরীক্ষা করুন। ঐচ্ছিক Resend পদ্ধতিতে `RESEND_API_KEY` ও `MAIL_FROM` একসঙ্গে সেট করলে ৮ অঙ্কের কোড এবং আলাদা আমন্ত্রণ ইমেইল চালু হয়। Resend ছাড়া আমন্ত্রণ ও অন্যান্য আপডেট পোর্টালের ভেতর পাওয়া যায়। 
- অপরিচিত ব্যবহারকারীকে কখনও Admin ইমেইল বা OTP দেবেন না। পাসওয়ার্ড, API key এবং .env ফাইল এই ZIP-এর অংশ নয়।

[Neon Email OTP](https://neon.com/docs/auth/guides/plugins/email-otp) · [Vercel পরিবেশের ভ্যারিয়েবল](https://vercel.com/docs/environment-variables/managing-environment-variables)
