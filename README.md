# AI4BD Accelerate | Website

Responsive institutional website for AI4BD, based on the original public AI4BD content and an independently implemented MATS-inspired editorial design. Built as a multi-page static site with HTML, CSS, modular vanilla JavaScript and a dependency-free Node.js build. This avoids an unnecessary SPA framework and keeps the deployment small and portable.

url : https://ai4bd.vercel.app/ 

**Status:** Ready for a manager/design preview. Production services and organization claims still require approval and verification. The original live site has not been changed.

## Quick start

Requirements: Node.js **22.x**, npm and Git (Git is only needed for publishing). On Windows install Node from https://nodejs.org/ if needed. Open the extracted `AI4BD_Professional` folder in VS Code, then:

```bash
npm ci
npm run dev
```

Open http://localhost:3000. Stop with Ctrl+C. The dev command builds first; after editing source files, stop and restart it (or run `npm run build` in another terminal and refresh). No environment variables or third-party runtime dependencies are required for the default preview.

```bash
npm test          # rebuild, static/link/JS validation, local HTTP tests
npm run build     # create fresh dist/
npm run preview   # serve existing dist/
```

Optional browser QA:

```bash
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
npm run build
python tests/browser_smoke.py
```

The optional browser tests use local inlined copies of the generated assets to avoid network requests; do not submit real form data or make payments. Outputs are in `artifacts/` (not committed).

## Architecture

```text
AI4BD_Professional/
  src/
    pages/          HTML content per route (8 pages + 404)
    templates/      shared document layout and metadata placeholders
    partials/       reusable header and footer
    styles/         main.css: responsive layout and design tokens
    scripts/        navigation, simulator, partnership, donation, forms, entry
    images/         original SVG illustrations and provisional brand assets
    config/         route metadata and public default settings
  scripts/          build and local preview server (Node standard library)
  tests/            dependency-free CI tests and optional browser smoke tests
  docs/             original-site audit, integration/deployment guide, QA report
  .github/workflows/ci.yml
  .env.example      optional public configuration, never credentials
  .editorconfig
  .gitignore
  .nvmrc
  package.json
  package-lock.json
  requirements-dev.txt
  vercel.json
  README.md
```

`dist/` is generated, ignored by Git, and is the only directory served by Vercel. Do not edit generated files. All `.html` route filenames and page anchors from the previous redesign are retained.

### Editing

- Page content: `src/pages/`. Each file is the main content fragment, not a complete document.
- Navigation/footer: `src/partials/`. Shared head/body: `src/templates/layout.html`.
- SEO metadata: `src/config/pages.json`. Theme/layout: `src/styles/main.css`.
- Interactions: `src/scripts/`. The build composes the feature scripts into one deferred browser bundle; no package bundler needed.
- Site defaults: `src/config/defaults.json`. Deployment overrides: public environment variables.

## GitHub: first push

Target: https://github.com/Sakhawathossen04/AI4BD (the repository was checked and empty at packaging time). Run from this folder, where `package.json` is located:

```bash
git init
git add .
git status
git commit -m "feat: initialize AI4BD website and Vercel deployment"
git branch -M main
git remote add origin https://github.com/Sakhawathossen04/AI4BD.git
git push -u origin main
```

If Git requests an identity, configure your own name and email using `git config user.name` / `git config user.email`. Authenticate using the GitHub browser/credential manager. Do not paste access tokens into files or the remote URL. If the remote already contains commits, clone it first, copy the source files (including dotfiles) into the clone, inspect the changes, then commit and push normally. Do not force-push. CI automatically runs `npm test` on pushes and pull requests after the first push.

## Vercel

1. Open https://vercel.com/new and connect GitHub. Import `Sakhawathossen04/AI4BD`.
2. Select the repository root (`./`), framework **Other**, Node **22.x**. The version-controlled `vercel.json` sets `npm ci --no-audit --no-fund`, `npm run build`, `dist`, and security headers.
3. For the first manager preview, leave Environment Variables empty and click **Deploy**. The assigned `*.vercel.app` URL is the one to share. Check deployment protection/access before sharing; a protected preview may require sign-in.
4. Test the website and ask the team to approve the design. Do not attach the live `ai4bd.net` domain until approved.

See [Deployment & Integrations](docs/DEPLOYMENT.md) for the exact variable names, live-service contracts, and prelaunch checks. Vercel project configuration reference: https://vercel.com/docs/project-configuration/vercel-json.

## Working features and boundaries

- All eight original redesign pages plus a custom 404; responsive navigation, program cards, FAQs, role selection, donation amount choices and educational AI Ethics Simulator.
- Fellowship application opens the existing external Google Form; availability and actual submission were not verified.
- The simulator is a synthetic educational model, not actual AI inference or measured results.
- Newsletter/partnership/donation forms create email drafts unless validated, configured HTTPS endpoints are supplied. No money is collected and nothing is automatically sent in preview mode.
- Real newsletter delivery, inquiry storage, hosted payments and sponsor dashboard require approved backends and credentials. Privacy/terms are interim notices and need review.
- The prior unverified attributed testimonials and industry partner names are retained in migration documentation only, not public HTML. Review these files before pushing to a public repository. Confirm the provisional logo, content claims, organization/legal status, actual program dates and contact mailbox before production.
- Default builds include noindex/nofollow and disallow crawlers. These are not access control; a public Vercel URL is still public. Enable indexing only on the approved production deployment.

See [QA report](docs/QA_REPORT.md) and [website audit](docs/WEBSITE_AUDIT.md).
