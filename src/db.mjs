import { existsSync, mkdirSync } from 'node:fs'
import { randomBytes, createHash, randomInt } from 'node:crypto'
import { resolve, dirname } from 'node:path'
import { workspaceSchema, workspaceRepository, inferSql } from './workspace-store.mjs'
const e = process.env
if (
  !e.VERCEL &&
  !e.AI4BD_HOSTED &&
  e.NODE_ENV !== 'production' &&
  e.NODE_ENV !== 'test' &&
  existsSync('.env.local')
)
  process.loadEnvFile('.env.local')
export const live = Boolean(
  e.VERCEL || e.AI4BD_HOSTED || e.NODE_ENV === 'production',
)
// Explicitly empty test URLs keep test suites isolated from host credentials.
const fallbackUrl = e.DATABASE_URL === '' && !e.VERCEL ? '' :
  (e.POSTGRES_URL || e.DATABASE_URL_UNPOOLED || e.POSTGRES_URL_NON_POOLING || '')
const connectionString = (e.DATABASE_URL || fallbackUrl).trim()
const dbAddress = URL.canParse(connectionString) ? new URL(connectionString) : null
const validPg = dbAddress && ['postgres:', 'postgresql:'].includes(dbAddress.protocol) && dbAddress.hostname
const localDb = !connectionString ||
  ['localhost', '127.0.0.1', '[::1]'].includes(dbAddress?.hostname)
