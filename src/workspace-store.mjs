import { workspaces, isWorkspace } from './workspaces.mjs'

// Postgres routes each registration to a physical partition. SQLite uses one
// primary key and exposes the same four read interfaces for local development.
const keys = workspaces.map(w => w.key)
const signups = 'ai4bd_workspace_signups'
const directory = 'ai4bd_workspace_directory'
const prop = (pg, row, key) => pg
  ? `(${row}.body::jsonb ->> '${key}')`
  : `json_extract(${row}.body,'$.${key}')`

export function workspaceSchema(pg) {
  const attr = (row, key) => prop(pg, row, key)
  return [
    `CREATE TABLE IF NOT EXISTS ${signups} (
      account_id TEXT NOT NULL,
      account_kind TEXT NOT NULL DEFAULT 'account' CHECK (account_kind='account'),
      workspace TEXT NOT NULL CHECK (workspace IN ('${keys.join("','")}')),
      source TEXT NOT NULL CHECK (source IN ('signup','inferred')),
      recorded_ms BIGINT NOT NULL,
      PRIMARY KEY(account_id${pg ? ',workspace' : ''}),
      FOREIGN KEY(account_kind,account_id) REFERENCES ai4bd_records(kind,id) ON DELETE CASCADE
    )${pg ? ' PARTITION BY LIST (workspace)' : ''}`,
    ...keys.map(key => pg
      ? `CREATE TABLE IF NOT EXISTS ai4bd_signups_${key} PARTITION OF ${signups} FOR VALUES IN ('${key}')`
      : `CREATE VIEW IF NOT EXISTS ai4bd_signups_${key} AS SELECT * FROM ${signups} WHERE workspace='${key}'`),
    `CREATE INDEX IF NOT EXISTS ai4bd_signup_time ON ${signups} (recorded_ms DESC, account_id)`,
    `CREATE VIEW ${pg ? '' : 'IF NOT EXISTS '}${directory}${pg ? ' WITH (security_invoker=true)' : ''} AS
      SELECT s.account_id, s.workspace, s.source, s.recorded_ms, a.owner AS email,
        ${attr('a','username')} AS username, ${attr('p','name')} AS full_name,
        ${attr('c','country')} AS country, ${attr('a','verifiedAt')} AS verified_ms,
        ${attr('a','lastLogin')} AS last_login_ms, ${attr('r','role')} AS staff_role,
        ${hasCourse(pg)} AS has_course, ${hasCompany(pg)} AS has_company
      FROM ${signups} s JOIN ai4bd_records a ON a.kind='account' AND a.id=s.account_id
      LEFT JOIN ai4bd_records p ON p.kind='profile' AND p.id=s.account_id
      LEFT JOIN ai4bd_records c ON c.kind='contact' AND c.id=s.account_id
      LEFT JOIN ai4bd_records r ON r.kind='role' AND r.id=a.owner`,
    ...(pg ? [`REVOKE ALL ON ${[signups,directory,...keys.map(k=>'ai4bd_signups_'+k)].join(', ')} FROM PUBLIC`] : []),
  ]
}
const hasCourse = pg => `EXISTS (SELECT 1 FROM ai4bd_records t
  WHERE t.kind='course' AND ${prop(pg,'t','instructor')}=a.owner)`
const hasCompany = pg => `EXISTS (SELECT 1 FROM ai4bd_records o
  WHERE o.kind='company' AND o.owner=a.owner
    AND COALESCE(CAST(${prop(pg,'o','disabled')} AS TEXT),'false') NOT IN ('true','1'))`

// Run under the app's existing transaction lock. Only classify accounts
// missing a choice, including accounts provisioned via invitation recovery.
export function inferSql(pg, single = false) {
  const role = prop(pg, 'r', 'role')
  return `INSERT INTO ${signups}(account_id,workspace,source,recorded_ms)
    SELECT a.id, CASE
      WHEN a.owner=? OR ${role} IN ('admin','director','mentor','reviewer','editor','partner') THEN 'admin'
      WHEN ${role}='instructor' OR ${hasCourse(pg)} THEN 'instructor'
      WHEN ${hasCompany(pg)} THEN 'business'
      ELSE 'student' END, 'inferred', COALESCE(CAST(${prop(pg,'a','createdAt')} AS BIGINT),a.changed)
    FROM ai4bd_records a LEFT JOIN ai4bd_records r ON r.kind='role' AND r.id=a.owner
    WHERE a.kind='account' ${single ? 'AND a.id=?' : ''}
      AND NOT EXISTS (SELECT 1 FROM ${signups} s WHERE s.account_id=a.id)`
}

export function workspaceRepository(run, cfg) {
  // Store only the account key and registration facts. Profile edits are
  // reflected by the directory without replicating credentials or contacts.
  return {
    async recordSignup(id, workspace) {
      if (!isWorkspace(workspace)) throw new Error('Unknown registration workspace')
      const result = await run(`INSERT INTO ${signups}(account_id,workspace,source,recorded_ms)
        SELECT ?,?,'signup',? WHERE NOT EXISTS (SELECT 1 FROM ${signups} WHERE account_id=?)
        RETURNING account_id`, [id,workspace,Date.now(),id])
      if (!result.length) throw new Error('Workspace registration already exists')
    },
    async inferSignup(id) {
      await run(inferSql(!!cfg.url, true), [cfg.admin,id])
    },
    async signupWorkspace(id) {
      const [row] = await run(`SELECT workspace,source FROM ${signups} WHERE account_id=?`,[id])
      return row || null
    },
    async workspaceDirectory(workspace, search, page) {
      const args = [], filters = []
      if (workspace) {
        filters.push('workspace=?')
        args.push(workspace)
      }
      if (search) {
        filters.push(`lower(email || ' ' || coalesce(full_name,'') || ' ' || coalesce(username,'')) LIKE lower(?) ESCAPE '!'`)
        args.push('%' + search.replace(/[!%_]/g,'!$&') + '%')
      }
      const where = filters.length ? ' WHERE '+filters.join(' AND ') : ''
      const size = 25
      const [counts, rows] = await Promise.all([
        run(`SELECT workspace,count(*) AS total FROM ${signups} GROUP BY workspace`),
        run(`SELECT * FROM ${directory}${where} ORDER BY recorded_ms DESC,account_id
          LIMIT ? OFFSET ?`,[...args,size+1,(page-1)*size]),
      ])
      const totals = Object.fromEntries(counts.map(r=>[r.workspace,Number(r.total)]))
      return {totals, rows:rows.slice(0,size), hasMore:rows.length>size}
    },
  }
}
