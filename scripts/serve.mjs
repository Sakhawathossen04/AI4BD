import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import handler, { secure } from '../src/server.mjs'
import { cfg, enabled, close, practice, write } from '../src/db.mjs'
import { installPilot } from '../src/marketing-course.mjs'
if (practice && !cfg.url && process.env.NODE_ENV !== 'test') await write(installPilot)
const types = {
  js: 'text/javascript',
  css: 'text/css',
  woff2: 'font/woff2',
  jpg: 'image/jpeg',
  svg: 'image/svg+xml',
  txt: 'text/plain',
}
const port = Number(process.env.PORT || 3000)
const server = createServer(async (req, res) => {
  secure(res)
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')) {
    res.writeHead(403)
    return res.end('Use localhost.')
  }
  const path = req.url.split('?')[0]
  if (!path.startsWith('/assets/')) return handler(req, res)
  if (
    /^\/assets\/(?:images\/|fonts\/)?[a-zA-Z0-9-]+\.(js|css|woff2|jpg|svg|txt)$/.test(
      path,
    )
  ) {
    try {
      const data = await readFile(new URL('../public' + path, import.meta.url))
      res.writeHead(200, {
        'Content-Type': types[path.split('.').pop()],
        'Cache-Control': 'no-cache',
      })
      return res.end(data)
    } catch {}
  }
  res.writeHead(404)
  res.end()
})
server.listen(port, '127.0.0.1', () =>
  console.log(
    'AI4BD at http://localhost:' +
      port +
      ' | ' +
      (cfg.url ? 'PostgreSQL' : enabled ? 'Local SQLite' : 'Public preview') +
      (cfg.demo ? ' | practice intakes enabled' : ''),
  ),
)
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () =>
    server.close(async () => {
      await close()
      process.exit(0)
    }),
  )
