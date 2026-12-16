import {entrances} from './learning.mjs'
import {form,icon} from './ui.mjs'

export async function memberShell(c,p){
  if(c.onboarding||!c.private||!c.user||/^\/(demo|verify|search|forgot-password)(\/|$)/.test(c.path))return
  const {l,role}=c, flags=c.flags||await entrances(c.db,c.user,role)
  const unread=c.unread??await c.db.unreadCount(c.user)
  const active=c.path.startsWith('/admin/learning')?'/admin/learning':
    c.path==='/dashboard/certificates'?c.path:
    c.path==='/preferences'?'/account/profile':
    ['/login','/signup','/application/status'].includes(c.path)||/^\/(apply|workspace)\//.test(c.path)?'/dashboard':
    c.path.startsWith('/account/')?c.path:'/'+c.path.split('/')[1]
  const group=(name,rows)=>!rows.length?'':'<div class="rail-group"><strong>'+name+'</strong>'+rows.map(([url,label,symbol])=>
    '<a href="'+url+'" '+(active===url?'aria-current="page"':'')+'>'+icon(symbol,18)+label+(url==='/notifications'&&unread?'<span class="rail-count">'+unread+'</span>':'')+'</a>').join('')+'</div>'
  const work=[]
  if(flags.teaching)work.push(['/teaching',l('Teaching','শিক্ষক'),'users'])
  if(flags.business)work.push(['/business',l('Business','প্রতিষ্ঠান'),'building-2'])
  if(!['student','instructor'].includes(role))work.push(['/admin',l('Staff workspace','স্টাফ প্যানেল'),'briefcase-business'])
  if(flags.director)work.push(['/admin/learning',l('Learning admin','কোর্স পরিচালনা'),'layers'])
  c.member=true
  p.body=`<div class="member-shell"><aside class="member-sidebar">
  <button type="button" aria-expanded="false" aria-controls="rail" data-rail-toggle>${icon('menu')}${l('Workspace menu','পোর্টাল মেনু')}${icon('chevron-down')}</button>
  <div role="navigation" aria-label="Member" id="rail">
  ${group(l('Personal','ব্যক্তিগত'),[
    ['/dashboard',l('Overview','ড্যাশবোর্ড'),'layout-dashboard'],
    ['/student',l('My learning','আমার কোর্স'),'book-open'],
    ['/dashboard/certificates',l('Certificates','সনদ'),'graduation-cap'],
    ['/notifications',l('Notifications','বার্তা'),'mail']])}
  ${group(l('Workspaces','কর্মক্ষেত্র'),work)}
  ${group(l('Account','অ্যাকাউন্ট'),[
    ['/account/profile',l('Profile','প্রোফাইল'),'user-round'],
    ['/account/security',l('Security','নিরাপত্তা'),'lock-keyhole']])}
  ${form('logout','',l('Sign out','সাইন আউট'),'mini')}</div></aside>
  <div class="member-main">${p.body}</div></div>`
}
