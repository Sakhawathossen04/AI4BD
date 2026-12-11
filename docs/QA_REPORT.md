# Quality assurance report

## Actual local results

- Node.js v22.16.0, npm 10.9.2. Dependency-free `npm ci` succeeded.
- `npm test`: 14/14 tests passed. Covers all nine pages, metadata, duplicate IDs, local links and fragments, JS syntax, deployment output scope, Vercel configuration and real local Node HTTP responses (including 404, HEAD and rejected POST).
- Optional Python Playwright / Chromium smoke test: 469/469 checks passed; 0 JavaScript page/console errors; 0 external requests. Covers browser layout at 1440px and 390px, mobile menus, FAQ, original local artwork, simulator and reset, donation amounts, partner role selection and email-draft form flows.
- Verified environment variants: indexing and sitemap with an explicit production site URL; noindex and no sitemap when `VERCEL_ENV=preview`; invalid checkout configuration rejected; explicit public email/application/checkout origins passed through; an unrelated test secret was not emitted. Restored default preview build afterward.
- Inspected generated desktop and mobile top-of-page screenshots. Existing MATS-inspired visual direction preserved.

## Test limitations

Chromium navigation to local/file/virtual HTTP(S) URLs was blocked by the execution environment, so the browser smoke test rendered the actual generated HTML with CSS, JS and SVG assets inlined. The Node HTTP test separately exercised the local preview server. The browser tests do not prove Vercel networking, deployed CSP/headers, external application form availability, deep link role-query behavior, or live mail/payment/partner endpoints. No real emails, applications or payments were sent. No Vercel deployment was performed. GitHub metadata was checked but no remote commit was made; the user will push.

This package is suitable for a design/manager preview, not a claim that the production backends, legal content, or organization assertions have been independently validated.
