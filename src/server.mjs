import {
  database,
  cfg,
  live,
  hash,
  check,
  HTTPError,
  flush,
  enabled,
  canSign,canRecover,
  canMail,
  practice,
  write,
} from './db.mjs'
import { requiresClaim } from './identity.mjs'
import { catalog, roleFor, base } from './catalog.mjs'
import { shelf, pathFor } from './course-ui.mjs'
import { publicView, knownPaths } from './public.mjs'
import { portal } from './portal.mjs'
import { reminders } from './reminders.mjs'
import { perform } from './actions.mjs'
import {memberShell} from './member-shell.mjs'
import { frame, page, section, button, empty, esc } from './ui.mjs'
import { advanceTour, tourStep } from './tour.mjs'
const migrations = new Map(
  Object.entries({
    ...Object.fromEntries(['student', 'instructor', 'business', 'admin'].map(role => ['/demo/' + role, '/tour/' + role])),
    '/instructor': '/teaching',
  '/business-customer': '/business',
  '/certificates': '/dashboard/certificates',
  '/about.html': '/about',
    '/contact.html': '/contact',
    '/privacy.html': '/privacy',
    '/terms.html': '/terms',
    '/donate.html': '/sponsor',
    '/donate': '/sponsor',
    '/research-lab': '/research',
    '/publications': '/research/publications',
    '/fellowships': '/programs',
    '/partner': '/partners',
    '/programmes': '/programs',
  }),
)
const oldPages = new Map([
  ['/index.html', '/'],
  ['/programs.html', '/programs'],
  ['/partner.html', '/partners'],
])
const privatePaths = [
  '/login',
  '/signup',
  '/notifications',
  '/account/profile',
  '/account/security',
  '/forgot-password',
  '/dashboard',
  '/preferences',
  '/admin',
  '/application/status',
  '/search',
]
export function paths(cat) {
  return [
    ...new Set([
      ...knownPaths,
      ...cat.tracks.map((t) => t.href),
      ...cat.items.map((t) => base(t.type) + '/' + t.slug),
    ]),
  ]
}
export function secure(res) {
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  )
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()',
  )
  res.setHeader('Cache-Control', 'private, no-store')
}
async function payload(req) {
  const limit = 128 * 1024
  check(
    req.headers['content-type']?.split(';')[0] === 'application/json' &&
      req.headers['x-ai4bd'] === '1',
    'Use an AI4BD form.',
    415,
  )
  const origin = req.headers.origin
  if (origin)
    check(
      origin === cfg.site ||
        origin === (live ? 'https://' : 'http://') + req.headers.host,
      'Reload the form on this site.',
      403,
    )
  check(
    !req.headers['sec-fetch-site'] ||
      req.headers['sec-fetch-site'] === 'same-origin',
    'Use the form on this site.',
    403,
  )
  check(
    !(Number(req.headers['content-length']) > limit),
    'Request too large.',
    413,
  )
  let value = req.body
  if (value === undefined) {
    let size = 0
    const chunks = []
    for await (const chunk of req) {
      size += chunk.length
      check(size <= limit, 'Request too large.', 413)
      chunks.push(chunk)
    }
    value = Buffer.concat(chunks).toString('utf8')
  }
  if (typeof value === 'string' || Buffer.isBuffer(value)) {
    try {
      value = JSON.parse(String(value))
    } catch {
      throw new HTTPError('Invalid request.', 400)
    }
  }
  check(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Buffer.byteLength(JSON.stringify(value)) <= limit,
    'Invalid request.',
  )
  for (const [key, v] of Object.entries(value))
    check(
      ['string', 'number'].includes(typeof v) ||
        (key === 'tracks' &&
          Array.isArray(v) &&
          v.every((t) => typeof t === 'string')),
      'Invalid form field.',
    )
  return value
}
export default async function handler(req, res) {
  secure(res)
  const send = (code, data, type = 'text/html') => {
    res.statusCode = code
    res.setHeader('Content-Type', type + '; charset=utf-8')
    res.end(req.method === 'HEAD' ? undefined : data)
  }
  const json = (code, value) =>
    send(code, JSON.stringify(value), 'application/json')
  let c = null
  try {
    const u = new URL(req.url, 'http://localhost')
    if (u.pathname === '/api/site' && u.searchParams.has('__route'))
      u.pathname = '/' + u.searchParams.get('__route').replace(/^\/+/, '')
    u.searchParams.delete('__route')
    // Hosting-only query parameters must stay out of page links and return URLs.
    for (const key of [...u.searchParams.keys()]) {
      if (key.startsWith('_vercel_') || key === 'x-vercel-protection-bypass')
        u.searchParams.delete(key)
    }
    const bn = /^\/bn(?:\/|$)/.test(u.pathname)
    const path =
      (bn ? u.pathname.slice(3) : u.pathname).replace(/\/+$/, '') || '/'
    const l = (a, b) => (bn ? b : a)
    if (req.method === 'POST')
      check(path === '/actions', 'Unknown action.', 404)
    else
      check(['GET', 'HEAD'].includes(req.method), 'Method not supported.', 405)
    if (migrations.has(path)) {
      res.writeHead(308, {
        Location: (bn ? '/bn' : '') + migrations.get(path) + u.search,
      })
      return res.end()
    }
    const indexed = cfg.index && cfg.site
    if (path === '/robots.txt')
      return send(
        200,
        indexed
          ? 'User-agent: *\nDisallow: /admin\nDisallow: /dashboard\nDisallow: /actions\nSitemap: ' +
              cfg.site +
              '/sitemap.xml\n'
          : 'User-agent: *\nDisallow: /\n',
        'text/plain',
      )
    // Readiness is independent of demo state. No identities, endpoints or keys.
    if (path === '/health/ready') {
      let connected = false
      if (enabled) {
        try {
          const { read } = await database()
          await read.get('settings', 'site')
          connected = true
        } catch { /* an unavailable database must fail readiness */ }
      }
      const ok = connected && canSign && !practice && !!cfg.admin && !!cfg.site
      return json(ok ? 200 : 503, {
        ok, storage: connected ? (practice ? 'local' : 'connected') : enabled ? 'unavailable' : 'missing',
        authentication: practice ? 'local' : canSign ? 'configured' : 'unavailable',
        passwordRecovery:canRecover?'configured':'unavailable',
        emailNotifications: canMail ? 'configured' : 'in-app',
      })
    }
    const { read: db } = await database()
    if (path === '/api/cron') {
      check(
        cfg.cron && req.headers.authorization === 'Bearer ' + cfg.cron,
        'Not authorised.',
        403,
      )
      const queued = await write(tx=>reminders(tx))
      const pending = (await db.list('mail'))
        .filter((m) => m.state === 'pending' && m.attempts < 5)
        .slice(-5)
      await Promise.all(pending.map((m) => flush(m.id)))
      return json(200, { queued, attempted: pending.length })
    }
    const session =
      req.headers.cookie?.match(/(?:^|;\s*)ai4bd=([a-f0-9]{64})(?:;|$)/)?.[1] ||
      ''
    const acc = session && (await db.get('session', hash(session)))
    let user = acc && acc.expires > Date.now() ? acc.owner : ''
    if(user && acc.unverified && await requiresClaim(db,user))user=''
    const ip = String(
      (process.env.VERCEL && req.headers['x-forwarded-for']) ||
        req.socket?.remoteAddress ||
        'local',
    )
      .split(',')[0]
      .trim()
    const onboarding=!!(user && acc.onboarding)
    if (req.method === 'POST') {
      const data = await payload(req)
      if(onboarding)check(['details','logout','logoutAll'].includes(data.action),'Complete your profile first.',403)
      if (data.action === 'tour') return json(200, advanceTour(data,req,res,live))
      const output = await perform(data, {
        onboarding,
        user,
        session,
        db,
        ip,
      })
      if ('cookie' in output) {
        res.setHeader(
          'Set-Cookie',
          'ai4bd=' +
            output.cookie +
            '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
            (output.cookie ? 604800 : 0) +
            (live ? '; Secure' : ''),
        )
        delete output.cookie
      }
      return json(200, output)
    }
    if(onboarding && !['/account/profile','/privacy','/terms'].includes(path)){
      res.writeHead(303,{Location:(bn?'/bn':'')+'/account/profile'})
      return res.end()
    }
    const [cat, role] = await Promise.all([catalog(db), roleFor(db, user)])
    if (path === '/sitemap.xml') {
      const urls = indexed
        ? [...paths(cat),...(await shelf(db)).map(x=>pathFor(x.id))]
            .filter((p) => !privatePaths.includes(p))
            .flatMap((p) => [p, '/bn' + p])
        : []
      return send(
        200,
        '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          urls
            .map((p) => '<url><loc>' + esc(cfg.site + p) + '</loc></url>')
            .join('') +
          '</urlset>',
        'application/xml',
      )
    }
    c = {
      bn,
      path,
      onboarding,
      tourStep: tourStep(req),
      params: u.searchParams,
      query: u.search,
      user,
      role,
      cat,
      db,
      l,
      private:
        path.startsWith('/tour/') ||
        privatePaths.includes(path) ||
        path.startsWith('/apply/') ||
        path.startsWith('/workspace/') ||
        oldPages.has(path),
    }
    if (oldPages.has(path)) {
      const p = page(
        'Page moved',
        section(
          '',
          empty(
            'Page moved',
            'Continue to the updated website.',
            button(oldPages.get(path), 'Continue'),
          ),
        ),
      )
      return send(
        200,
        frame(c, p).replace(
          '</head>',
          '<script defer src="/assets/legacy.js"></script></head>',
        ),
      )
    }
    const p = (await portal(c)) || (await publicView(c))
    check(p, 'This page could not be found.', 404)
    if (enabled && req.method === 'GET') {
      const event = cat.tracks.some((t) => t.href === path)
        ? 'program_view'
        : path === '/programs/compare'
          ? 'compare_open'
          : path.startsWith('/projects/')
            ? 'project_view'
            : ''
      if (event) await write((tx) => tx.count(event)).catch(() => {})
    }
    await memberShell(c,p)
    return send(p.status || 200, frame(c, p))
  } catch (err) {
    const status = err instanceof HTTPError ? err.status : 500
    if (status === 500)
      console.error(
        'Request failed',
        err.name,
        err.code || '',
        live ? '' : err.stack,
      )
    const message =
      status === 500
        ? 'We could not complete this request. Please try again later.'
        : err.message
    if (req.method === 'POST') return json(status, { ok: false, message })
    if (!c) return send(status, message, 'text/plain')
    const p = page(
      'Error ' + status,
      section('', empty(status===403&&c.user?c.l('Access required','অনুমতি প্রয়োজন'):String(status), message,
        c.user?button('/dashboard',c.l('Return to my dashboard','ড্যাশবোর্ডে ফিরুন')):button('/', 'Back to AI4BD'))),
    )
    return send(status, frame(c, { ...p, status }))
  }
}
