# AI4BD workspace registrations

Use [Create an account](https://ai4bd.vercel.app/signup) to register. A direct visit starts with no selection. A visitor who has already picked a workspace on the sign-in screen can keep or change that choice. Both the form and the server require exactly one supported value.

## Viewing registrations

Sign in as the configured administrator and open [Staff workspace → Workspace accounts](https://ai4bd.vercel.app/admin?tab=workspaces). All four totals are visible at once. Select any total to filter, or choose All accounts to reset. Search by name, username or email. Each page shows up to 25 accounts with the most recent registrations first. Totals include inferred records and stay independent of search.

| Registration | Submitted value | PostgreSQL storage | Assignment |
|---|---|---|---|
| Student | `student` | `ai4bd_signups_student` | Personal learning is available on registration. |
| Instructor | `instructor` | `ai4bd_signups_instructor` | Set the instructor permission or assign a specific course. |
| Business customer | `business` | `ai4bd_signups_business` | Assign an active organisation through Learning admin → Organisations. |
| Admin | `admin` | `ai4bd_signups_admin` | The owner is configured by the server. Staff have only their assigned permissions. |

Only an administrator can see the full directory in the app. A member choosing a restricted workspace gets a personal dashboard until access is assigned. Verify the person's identity and business need independently before assigning any role. A reserved address uses Forgot password to claim the existing invitation. An unverified address receiving an assignment must prove mailbox ownership through recovery. No codes are sent for ordinary registration.

## Backend queries

The four physical PostgreSQL partitions share a parent table called `ai4bd_workspace_signups`. Every row stores a reference to an existing account, a workspace, its source and a timestamp. The application serialises creation and writes the account, profile, credential, workspace and session in the same transaction. Use the application registration endpoint for writes. PostgreSQL enforces the key within each partition. The application enforces one selection across partitions.

The combined read view `ai4bd_workspace_directory` joins current profile fields on the account key. Password hashes, session tokens, OTPs, private contact numbers and homework are outside this view. It uses the caller's privileges. Use a database role already authorised to read these records. Prefer the admin screen for operational review. Avoid exporting personal information to logs.

```sql
-- Four counts, including empty groups
SELECT w.workspace, count(s.account_id) AS accounts
FROM (VALUES ('student'),('instructor'),('business'),('admin')) w(workspace)
LEFT JOIN ai4bd_workspace_signups s ON s.workspace = w.workspace
GROUP BY w.workspace
ORDER BY w.workspace;

-- Review the most recent 25 instructor choices
SELECT full_name, email, username, country, source, staff_role,
       to_timestamp(recorded_ms / 1000.0) AS recorded_at
FROM ai4bd_workspace_directory
WHERE workspace = 'instructor'
ORDER BY recorded_ms DESC, account_id
LIMIT 25;

-- Should return zero rows
SELECT a.id FROM ai4bd_records a
LEFT JOIN ai4bd_workspace_signups s ON s.account_id = a.id
WHERE a.kind = 'account'
GROUP BY a.id HAVING count(s.account_id) <> 1;
```

The source `signup` means a member chose the workspace. `inferred` marks an older or invited account with no explicit selection. The first available match wins in this order — staff, instructor, active company owner, student. The recorded time for older accounts uses account creation when available and the previous record timestamp otherwise. Password recovery, changes in permission and subsequent logins preserve a recorded selection. Check live access separately. The server's primary administrator can have a blank database staff role.

## Deployment and checks

The application initialises PostgreSQL 15+ through `src/db.mjs` and `src/workspace-store.mjs`. On first use it creates missing schema objects and fills unclassified records under the existing transaction lock. Local SQLite exposes the same directory and four read views. No second identity store is needed. The migration preserves existing account data. A code rollback may retain the added tables.

Run `npm run build`, `npm test` and `npm run check:live`. The workspace tests cover bilingual forms, missing and invalid choices, collisions, role isolation, assignment, search, concurrency, rollback and legacy records. Use disposable accounts in an isolated database for write tests.
