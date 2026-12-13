# Migrating the current AI4BD website

The source baseline is [Sakhawathossen04/AI4BD](https://github.com/Sakhawathossen04/AI4BD/tree/a892a28de36e96b8f018cba888f9aa065f5c2728). The tree contained 46 files. This release preserves the visual mark, track illustrations, fellowship focus, simulator logic and old entry points. Node now renders public and account pages from a shared catalogue and database.

## Updating your branch

1. Keep a clean copy of the current repository and branch from its current main. Compare any later upstream changes with the baseline above before merging. Preserve Git history and your private local settings.
2. Put the contents of this package at the repository root, including dotfiles. Replace the previous build scripts, package files, workflow, documentation, server and test setup. The old `src/config`, `src/pages`, `src/images`, `src/styles`, `src/templates`, `src/scripts` and `src/partials` belong to the previous generator. Review those paths for any new work before retiring them in the migration branch. Existing assets used by this build are under `public/assets`.
3. Retire the old `tests/build.test.mjs` when replacing the legacy tests. It checks the retired HTML generator and would be picked up by the new test pattern. If you maintain the original browser fixture separately, keep the new `tests/browser_smoke.py` in this project.
4. Install, run the checks, review the diff, then push your branch if ready. Check the Vercel project’s root directory and remove old dashboard overrides that force a static export. Use a separate preview database.
5. Keep the old deployment available for rollback. The new project has no migration that imports private submissions from external forms. Existing Google Form responses remain with the form owner. If records are to be imported later, first reconcile consent, fields and duplicate applicants.

## Route compatibility

| Old entry | New destination |
|---|---|
| `index.html` and full-site brand | `/` |
| `index.html#impact`, `#ethics`, `#fellowships` | `/impact`, `/learn/bangla-ai-simulator`, `/programs` |
| `programs.html` | `/programs` |
| `programs.html#ai-ml`, `#ai-product`, `#ai-marketing` | Matching separate pages under `/programs/` |
| `programs.html#apply`, `#faq` | `/apply` and `/faq?topic=programs` |
| `partner.html`, `#inquiry`, `#mentors` | `/partners`, `/partners/inquiry`, `/mentorship` |
| Partner role mentor, academic, investor or student | `/mentorship/apply`, `/partners/inquiry?role=academic`, `/sponsor?role=investor`, `/contact?topic=fellowship` |
| `about.html`, `contact.html`, `privacy.html`, `terms.html` | Clean paths without the suffix |
| `donate.html` | `/sponsor` |
| `/research-lab` and `/publications` | `/research` and `/research/publications` |

Fragments remain in the browser. The three legacy pages that use fragments load a small redirect script with a fallback link. Other old pages use server redirects.

## Editorial launch checklist

- Confirm the UK organisation name, email, legal notice and local contact process. No registration number or partner endorsements have been invented.
- In Programmes, review the original three Accelerate tracks, duration, fees, available equipment and time commitments. Publish an intake with actual dates and capacity. The homepage, FAQ and programme views use the same intake state.
- In Axiom, verify supervision, compensation, permitted data, deliverables and time allocation for each call. Use Research projects for approved studies and AI R&D for research directions. Enter approved researcher profiles individually.
- In Publications, use the tag for status, such as Preprint or Published. Give the actual authors, date, venue and persistent HTTPS link. Only use publicly shareable material. An internal milestone approval does not create a public entry.
- Replace illustrative briefs with verified projects after consent. Add real events, alumni, mentors, partners, staff, careers, outcomes and reports as the organisation confirms them. Hide or edit sample briefs through Publishing.
- Check English and Bangla versions, contact preferences, incoming mail, private permissions, archived vacancies and mobile rendering before announcing the launch.

