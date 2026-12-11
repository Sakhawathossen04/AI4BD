# Deployment and integration handbook

## Configuration contract

All listed settings are public build-time configuration; the browser receives a subset. The build reads existing process variables (including Vercel settings) and optionally `.env.local`. Do not put passwords, provider API keys, private tokens, or database connection strings in these values or in the source. Use a separate server-side service for secrets. Copy `.env.example` to `.env.local` only if local overrides are necessary. `.env.local` is ignored by Git. Every change requires a rebuild/redeploy.

| Variable | Default | Purpose |
|---|---|---|
| `AI4BD_CONTACT_EMAIL` | `info@ai4bd.org` | Published contact and draft recipient (verify ownership). |
| `AI4BD_APPLICATION_URL` | Existing shared Google Form | Public HTTPS application URL. |
| `AI4BD_PARTNERSHIP_ENDPOINT` | Empty | Optional HTTPS JSON POST endpoint. |
| `AI4BD_NEWSLETTER_ENDPOINT` | Empty | Optional HTTPS JSON POST endpoint. |
| `AI4BD_CHECKOUT_ENDPOINT` | Empty | Optional HTTPS checkout-session creation endpoint. |
| `AI4BD_CHECKOUT_ORIGINS` | Empty | Comma-separated approved HTTPS payment origins, e.g. `https://checkout.example.com`; required when checkout is enabled. |
| `AI4BD_SITE_URL` | Empty | Approved HTTPS origin for canonical links and sitemap (e.g. `https://ai4bd.net`). |
| `AI4BD_ENABLE_INDEXING` | `false` | Set `true` only on the approved production environment, with site URL. Vercel preview builds remain noindex. |

The build validates URLs and the contact email, rejects checkout without an origin allowlist, and emits only the named public settings. The preview is crawler-disallowed and noindex; it is not password-protected by those settings. Set Vercel Deployment Protection appropriate to the audience.

## Vercel settings

| Setting | Value |
|---|---|
| Git repository | `Sakhawathossen04/AI4BD` |
| Production branch | `main` |
| Root directory | `./` |
| Framework preset | Other |
| Node.js | 22.x |
| Install command | `npm ci --no-audit --no-fund` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Environment variables | None for default preview |

Do not select Next.js or Vite. This is a static multi-page architecture. No serverless function is required for the default UI. Deploy a different branch to generate a review deployment without changing the approved main branch. The Vercel dashboard supplies the actual URLs; no URL is hardcoded in this package. See https://vercel.com/docs/project-configuration/vercel-json for configuration properties.

## External services (not included)

Configured endpoints receive `Content-Type: application/json`, no cookies, and a request timeout of 12 seconds. The front end only confirms success after receiving an HTTP success status and JSON `ok: true`. Failures display an error. No live endpoint calls occur in the default configuration.

| Service | Request fields | Successful response |
|---|---|---|
| Newsletter | `email` | `{ "ok": true }` after acceptance |
| Partnership | `name`, `email`, `organization`, `role`, `track`, `message` | `{ "ok": true }` after acceptance |
| Donation | `name`, `email`, numeric `amount`, `currency: "USD"` | `{ "ok": true, "checkoutUrl": "https://approved-provider/..." }` |

Backend requirements: server-side input validation, consent, anti-spam and rate limits, exact allowed CORS origins, secrets stored server-side, no PII in URL/query/logs, provider error handling, retention/deletion policy. Checkout must use a verified provider-hosted payment page. The browser rejects HTTPS checkout redirects outside configured origins. A checkout redirect is never evidence of payment; confirm with signed provider webhooks. Do not connect production services until these are implemented and the privacy/terms notices are approved.

## Release checklist

- [ ] Confirm GitHub visibility and review documentation (including source claims) before making the repository public.
- [ ] Verify AI4BD ownership of contact email and Google Form; confirm dates, eligibility, tracks and benefits.
- [ ] Approve logo, copy, illustrations, partner names, testimonials, registration and sponsorship claims.
- [ ] Review data handling and website terms; configure real providers only after legal/operational approval.
- [ ] Run `npm ci`, `npm test`, and optional browser smoke tests.
- [ ] Deploy to Vercel, inspect logs, check desktop/mobile and actual internal navigation, form behavior and deployment headers.
- [ ] Verify the assigned URL opens for the manager, including in a private/incognito browser if intended to be public.
- [ ] Keep original live site unchanged until sign-off; back up its hosting/DNS and establish a rollback plan.
- [ ] Once approved, set production site URL and indexing; attach the domain through Vercel and test HTTPS and redirects. Preserve old page filenames.
- [ ] Monitor provider logs and error rates after release. Sponsor dashboard needs separate authenticated implementation.

## Rollback

Use Vercel's deployment history to restore a known-good approved deployment and revert the corresponding Git commit as appropriate. Do not force-push history. Keep the previous hosting/DNS configuration until the new production deployment is verified. Check any provider-specific rollback and data migrations independently.
