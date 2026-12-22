import {cfg, hash, check} from './db.mjs'
import {workspaces, isWorkspace} from './workspaces.mjs'
import {esc, link, when, hidden, icon} from './ui.mjs'
import {entrances} from './learning.mjs'

// Labels only. The individual portals enforce their own permissions.
function assigned(key, role, flags) {
  if (key === 'instructor') return flags.teaching
  if (key === 'business') return flags.business
  if (key === 'admin') return !['student','instructor'].includes(role)
  return true
}
export async function workspaceNotice(c) {
  const record = await c.db.signupWorkspace(hash(c.user))
  if (!record || record.source !== 'signup' || record.workspace === 'student') return ''
  const item = workspaces.find(w => w.key === record.workspace)
  c.flags ||= await entrances(c.db,c.user,c.role)
  if (!item || assigned(item.key,c.role,c.flags)) return ''
  const {l} = c
  return `<aside class="workspace-notice">
    <strong>${l(item.en,item.bn)} · ${l('Access not assigned','অনুমতি দেওয়া হয়নি')}</strong>
    <p>${l('We saved your choice at registration. AI4BD must assign access before you can use this workspace. You can start learning now.',
    'নিবন্ধনের সময় আপনার পছন্দটি সেভ হয়েছে। এই ওয়ার্কস্পেস ব্যবহারের জন্য AI4BD-এর অনুমতি লাগবে। এখন থেকেই কোর্স করতে পারবেন।')}</p>
    ${link('/contact',l('Contact AI4BD','যোগাযোগ করুন'))}</aside>`
}

function memberRow(row, l) {
  const item = workspaces.find(w=>w.key===row.workspace)
  const role = row.email === cfg.admin ? 'admin' : row.staff_role || 'student'
  const access = assigned(item.key, role, {
    teaching: ['admin','director','instructor'].includes(role) || !!row.has_course,
    business: !!row.has_company,
  })
  const status = !access ? l('Not assigned','অনুমতি নেই')
    : item.key !== 'student' && !row.verified_ms ? l('Email claim required','ইমেইল যাচাই বাকি')
    : item.key === 'admin' && role !== 'admin' ? l('Staff only','শুধু স্টাফ')
    : l('Available','প্রবেশযোগ্য')
  const display = row.full_name || row.username || row.email
  return `<li>
    <div><strong>${esc(display)}</strong>${display!==row.email?`<small>${esc(row.email)}</small>`:''}
      <small>${[row.username && '@'+row.username, row.country].filter(Boolean).map(esc).join(' · ')}</small></div>
    <div><strong>${l(item.en,item.bn)}</strong>
      <small>${row.source==='inferred'?l('Inferred from existing access','আগের দায়িত্ব থেকে নির্ধারিত'):l('Selected at signup','নিবন্ধনের সময় নির্বাচিত')}</small></div>
    <div><strong>${status}</strong><small>${row.verified_ms?l('Email verified','ইমেইল যাচাই হয়েছে'):l('Email unverified','ইমেইল যাচাই হয়নি')}</small></div>
    <div><strong>${l('Last sign-in','সর্বশেষ লগইন')}</strong>
      <small>${row.last_login_ms ? esc(when(Number(row.last_login_ms))) : '—'}</small></div>
  </li>`
}

export async function workspaceDirectory({db,role,params,l}) {
  check(role==='admin','Administrator access required.',403)
  const group = params.get('section') || ''
  check(!group || isWorkspace(group),'Unknown workspace.')
  const search = (params.get('q') || '').trim().slice(0,120)
  const page = Number(params.get('page') || 1)
  check(Number.isSafeInteger(page) && page>=1 && page<=100000,'Invalid page.')
  const {totals,rows,hasMore} = await db.workspaceDirectory(group, search, page)
  const url = (section,number=1,q=search) => {
    const query = new URLSearchParams({tab:'workspaces'})
    if (section) query.set('section',section)
    if (q) query.set('q',q)
    if (number>1) query.set('page',number)
    return '/admin?'+query
  }
  const sum = Object.values(totals).reduce((x,y)=>x+y,0)
  const heading = workspaces.find(w=>w.key===group)
  return `<div class="signup-directory">
    <div class="line"><h2>${l('Accounts by workspace','ওয়ার্কস্পেস অনুযায়ী অ্যাকাউন্ট')}</h2>
      <a href="${esc(url('',1,''))}">${l('All accounts','সব অ্যাকাউন্ট')} (${sum})</a></div>
    <p>${l('The counts show registration choices, including inferred choices for older accounts. Access is managed separately.',
      'সংখ্যাগুলো নিবন্ধনের সময় বেছে নেওয়া ওয়ার্কস্পেস অনুযায়ী। পুরোনো অ্যাকাউন্টের ক্ষেত্রে আগের দায়িত্ব ব্যবহার করা হয়েছে। অনুমতি আলাদাভাবে দেওয়া হয়।')}</p>
    <div class="signup-groups">${workspaces.map(w=>`<a href="${esc(url(w.key,1,''))}" ${group===w.key?'aria-current="page"':''}>
      <span>${l(w.en,w.bn)}</span><b>${totals[w.key]||0}</b></a>`).join('')}</div>
    <form class="signup-search" action="/admin" method="get">
      ${hidden('tab','workspaces')}${group?hidden('section',group):''}
      <label>${heading?l(heading.en,heading.bn):l('All accounts','সব অ্যাকাউন্ট')}
        <input type="search" name="q" maxlength="120" placeholder="${l('Name, email or username','নাম, ইমেইল অথবা ইউজারনেম')}" value="${esc(search)}"></label>
      <button class="btn compact" type="submit">${icon('search',17)}${l('Search','খুঁজুন')}</button>
      ${search?link(url(group,1,''),l('Clear','মুছুন')):''}
    </form>
    ${rows.length?`<ul class="signup-members">${rows.map(r=>memberRow(r,l)).join('')}</ul>`:`<p>${l('No accounts found.','কোনো অ্যাকাউন্ট পাওয়া যায়নি।')}</p>`}
    <div class="lp-tray">${page>1?link(url(group,page-1),l('Previous','আগের পাতা')):''}
      ${hasMore?link(url(group,page+1),l('Next','পরের পাতা')):''}</div>
    <div class="lp-tray">${link('/admin?tab=access',l('Team permissions','দলের অনুমতি'))}
      ${link('/admin/learning?tab=companies',l('Organisations','প্রতিষ্ঠান'))}</div>
  </div>`
}
