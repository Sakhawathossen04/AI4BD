import { pathToFileURL } from 'node:url'

export const origin = 'https://ai4bd.vercel.app'
export async function checkSite(request = fetch) {
  const read = path => request(origin + path, {
    redirect:'error', cache:'no-store', signal:AbortSignal.timeout(20000)
  })
  const health = await read('/health/ready')
  const state = await health.json()
  console.log('Storage:', state.storage, '| Authentication:', state.authentication,
    '| Notifications:', state.emailNotifications)
  const results = await Promise.all(['/signup','/login','/student','/teaching','/business','/admin'].map(async path=>{
    const r=await read(path)
    const html=await r.text()
    const ok=r.ok && html.includes('data-action="code"') && html.includes('data-action="verify"')
      && !html.includes('Local practice mode') && !html.includes('Local verification code')
    console.log(path,ok?'Form available':'Unavailable')
    return ok
  }))
  return health.ok && state.ok === true && state.storage==='connected' &&
    state.authentication==='configured' && results.every(Boolean)
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    if (!await checkSite()) process.exitCode=1
    else console.log('Configuration and forms are ready. Verify delivery by signing in with your own email.')
  } catch {
    console.error('Could not read the production readiness report. Check the deployment and network.')
    process.exitCode=1
  }
}
