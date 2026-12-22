# AI4BD portal operations

This package extends AI4BD main at `250ca771e4d2ecf172a61ae28e1d1366b1ef588b`. It keeps the site’s own HTML, typography, visual identity and database adapter. No LearnerPortal accounts, sessions or data are imported. The organisation workflow is an independent design based on the requested functions. No sign-in to the reference business dashboard was completed.

## Routes and authorisation

| Path | Purpose |
|---|---|
| `/login` | Email or username and password. Workspace tabs set a destination. |
| `/signup` | A required Student, Instructor, Business customer or Admin choice. Permissions are assigned separately. |
| `/admin?tab=workspaces` | [Workspace accounts](WORKSPACES.md) for the configured administrator. Includes counts, search and permission status. |
| `/dashboard`, `/student` | Applications, accessible courses, opt-in invitations, open enrolment and learning. |
| `/student/{id}/{lesson}` | Only the enrolled account can see the lesson. Duration and assessment limits are checked on the server. |
| `/workspace/{reference}` | Existing evidence submissions, versioned feedback, mentor review. |
| `/teaching` or `/instructor` | A teacher role allows drafting a training course. Assigned email controls access to an individual course. An instructor cannot publish releases or sign off research by virtue of teaching. |
| `/business` or `/business-customer` | The designated email manages each company workspace and its seats. No access to applications, private feedback, scores or submission links. |
| `/admin`, `/admin/learning` | Existing admission workflow plus course releases, assignments, organisations, certificates and follow-up. Access & mail is reserved for the configured administrator. |
| `/dashboard/certificates`, `/verify/{token}` | Per-credential sharing preferences, PDF and status. A name appears publicly only with consent. |

The roles are additive through scoped assignments. Offboarding requires removing lecturer assignments on each course as well as any global staff role. Change or suspend the manager in Organisations. Removing a company seat stops coursework access. Existing issued certificates remain accessible to their holders until revoked. A seat renewal resets the expiry relative to today. A removed member can be invited back to the same organisation with prior learning preserved. Use a separate training course if a learner needs training in the same subject for two different companies.

## Persistence and delivery

- The existing `ai4bd_records` table supports the new course, release, enrol, learningLink, attempt, company, seat, credential, verification, revocation, bulletin, reminder and preview records. Records use composite primary keys and the same serialised write transactions as admissions. SQLite serves local practice. PostgreSQL is loaded through the pinned `postgres` dependency when `DATABASE_URL` is present.
- A release snapshots lessons, quiz rules and required project stages. Change the course to publish a new edition for subsequent participants. In-progress enrolments stay on the original edition. Reviewed evidence remains versioned. Expired learners can consult their record. A director can adjust individual non-business access under Teaching → Learners.
- Review any existing accepted applications before linking them in Learning operations. Set up an intake curriculum in advance to replace the built-in four-unit starter. If a draft exists and is unpublished, an accepted applicant keeps project access and can be connected manually after publication.
- CSV member invitations use a single email column. Course imports accept three tab-separated columns pasted from a spreadsheet. They update imported rows with the same section and title. Use the HTTPS resource field for externally hosted files. There is no binary lesson upload service or payment checkout.
- Password recovery alone uses email codes from Neon Auth or a configured Resend sender. Registration and login use passwords. Other notifications go through the durable mail queue. Batches attempt five immediate deliveries. For hosted use, set `CRON_SECRET` and schedule `GET /api/cron` with the matching bearer token, for example every minute. Each call queues up to 25 notices for targets within 48 hours and attempts five queued deliveries. Staff can retry failed messages. No scheduler or external sender is provisioned by the ZIP.
- The PDF and consent-filtered ZIP are generated in the browser. Validate the live verification URL and the holder's name against your own record. Revocation makes a previous link invalid even after reissue. Revocation cannot erase downloaded copies. QR encoding uses the vendored Kazuhiko Arase implementation from qrcode-terminal. Notices are in `src/qr`.
- Confirm the site URL and sender domain before launch. Keep `.env.local` out of version control. Use a separate preview database and avoid connecting demo data to real services. Back up the database before switching versions. A rollback can restore the previous code and retain the additive records.

## Optional AI assistance

Configure `AI4BD_AI_ENDPOINT`, `AI4BD_AI_MODEL` and `AI4BD_AI_KEY` on the server only. The endpoint must be a vetted HTTPS chat-completions service accepting model, messages and max_tokens and returning choices[0].message.content. Set all three to enable the forms. The demo disables this integration. A learner can ask about the current lesson. A teacher can request a lesson or a quiz draft. The user must consent before text leaves the application. The assistant never publishes or marks work. Generated text appears in the form for review and manual copying. Do not send sensitive or unpublished material.

## Checks and limits

Run `npm run build` and `npm test` with Node 24. The additional `python tests/demo_journey.py` check needs Python and lxml. It uses the real local HTTP forms in a temporary demo and never sends external mail. For the existing browser regression suite see [QA](QA.md). Run a desktop and mobile walkthrough of the new screens in your target browsers before release. The local evaluation covered SQLite and simulated requests. Chromium was unavailable and a real PostgreSQL service, live mail, AI provider and production deployment were not exercised. The code retains the PostgreSQL CI job.

The implementation is designed for a pilot. Before admitting large cohorts, load-test database reads, paginated reports, campaign throughput and browser memory for certificate archives. Check published materials, terms, consent language, data retention, accessibility and incident handling with the programme owner. The site supports English and Bangla navigation. Some operations and lesson text remain in English.
