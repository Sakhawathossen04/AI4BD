# Reproducing the checks

The portal extension was tested locally with Node.js 24, SQLite and an HTML form walkthrough. PostgreSQL and headless Chromium are additional checks to run in a configured environment. PostgreSQL integration uses the same code path as the hosted adapter. Production email delivery is replaced by a test transport during verification.

## Automated checks

```bash
npm ci
npm run build
npm test
```

The Node suite checks the homepage divisions, the three Accelerate tracks and comparison link, and the AI4BD Research Lab name. It renders the 60 initial public paths in both language modes and checks internal page targets and image references. The counts describe the starting catalogue. New published items receive more detail URLs. A language route can use English fallback text.

The suite also covers opening and closing times, one-use codes, session revocation, form validation, simultaneous submissions, applicant isolation, staff permissions, enrolment capacity, feedback, revised work, last-seat event booking, profile consent, publishing, restoration, FAQ changes, notifications and restricted inboxes.

The included GitHub Actions workflow runs the same tests with a disposable PostgreSQL service. For a local PostgreSQL rehearsal, provide a fresh, empty, isolated loopback database and set `AI4BD_TEST_PG=1` and `DATABASE_URL=postgresql://test@127.0.0.1:5432/postgres` for the test command only. Change the port to the port of the disposable service. Never point the tests at real data. Tests leave fixture records in that disposable service.

## Browser checks

Python and Playwright are optional and only needed for the browser suite.

```bash
python -m pip install playwright
python -m playwright install chromium
python tests/browser_smoke.py
```

The test starts its own server with temporary storage. Set `CHROMIUM_PATH` to a compatible Chromium executable if using an existing installation.

- Separate student and staff browser contexts exercise draft saving, sign-in, application submission, offer acceptance, submission of work and supervisor approval.
- A sponsorship enquiry confirms that no payment is taken. A staff member publishes an event and the student books it. The displayed time is checked in Dhaka.
- The legacy URLs, language switch and mobile menu are exercised. The Bangla simulator uses 80% diversity and 90% cleaning to show 20% synthetic bias, 80% synthetic accuracy and 3.52M illustrative population. Reset restores 2.20M.
- Layout checks cover ten routes at 360, 390, 768, 1024 and 1440 pixels. The suite flags overflow, JavaScript errors and failed resource requests.

## Checks needed on the live environment

Real sender deliverability, domain routing, PostgreSQL connectivity with your credentials, privacy review, sustained traffic and field performance metrics need the actual environment. The local checks do not certify those properties. No real messages, payments or GitHub pushes are part of testing.

