# AI4BD --· Accelerate and AI4BD Research Labb..

[Short course guide and pilot metrics](docs/COURSES_BN.md)

[Neon setup and live checks in Bangla](NEON_BN.md) · Run `npm run check:live` to check configuration and form rendering.

**Version 3.0** adds admission-linked learning, free enrolment, instructor and business workspaces, and completion certificates. [Portal guide in Bangla](PORTALS_BN.md) · [Operations](docs/PORTALS.md). For a disposable, populated walkthrough run `npm run demo` with Node 24.

[বাংলা রান গাইড](START_HERE_BN.md) · [Migration](docs/MIGRATION.md) · [Test guide](docs/QA.md) · [Assets](docs/ASSETS.md)

Server-rendered, multi-page website for AI education, careers and supervised research. The public catalogue, application service, staff workspace and project reviews share one Node.js application. A local SQLite database supports rehearsal. The Vercel entry point uses PostgreSQL and a verified email sender.

## Local development

Install Node.js 24.x and run these commands from the project root.

```bash
npm ci
npm run dev
```

Open [the homepage](http://localhost:3000), [AI4BD Research Lab](http://localhost:3000/research), [applications](http://localhost:3000/apply) or [staff](http://localhost:3000/admin). Use separate browser profiles for `fellow@example.test` and `admin@example.test`. Use npm run demo for seeded accounts. Only the local recovery form displays a development code. Use fictional data. Never expose the local development process or a practice database to the public.

| Script | Result |
|---|---|
| `npm run dev` | Watches server modules. Refresh the browser after changing assets. |
| `npm start` or `npm run preview` | Starts the loopback server on port 3000 or the configured `PORT`. |
| `npm run db:init` | Creates the table and indexes if needed and checks access. The app also initialises on first request. |
| `npm run build` | Checks syntax and assets, then refreshes the generated `dist` directory. |
| `npm test` | Uses isolated fixtures to exercise HTTP and persistence. The default run ignores your configured database. |

## Architecture

| Location | Responsibility |
|---|---|
| `api/site.js`, `src/server.mjs` | Hosting entry, request routing, session lookup, API boundaries, robots, sitemap, URL migration and error pages. |
| `src/catalog.mjs`, `src/public.mjs` | Content seeds, admissions states, public routes, search, filters and bilingual content. |
| `src/ui.mjs`, `public/assets` | HTML components, local fonts, photographs, chart assets, procedural hero visual and browser behaviour. |
| `src/portal.mjs` | Sign-in, applications, decisions, account controls and private milestone review. |
| `src/staff.mjs` | Permissions-aware editorial screens, programme operations, enquiries, bookings, reporting and mail retries. |
| `src/actions.mjs` | Validation, authorisation, state transitions, reservations and transactional notification queue. |
| `src/db.mjs` | Parameterised access to SQLite or PostgreSQL, initialisation, quotas, audit records and Resend delivery. |
| `tests` | Node integration tests and an optional isolated Playwright walkthrough. |

The pages are individual requests with their own URLs. JavaScript enhances navigation, renders the animated illustration, submits forms, controls the simulator and saves drafts. The single JSON endpoint `POST /actions` requires a same-origin form with `X-AI4BD: 1`. Browser sessions use opaque HTTP-only cookies for seven days. Only recovery uses codes. A reset code is single-use and limited to five failed attempts. Review notes and applicant-facing messages are separate.

## Deploying on Vercel

For managed email recovery without a Resend sender, set `DATABASE_URL`, `AI4BD_SITE_URL`, `ADMIN_EMAIL` and `NEON_AUTH_BASE_URL`. Use the branch's full Neon Auth URL including the database and auth path. Enable email code authentication and register the exact HTTPS site origin in Neon. This option uses a six-digit code. When both Resend variables are present the existing eight-digit delivery flow takes priority. General notifications, reminders and invitation emails still require a verified Resend sender. Without it, recipients can see invitations and feedback after signing in and mail stays queued.

1. Put the contents of the project folder in your branch. Keep the function, public assets and package manifest at the same project root. Select Node.js 24.x. Keep the install, build and output settings in `vercel.json`. Deploy the complete source tree. The generated directory contains only static assets.
2. Configure a private PostgreSQL URL for each environment. Use an isolated database for preview. The database user needs access to create `ai4bd_records` and its indexes. Use a provider with trusted TLS for remote connections. The implementation uses a small connection pool, disabled prepared statements and a short transaction-scoped advisory lock to prevent duplicate placements and reservations.
3. Set `ADMIN_EMAIL` and either enable Neon Auth as above or use `RESEND_API_KEY` and `MAIL_FROM` with a verified sender. Set `AI4BD_SITE_URL` and `AI4BD_CONTACT_EMAIL`. See `.env.example` for the full list. Never commit real keys. Disable client-side secrets and avoid sharing production credentials with previews.
4. Before opening applications, test the production email path using an address you control. Verify the staff login, issue a test call on preview, then test a submission, decision, withdrawal and event. Create real calls on production through Intakes. The hosted function suppresses practice records and never returns development codes. Without storage the website offers a public preview. Password sign-in uses PostgreSQL. Email delivery is required for recovery.
5. Check organisation details, contact address, fee and compute commitments, image permissions, claims, deletion process, retention and privacy text before publication. Enable `AI4BD_ENABLE_INDEXING=true` only when ready. Preview deployments stay excluded.
6. Keep database backups and test restoration. The contact address receives data access or correction requests. Record removal, retention and account changes require an operator process. A redeploy does not erase data.

The optional `AI4BD_DONATION_URL` links to a hosted payment service. Sponsorship enquiries never create a payment record. Notifications are queued with a reference and attempted after commit. Staff can retry pending mail from Access & mail. An optional external scheduler can request `GET /api/cron` using a bearer token equal to `CRON_SECRET`. It queues reminders during the last 48 hours before a course target date and retries at most five pending messages per call, up to five automatic attempts per message. No scheduler runs by default.

## Access and content

| Role | Access |
|---|---|
| Student | Own drafts, submissions, decisions, bookings, correspondence, email preferences and permitted workspaces. |
| Instructor | Prepare private training drafts. Teach, mark and email only specifically assigned courses. |
| Business customer | Manage seats, consenting participants and exports only for companies assigned to the verified email. |
| Reviewer | Assigned applications and the reviewer’s own private notes. |
| Mentor | Assigned enrolled fellows, feedback, revision and approval of submitted work. |
| Editor | Programme descriptions, questions, announcements, drafts, published content and revision restoration. |
| Partner | Internal partnerships team. Only hiring, sponsorship and partnership requests and opted-in professional profiles. |
| Director | Programme management, applications, publications, assignments, enquiries, bookings and reporting. |
| Admin | All staff functions plus team roles, outbox and audit history. The principal is configured through the environment. |

Programme and research content support Bangla fields. Some operational screens and editorial copy use English. Directory photos are illustrative. Add new approved photos under `public/assets/images` and register their base names in `photos` in `src/catalog.mjs`. Use HTTPS links for portfolios, reports, papers, datasets and repositories. Grant the intended reviewers access in the source service. File hosting, external marketing campaigns, payment reconciliation and third-party job feeds are outside this package.

The database stores versioned records for drafts and milestones with keys for type, ID, owner and change time. Administrative lists and reporting use bounded in-memory filtering. This suits an initial cohort programme. Before large-volume admissions, benchmark the workload, move filters and aggregates to indexed database queries, and introduce pagination for staff lists. See the QA guide for validation boundaries.


## Password accounts

Choose one workspace on /signup. Student, Instructor, Business customer and Admin registrations are grouped in the [workspace directory](docs/WORKSPACES.md). Only the configured administrator can browse all groups at /admin?tab=workspaces. Existing assignments control access.

At /signup enter your name, email, international phone number, country and a password of at least 15 characters. A username is optional. The server hashes the password with salted scrypt and starts a session. New accounts begin with student access and an unverified email. Use /account/profile to add or change your username. Use /login or your portal with either email or username and your password. Normal registration, login and password changes send no code. Earlier passwords remain valid, including accounts that previously used two-step sign-in.

At /account/security, use your current password to change it. /forgot-password is the only code flow. A valid code authorises a password reset, revokes sessions and requires a fresh login. Neon Auth supplies the email proof only. Its provider session is never used as an AI4BD login. Old login codes cannot be used for recovery. Reserved admin, staff and invited addresses cannot be self-registered. Use Forgot password to initialise a reserved account or confirm ownership after a new assignment to a previously unverified address. Staff access still depends on the assignment. Do not treat an unverified email address as proof of identity.

Run npm run demo with Node 24 for isolated, disposable accounts. Their local-only password is `Local demo account only`. Set AI4BD_DEMO_PASSWORD to override it. The demo cannot use a production database. Run npm run build, npm test and python3 tests/demo_journey.py (lxml required) before release. Never put production secrets in an archive...
