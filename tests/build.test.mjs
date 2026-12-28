import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { execFileSync, spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const dist = resolve(root, 'dist')
const read = (file) => readFileSync(resolve(root, file), 'utf8')
const main = (html) => html.split('<main id="main">')[1].split('</main>')[0]
let server, base
before(async () => {
  if (!existsSync(dist))
    execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root })
  const probe = createServer()
  probe.listen(0, '127.0.0.1')
  await once(probe, 'listening')
  const port = probe.address().port
  await new Promise((r) => probe.close(r))
  base = 'http://127.0.0.1:' + port
  server = spawn(process.execPath, ['scripts/serve.mjs'], {
    cwd: root,
    env: {
      ...process.env,
      PORT: String(port),
      NODE_ENV: 'production',
      DATABASE_URL: '',
      RESEND_API_KEY: '',
      MAIL_FROM: '',
      AI4BD_SITE_URL: base,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('Preview exited before startup')
    }),
  ])
})
after(() => {
  server?.kill()
})
async function get(path) {
  const r = await fetch(base + path)
  assert.equal(r.status, 200, path)
  return r.text()
}

test('Vercel serves assets from dist and renders pages via the site function', () => {
  const cfg = JSON.parse(read('vercel.json'))
  assert.equal(cfg.framework, null)
  assert.equal(cfg.buildCommand, 'npm run build')
  assert.equal(cfg.outputDirectory, 'dist')
  assert.ok(
    cfg.rewrites.some(
      (r) => r.source === '/' && r.destination.startsWith('/api/site'),
    ),
  )
  assert.ok(cfg.rewrites.some((r) => r.destination === '/api/site'))
  assert.ok(existsSync(resolve(root, 'api/site.js')))
  assert.deepEqual(readdirSync(dist), ['assets'])
  for (const file of readdirSync(dist, { recursive: true })) {
    assert.doesNotMatch(
      file,
      /(^|[\\/])(\.env.*|node_modules|docs|tests|\.git|src)([\\/]|$)/,
    )
  }
  for (const js of ['client', 'field', 'legacy', 'simulator']) {
    const file = 'assets/' + js + '.js'
    assert.equal(read('dist/' + file), read('public/' + file))
    execFileSync(process.execPath, ['--check', resolve(dist, file)])
  }
})

test('Both languages keep tracks and comparison in Accelerate, with two home divisions', async () => {
  for (const prefix of ['', '/bn']) {
    const home = main(await get(prefix + '/'))
    const programmes = main(await get(prefix + '/programs'))
    const lab = await get(prefix + '/research')
    assert.equal((home.match(/class="division d[01]"/g) || []).length, 2)
    assert.match(home, /<h3>AI4BD Accelerate<\/h3>/)
    assert.match(home, /<h3>AI4BD Research Lab<\/h3>/)
    assert.ok(
      home.includes('href="' + prefix + '/programs" class="division d0"'),
    )
    assert.ok(
      home.includes('href="' + prefix + '/research" class="division d1"'),
    )
    assert.doesNotMatch(
      home,
      /class="trackcard"|\/programs\/compare|track-\d\.svg/,
    )
    assert.equal((programmes.match(/class="trackcard"/g) || []).length, 3)
    for (const slug of ['ai-ml', 'ai-product', 'ai-marketing', 'compare'])
      assert.ok(
        programmes.includes('href="' + prefix + '/programs/' + slug + '"'),
        slug,
      )
    assert.match(lab, /<title>AI4BD Research Lab \| AI4BD<\/title>/)
    assert.match(main(lab), /<h1>AI4BD Research Lab<\/h1>/)
    for (const slug of ['research-fellowship', 'research-internship'])
      assert.ok(
        main(lab).includes('href="' + prefix + '/research/' + slug + '"'),
      )
    assert.match(
      main(await get(prefix + '/apply')),
      /<h2>AI4BD Research Lab<\/h2>/,
    )
  }
})

test('Server-rendered pages have metadata, unique IDs, functional links and forms', async () => {
  const pages = [
    '/',
    '/about',
    '/contact',
    '/sponsor',
    '/events',
    '/signup',
    '/login',
    '/portals',
    '/tour/student',
    '/partners',
    '/privacy',
    '/programs',
    '/terms',
    '/research',
    '/research/publications',
    '/apply',
  ]
  const targets = new Set()
  for (const path of pages) {
    const html = await get(path)
    assert.equal((html.match(/<h1\b/g) || []).length, 1, path)
    assert.match(html, /<title>[^<]+\| AI4BD<\/title>/)
    assert.match(html, /<meta name="description" content="[^"]+"/)
    assert.match(html, /<meta name="viewport"/)
    assert.doesNotMatch(html.normalize('NFC'), /demo|ডেমো/iu, path)
    assert.doesNotMatch(html, /\{\{[A-Z]+\}\}|data-legacy-impact/)
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
    assert.equal(ids.length, new Set(ids).size, path)
    for (const [form] of html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/g)) {
      if (form.includes('class="post ')) {
        assert.match(form, /method="post" action="\/actions"/)
        assert.match(form, /type="submit"/)
      } else assert.match(form, /class="filter"/)
    }
    for (const [, value] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const url = new URL(value.replaceAll('&amp;', '&'), base + path)
      if (url.origin !== base) continue
      if (url.hash && url.pathname === path)
        assert.ok(ids.includes(url.hash.slice(1)), value)
      targets.add(url.pathname + url.hash)
    }
  }
  for (const target of targets) {
    const url = new URL(target, base)
    const r = await fetch(url)
    assert.equal(r.status, 200, target)
    if (url.hash)
      assert.ok(
        (await r.text()).includes('id="' + url.hash.slice(1) + '"'),
        target,
      )
    else await r.arrayBuffer()
  }
})

test('Legacy entries, public assets, robots, HEAD and error responses still work', async () => {
  for (const path of [
    'index',
    'about',
    'contact',
    'donate',
    'partner',
    'privacy',
    'programs',
    'terms',
  ])
    await get('/' + path + '.html')
  assert.match(await get('/robots.txt'), /User-agent:/)
  const js = await fetch(base + '/assets/client.js')
  assert.equal(js.status, 200)
  assert.match(js.headers.get('content-type'), /javascript/)
  assert.equal(js.headers.get('x-content-type-options'), 'nosniff')
  const missing = await fetch(base + '/unknown/deep/path')
  assert.equal(missing.status, 404)
  assert.match(await missing.text(), /This page could not be found/)
  assert.equal((await fetch(base + '/.env.example')).status, 404)
  assert.equal(
    (await fetch(base, { method: 'POST', body: 'test' })).status,
    404,
  )
  assert.equal((await fetch(base, { method: 'PATCH' })).status, 405)
  const head = await fetch(base, { method: 'HEAD' })
  assert.equal(head.status, 200)
  assert.equal(await head.text(), '')
})