export const practice = !live && localDb
export const cfg = {
  url: validPg ? connectionString : '',
  site: (e.AI4BD_SITE_URL || '').replace(/\/$/, ''),
  email: e.AI4BD_CONTACT_EMAIL || 'info@ai4bd.org',
  admin: (e.ADMIN_EMAIL || (practice ? 'admin@example.test' : ''))
    .trim()
    .toLowerCase(),
  index: e.AI4BD_ENABLE_INDEXING === 'true' && e.VERCEL_ENV !== 'preview',
  demo: practice && e.DEMO_DATA !== 'false',
  file: resolve(e.DB_FILE || '.data/ai4bd.db'),
  donate: e.AI4BD_DONATION_URL || '',
  cron: e.CRON_SECRET,
}
export const enabled = Boolean(cfg.url) || practice
export const canMail = Boolean(e.RESEND_API_KEY && e.MAIL_FROM)
function validHttps(address) {
  if (!URL.canParse(address)) return false
  const u = new URL(address)
  return u.protocol === 'https:' && !u.username && !u.password && !u.search && !u.hash
}
export const neonLogin = !practice && !canMail && validHttps(e.NEON_AUTH_BASE_URL) && validHttps(cfg.site)
export const canSign = enabled
export const canRecover = enabled && (practice || canMail || neonLogin)
export const token = (n = 24) => randomBytes(n).toString('hex')
export const hash = (v) => createHash('sha256').update(v).digest('hex')
export const ref = (prefix) => prefix + '-' + token(6).toUpperCase()
export const otp = () => String(randomInt(10000000, 100000000))
export class HTTPError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}
export function check(condition, message, status = 400) {
  if (!condition) throw new HTTPError(message, status)
}
const schema = [
  'CREATE TABLE IF NOT EXISTS ai4bd_records (kind TEXT NOT NULL,id TEXT NOT NULL,owner TEXT NOT NULL,body TEXT NOT NULL,changed BIGINT NOT NULL,PRIMARY KEY(kind,id))',
  'CREATE INDEX IF NOT EXISTS ai4bd_owner ON ai4bd_records (kind,owner,changed)',
  'CREATE INDEX IF NOT EXISTS ai4bd_changed ON ai4bd_records (kind,changed)',
]
function repository(run) {
  const unpack = (r) =>
    r
      ? {
          ...JSON.parse(r.body),
          id: r.id,
          owner: r.owner,
          changed: Number(r.changed),
        }
      : null
  return {
    ...workspaceRepository(run, cfg),
    async get(kind, id) {
      return unpack(
        (
          await run('SELECT * FROM ai4bd_records WHERE kind=? AND id=?', [
            kind,
            id,
          ])
        )[0],
      )
    },
    async list(kind, owner, limit = 100000) {
      return (
        await run(
          'SELECT * FROM ai4bd_records WHERE kind=?' +
            (owner === undefined ? '' : ' AND owner=?') +
            ' ORDER BY changed DESC,id LIMIT ' +
            Number(limit),
          owner === undefined ? [kind] : [kind, owner],
        )
      ).map(unpack)
    },
    async seatsUsed(cid) {
      const prop = key => cfg.url ? "(body::jsonb ->> '"+key+"')" : "json_extract(body,'$."+key+"')"
      const [r]=await run(`SELECT count(*) AS total FROM ai4bd_records WHERE kind='enrol'
        AND ${prop('cid')}=? AND COALESCE(CAST(${prop('removed')} AS TEXT),'false') NOT IN ('true','1')`, [cid])
      return Number(r.total)
    },
    async assignedAddress(email) {
      // A staff assignment, team or invitation belongs to the mailbox owner.
      const prop=key=>cfg.url?`(body::jsonb ->> '${key}')`:`json_extract(body,'$.${key}')`
      return !!(await run(`SELECT 1 FROM ai4bd_records WHERE
        (kind='role' AND id=? AND ${prop('role')}<>'student') OR
        (kind='company' AND owner=?) OR (kind='course' AND ${prop('instructor')}=?) OR
        (kind='seat' AND ${prop('email')}=? AND ${prop('status')}='Invited') LIMIT 1`,
        [email,email,email,email]))[0]
    },
    async hasMemberHistory(email) {
      return !!(await run(`SELECT 1 FROM ai4bd_records WHERE owner=? AND kind IN
        ('profile','application','contact','booking','ticket','enrol','mail','session') LIMIT 1`,[email]))[0]
    },
    async unreadCount(owner) {
      // Match the latest 100 items shown by /notifications. No message bodies in the rail.
      const [row]=await run(`SELECT COUNT(*) AS total FROM
        (SELECT id FROM ai4bd_records WHERE kind='mail' AND owner=? ORDER BY changed DESC,id LIMIT 100) AS inbox
        WHERE NOT EXISTS (SELECT 1 FROM ai4bd_records AS seen
          WHERE seen.kind='readNotice' AND seen.id=inbox.id AND seen.owner=?)`,[owner,owner])
      return Number(row.total)
    },
    async set(kind, id, data, owner = data.owner || '') {
      const { id: ignore, owner: skip, changed: time, ...fields } = data
      await run(
        'INSERT INTO ai4bd_records (kind,id,owner,body,changed) VALUES (?,?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET owner=excluded.owner,body=excluded.body,changed=excluded.changed',
        [kind, id, owner, JSON.stringify(fields), Date.now()],
      )
    },
    async del(kind, id) {
      await run('DELETE FROM ai4bd_records WHERE kind=? AND id=?', [kind, id])
    },
    async count(event) {
      const day = new Date().toISOString().slice(0, 10),
        r = (await this.get('counts', day)) || {}
      r[event] = (r[event] || 0) + 1
      await this.set('counts', day, r)
    },
    async cleanup() {
      for (const [kind, period] of [
        ['otp', 600000],
        ['quota', 86400000],
        ['session', 604800000],
      ])
        await run('DELETE FROM ai4bd_records WHERE kind=? AND changed<?', [
          kind,
          Date.now() - period,
        ])
    },
    async log(who, event, id) {
      return this.set('audit', token(12), { event, target: id }, who)
    },
  }
}
let ready, connection
async function init() {
  if (!enabled)
    return {
      read: repository(async () => []),
      transaction: () => {
        throw new HTTPError(
          'Storage is not configured. Please contact AI4BD.',
          503,
        )
      },
    }
  if (cfg.url) {
    const pg = (await import('postgres')).default
    const sql = pg(cfg.url, {
      max: 3,
      prepare: false,
      idle_timeout: 15,
      connect_timeout: 10,
      onnotice: () => {},
      ...(localDb ? {} : { ssl: { rejectUnauthorized: true } }),
    })
    connection = sql
    const run =
      (q) =>
      (text, args = []) => {
        let i = 0
        return q.unsafe(
          text.replace(/\?/g, () => '$' + ++i),
          args,
        )
      }
    try {
      await sql.begin(async (q) => {
        await q.unsafe('SELECT pg_advisory_xact_lock(4563490)')
        for (const stmt of schema) await q.unsafe(stmt)
        const [installed] = await q.unsafe("SELECT to_regclass('ai4bd_workspace_directory') AS directory")
        if (!installed.directory)
          for (const stmt of workspaceSchema(true)) await q.unsafe(stmt)
        await run(q)(inferSql(true), [cfg.admin])
      })
    } catch (error) {
      await sql.end({timeout:1}).catch(() => {})
      throw error
    }
    return {
      read: repository(run(sql)),
      transaction: (fn) =>
        sql.begin(async (q) => {
          // Serialize placement and booking decisions across serverless instances.
          await q.unsafe('SELECT pg_advisory_xact_lock(4563490)')
          return fn(repository(run(q)))
        }),
    }
  }
  const { DatabaseSync } = await import('node:sqlite')
  mkdirSync(dirname(cfg.file), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(cfg.file)
  connection = db
  db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;')
  schema.forEach((s) => db.exec(s))
  workspaceSchema(false).forEach(s => db.exec(s))
  db.prepare(inferSql(false)).run(cfg.admin)
  const repo = repository(async (sql, args = []) =>
    db.prepare(sql).all(...args),
  )
  let tail = Promise.resolve()
  const transaction = (fn) => {
    const p = tail.then(async () => {
      db.exec('BEGIN IMMEDIATE')
      try {
        const x = await fn(repo)
        db.exec('COMMIT')
        return x
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    })
    tail = p.catch(() => {})
    return p
  }
  return {
    read: new Proxy(repo, {
      get:
        (t, k) =>
        (...a) =>
          tail.then(() => t[k](...a)),
    }),
    transaction,
  }
}
export async function database() {
  return (ready ??= init().catch((e) => {
    ready = null
    throw e
  }))
}
export async function close() {
  if (cfg.url) await connection?.end({ timeout: 1 })
  else connection?.close()
  ready = null
}
export const write = async (fn) => (await database()).transaction(fn)
export async function deliver(to, subject, text, key) {
  if (!canMail) {
    check(practice, 'Email delivery unavailable.', 503)
    return 'local'
  }
  let ok = false
  try {
    ok = (
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        signal: AbortSignal.timeout(8500),
        headers: {
          Authorization: 'Bearer ' + e.RESEND_API_KEY,
          'Content-Type': 'application/json',
          'Idempotency-Key': key,
        },
        body: JSON.stringify({ from: e.MAIL_FROM, to: [to], subject, text }),
      })
    ).ok
  } catch {}
  check(ok, 'Email could not be sent. Try again later.', 503)
  return 'sent'
}
export async function notify(db, email, subject, body) {
  const id = token(16)
  await db.set(
    'mail',
    id,
    { subject, body, created: Date.now(), state: 'pending', attempts: 0 },
    email,
  )
  return id
}
export async function flush(id) {
  const m = await (await database()).read.get('mail', id)
  if (!m || m.state !== 'pending') return
  let state
  try {
    state = await deliver(m.owner, m.subject, m.body, id)
  } catch {
    state = 'pending'
  }
  await write(async (db) => {
    const r = await db.get('mail', id)
    if (r?.state === 'pending')
      await db.set('mail', id, { ...r, state, attempts: r.attempts + 1 })
  })
}
