import { database, enabled, close, cfg } from '../src/db.mjs'
if (!enabled)
  throw new Error('Set DATABASE_URL before initialising hosted storage.')
const { read } = await database()
await read.get('settings', 'site')
console.log('AI4BD database ready', cfg.url ? '(PostgreSQL)' : '(local SQLite)')
await close()
