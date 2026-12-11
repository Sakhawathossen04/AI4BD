# AI4BD — Website Audit & UI/UX Redesign Reference

> Current public-site feature inventory, content map, and redesign handoff for the AI4BD team.

| Document property | Value |
|---|---|
| Website | https://ai4bd.net/ |
| Brand | AI4BD / AI4BD Accelerate |
| Audit date | 11 December 2026 |
| Version | 1.0 |
| Scope | Public, discoverable website pages and linked application destination |
| Purpose | Preserve existing content and functionality during a UI/UX redesign |

## Contents

1. [Executive overview](#1-executive-overview)
2. [Public sitemap and routing](#2-public-sitemap-and-routing)
3. [Brand and audience](#3-brand-and-audience)
4. [Home page inventory](#4-home-page-inventory)
5. [Programs and fellowship details](#5-programs-and-fellowship-details)
6. [About page](#6-about-page)
7. [Partnership page and inquiry form](#7-partnership-page-and-inquiry-form)
8. [Donation and sponsorship page](#8-donation-and-sponsorship-page)
9. [Shared footer and navigation](#9-shared-footer-and-navigation)
10. [Master feature register](#10-master-feature-register)
11. [User journeys](#11-user-journeys)
12. [Content verification and gaps](#12-content-verification-and-gaps)
13. [Recommended redesign structure](#13-recommended-redesign-structure)
14. [Implementation and acceptance checklist](#14-implementation-and-acceptance-checklist)
15. [Sources and audit limitations](#15-sources-and-audit-limitations)

---

## 1. Executive overview

AI4BD positions itself as a Bangladesh-focused AI education and career accelerator. Its public offering combines fellowship training, practical project development, mentoring, access to computing resources, and connections with industry and academic partners. The audience includes technical and nontechnical learners.

The website is primarily a public information and conversion site: prospective fellows can learn about programs and follow an external application link; potential mentors, institutions and investors can discover partnership options; donors can see a sponsorship form. A homepage AI ethics demonstration introduces dataset representation. The site also describes a sponsor-facing talent dashboard, but no working dashboard was accessible during this audit.

### Audit status definitions

- **Visible (V):** Public page text, link, field or control was observed. This does not establish successful operation.
- **Described (D):** A service, benefit, or capability is stated on the site, but delivery or implementation was not verified.
- **Unverified (U):** A destination, interaction, underlying system, or detail could not be inspected or tested.
- **Proposed (P):** A redesign or future feature suggested in this document; not an existing feature claim.

**Important:** The audit is a public-content and interface inventory, not a source-code review, penetration test, payment test, accessibility certification, or independent validation of organizational claims.

## 2. Public sitemap and routing

Five distinct first-party public pages were found by following available links. The root and `index.html` return equivalent homepage content.

| ID | Page | Existing URL | Primary role | Status |
|---|---|---|---|---|
| P01 | Home | https://ai4bd.net/index.html | Organization introduction and program discovery | V |
| P02 | Programs | https://ai4bd.net/programs.html | Tracks, requirements, applications and FAQ | V |
| P03 | About | https://ai4bd.net/about.html | Organization background, mission and values | V |
| P04 | Partnership | https://ai4bd.net/partner.html | Partner opportunities and inquiry capture | V |
| P05 | Donate | https://ai4bd.net/donate.html | Donation and talent sponsorship | V |
| EXT01 | Fellowship application | [Google Forms](https://docs.google.com/forms/d/e/1FAIpQLScEQQFm4zOi7-pJFDRMU5kZJTYdCwxasCVS_fDT5JOwDSRw8A/viewform) | External application destination | Link V; form U |

```text
AI4BD public site
├── Home (/ and /index.html)
│   ├── Explore programs → programs.html
│   ├── Mentorship interest → partner.html
│   ├── Mission → about.html
│   ├── Three fellowship links → programs.html
│   ├── AI Ethics Sandbox (homepage section)
│   └── Community impact / supporting brands (homepage sections)
├── Programs (programs.html)
│   ├── AI & Machine Learning
│   ├── AI Product
│   ├── AI for Everyone / Marketing
│   ├── Shared Google Forms application link
│   └── FAQ
├── About (about.html)
├── Partner (partner.html)
│   └── Partnership inquiry form
├── Donate (donate.html)
│   └── Donation amount and donor details
└── Shared footer on all five pages
    ├── Program and organization links
    ├── Newsletter email and subscription button
    └── Privacy / Terms / Contact (currently resolve to homepage in retrieval)
```

No complete XML sitemap or robots file could be retrieved. The tree represents discovered routes rather than a guaranteed inventory of every deployed file. Exact internal fragment identifiers and header navigation markup were not exposed by the extraction.

## 3. Brand and audience

### 3.1 Identity and positioning (V/D)

| Attribute | Current public positioning |
|---|---|
| Name | AI4BD |
| Program brand | AI4BD Accelerate |
| Geographic focus | Bangladesh |
| Sector | AI education, talent development and career acceleration |
| Educational approach | Fellowship-based, practical, mentor-supported learning |
| Local research emphasis | Bangla language technology and regional NLP |
| International emphasis | Global industry mentorship and employer connections |
| Funding model | Sponsor-supported, tuition-free fellowships as stated by the site |
| Legal status | Site states US 501(c)(3) nonprofit registration; owner verification required |
| Published contact | info@ai4bd.org |
| Website domain | ai4bd.net (different from email domain) |
| Site language | English in the retrieved pages |

### 3.2 Intended audiences

| Audience | Primary need | Existing entry point |
|---|---|---|
| CS, engineering and math learners | Deep ML skills and research practice | AI & ML track |
| Software developers | Applied AI integration and product engineering | AI Product track |
| Business, economics and creative learners | AI-enabled analytics and business automation | AI for Everyone / Marketing track |
| University representatives | Student referral and institutional collaboration | Academic partnership |
| Industry professionals | Mentoring, code review, teaching and career support | Practitioner partnership |
| VCs and angel investors | Cohort sponsorship and recruiting | Investor partnership |
| Individual donors | Contribute toward student education | Donate page |
| General visitors | Discover mission and subscribe to news | Home, About and shared footer |

### 3.3 Organizational themes

Accessibility, practical skills, responsible AI, local language representation, academic rigor, career readiness and Bangladesh's technological capacity are recurring themes. A redesign should communicate them consistently rather than present AI4BD solely as a generic online course catalog.

## 4. Home page inventory

Source: [Home](https://ai4bd.net/index.html).

### 4.1 Visible sections in extraction order

| ID | Section | Content or control inventory | Destination / role |
|---|---|---|---|
| H01 | Hero | Brand, career/portfolio message, introduction, two CTAs, image | Programs; Partner |
| H02 | Purpose | Educational access and industry opportunity | Mission link to About |
| H03 | Talent sponsorship | Student support and funding appeal | Sponsorship message; footer leads to Donate |
| H04 | Empowerment | Learning, mentoring, community | Organizational narrative |
| H05 | Initiatives | Three fellowship summaries and exploration links | Programs |
| H06 | AI Ethics Sandbox | Interactive-looking two-input educational simulator | Homepage controls |
| H07 | Community voices | Two testimonial entries with initials and attributed roles | Social proof |
| H08 | Industry support | Five company names | Brand/relationship claims |
| H09 | Footer | Program links, organizational links, newsletter and legal links | Site navigation |

### 4.2 Home calls to action

| Existing label | Observed destination |
|---|---|
| Explore Fellowship Tracks | `programs.html` |
| Match with Tech Mentors | `partner.html` |
| Discover Our Mission | `about.html` |
| Explore Track (three occurrences) | `programs.html` (exact fragments not verified) |

The hero includes a student collaboration image linked from `images.unsplash.com`. The extracted alternative text describes Bangladeshi students working on AI; the identities and location of the pictured people were not verified. Confirm asset licensing and accurate alt text before migration.

### 4.3 Existing AI Ethics Sandbox

This is a distinctive homepage UI feature: **Bangla AI Translation Settings Simulator**. It presents two independent groups of four controls.

| Input group | Available options / displayed percentages |
|---|---|
| Dialect diversity | Sylhet/Chittagong 20%; Standard Dhaka 50%; Regional Mix 80%; All 64-Districts 100% |
| Corpus cleaning quality | Unfiltered Web 30%; Standard Cleaning 60%; Manual Labels 90%; Strict Peer Review 100% |

| Output shown in the initial extracted state | Displayed value |
|---|---:|
| Algorithmic Bias Rate | 50% |
| AI System Accuracy | 50% |
| Students Represented | 2.20M |

An initial ready status and instructions to modify inputs are present. Eight option buttons and three numerical outputs were observed; the JavaScript formula, state transitions, animation, data source, and actual translation/model functionality were not inspectable. These numbers are displayed UI values, not validated measured outcomes or AI4BD enrollment statistics.

**Migration requirements (P):** retain the educational concept and both controls, reproduce the existing interaction after checking the source implementation, provide selected/focus states, update result labels accessibly, and explicitly label modeled or illustrative metrics. Verify the meaning of percentages and avoid suggesting that dialect diversity alone determines real-model accuracy. Do not invent a scoring formula and describe it as the original.

### 4.4 Social proof and brand names

The homepage contains testimonial entries attributed to Tariq Ahmed (AI & ML Fellow '25; BUET) and Rahman Khan (Managing Director, Bengal Capital VC). It also lists Google, Microsoft, Salesforce, Accenture and Meta under a support heading. The testimonial statements, identities, sponsorship relationships and logo permissions were not independently validated. Preserve only after the team confirms evidence and consent; do not fabricate additional testimonials or imply corporate endorsement.

## 5. Programs and fellowship details

Source: [Programs](https://ai4bd.net/programs.html). Three tracks are presented, each with an application CTA, followed by four FAQ items.

### 5.1 Track comparison

| Attribute | AI & ML Fellowship | AI Product Fellowship | AI for Everyone / Marketing |
|---|---|---|---|
| Focus | Deep technical ML | Applied AI software | AI for business and growth |
| Audience | CS, engineering, math | Developers and creative engineers | Business, economics, creative learners |
| Foundations | Python, math, basic ML | Basic programming / analytics | Advanced coding not required |
| Learning topics | Neural networks, PyTorch, supervised/unsupervised ML, Bangla NLP | LLMs, APIs, prompts, fine-tuning, vector databases, deployment | Sentiment NLP, forecasting, automation, customer analytics |
| Duration | 6 months | 6-month program per FAQ | 6-month program per FAQ |
| Tuition | Free (stated) | Free (stated) | Free (stated) |
| Application | Shared external form | Shared external form | Shared external form |

### 5.2 Track-specific content requirements

- **AI & Machine Learning:** emphasize model-building and mathematical foundations, localized NLP/corpus work, and ML practitioner mentoring.
- **AI Product:** emphasize software delivery, model/API integration, prompt workflows, semantic search and production deployment.
- **AI for Everyone / AI & ML Marketing:** emphasize business use cases, pre-trained AI systems and data-driven decision-making for nontechnical or mixed-background learners.

The site uses two different labels for the third track. Confirm a canonical brand name and use it consistently across cards, CTAs, forms, FAQs and navigation. Do not silently remove or add a fourth track.

### 5.3 Published policy and benefits (D)

The FAQ describes Bangladesh-based undergraduate or early-career eligibility, free tuition and computing/learning support, multiple application preferences but one accepted track per cohort, and sponsor recruitment access before Demo Day. The About page also refers to hardware and API credits. These are published program commitments, not proof of available inventory or an operational dashboard.

### 5.4 Existing application mechanism (V/U)

All three program application buttons expose the same external Google Forms URL:

<https://docs.google.com/forms/d/e/1FAIpQLScEQQFm4zOi7-pJFDRMU5kZJTYdCwxasCVS_fDT5JOwDSRw8A/viewform>

The form destination was not accessible to the audit browser. Its exact fields, publication state, validation, track options, deadline, submission confirmation and data processing were therefore not verified. The multiple-preference application rule is documented on the program page, not confirmed inside the form. No test application was submitted.

| Program CTA label | Destination |
|---|---|
| Apply for AI & ML Track | Shared Google Form |
| Apply for AI Product Track | Shared Google Form |
| Apply for Marketing Track | Shared Google Form |

### 5.5 FAQ inventory

1. Fellowship tuition and covered resources.
2. Eligible applicants and technical prerequisites.
3. Applying for multiple tracks versus enrolling in one.
4. Sponsor and VC recruitment through cohort sponsorship and a described talent dashboard.

Whether these questions are expandable accordion controls could not be established from the extracted text.

### 5.6 Missing program information to request from the team (P)

Cohort dates, application deadline, selection stages, cohort capacity, weekly hours, delivery mode, full syllabus, mentor identities, assessment policy, capstone requirements, Demo Day date, certification rules, stipend policy, accessibility accommodations and the latest program outcomes. Until confirmed, avoid presenting invented dates, guarantees or statistics.

## 6. About page

Source: [About](https://ai4bd.net/about.html).

| Section | Content inventory |
|---|---|
| Introduction | Organization community and Bangladesh AI focus |
| Story | Access gap in AI learning, practical experience and industry mentoring |
| Core principles | Sovereign Tech Growth; Radical Accessibility; Global Integrations |
| Values | Technical Rigor; Global Mentorship; Empowering Bangladesh |
| Shared footer | Organization navigation and newsletter |

The three principles concern localized AI, removal of financial/resource barriers and international professional access. The three values concern technical standards, mentorship and local technological capacity.

No named founder, leadership directory, individual mentor roster, dated organization timeline, or legal registration evidence was visible on this page. Those may exist elsewhere internally; request approved profiles and evidence from the team before creating these sections.

## 7. Partnership page and inquiry form

Source: [Partner](https://ai4bd.net/partner.html).

### 7.1 Partnership opportunities (V/D)

| Pathway | Offer described |
|---|---|
| VC & Angel Investors | Sponsor cohorts/tracks, recruiting access and co-branding |
| Academic Partners | University student referrals and priority consideration |
| Industry Practitioners | Remote mentoring, portfolio/code review, lectures, webinars and mock interviews |
| Student Inquirer | Request next-cohort information through the role selector |

The page mentions BUET and DU as examples of universities for referral collaboration. Do not interpret these references as signed partnership agreements without confirmation.

### 7.2 Visible inquiry form schema (V)

| Field | Observed control / detail |
|---|---|
| Full Name | Text input |
| Email | Input |
| Organization | Input |
| Role Pathway | Select; complete option list unavailable |
| Fellowship Track | Select; complete option list unavailable |
| Inquiry Details | Field label visible; exact element type unavailable |
| Submit Inquiry | Submission button |

Student Inquirer is explicitly described as a role choice. Other role labels, required attributes, maximum lengths, email validation, conditional visibility, handler, recipients and success/error messages could not be inspected. The page lists `info@ai4bd.org` for direct questions. No inquiry was submitted.

### 7.3 Talent dashboard described on the Programs page (D/U)

Sponsor-facing capabilities mentioned: access to capstone repositories, student progress logs and priority recruitment matching before Demo Day. The partnership page additionally refers to co-branded recruiting portals. Neither a dashboard URL nor an authenticated UI, login or role system was discoverable through the reviewed links.

For a future implementation, obtain consent for sponsor visibility into student information, use explicit access permissions, define retention rules, and avoid exposing private progress data or repositories by default. This is a proposed requirement, not an assertion about the current system.

## 8. Donation and sponsorship page

Source: [Donate](https://ai4bd.net/donate.html).

A dedicated fundraising page links financial contributions to student fellowships, computing capacity and mentoring. It contains the following visible controls.

| Element | Existing content / control |
|---|---|
| Preset amount buttons | $25, $50, $100, $250, $500, $1,000 |
| Custom donation | Amount input preceded by `$` |
| Donor name | Full Name input |
| Donor email | Email Address input |
| Primary action | Donate Securely text/action |
| Trust messaging | 501(c)(3), 100% program funding, SSL security claims |

The UI presents US-dollar-style amounts even though fundraising copy refers to taka and dollars. Currency switching, payment processor, merchant account, secure checkout redirect, receipt, recurring donation, refund policy, minimum/maximum amount, transaction confirmation, and tax-deductibility for a specific donor were not verified. No donation was initiated. An HTTPS page or a security label is not evidence of a functioning payment integration.

**Migration requirements (P):** preserve presets and custom input if approved, make the currency explicit, verify payment provider and nonprofit status, use provider-hosted checkout or approved integration, validate amounts server-side, and support cancellation, error and success states. Never collect raw card details through an unverified custom form.

## 9. Shared footer and navigation

All five retrieved pages show a common footer pattern.

| Group | Link / control | Observed destination |
|---|---|---|
| What We Do | AI & ML Fellowship | Programs |
| What We Do | AI Product Fellowship | Programs |
| What We Do | AI & ML Marketing Fellowship | Programs |
| What We Do | Our Impact | About |
| Who We Are | Our Story | About |
| Who We Are | Become a Partner | Partner |
| Who We Are | Sponsor Talent | Donate |
| Stay Informed | Email input and Subscribe button | Newsletter; handler unknown |
| Legal | Privacy Policy | Home in extracted link resolution |
| Legal | Terms of Service | Home in extracted link resolution |
| Legal | Contact Us | Home in extracted link resolution |

Copyright displays 2026 and a nonprofit status claim. Legal/contact links appear to share a homepage destination; whether they are placeholders, hash links or otherwise handled by JavaScript needs source-level inspection. The public content extraction did not expose header/navbar markup, menu state, logo asset, mobile menu or sticky behavior. These must not be reported as audited functionality.

## 10. Master feature register

**Status is evidence level, not a pass/fail functional test.**

| ID | Feature | Existing evidence | Status | Redesign disposition |
|---|---|---|---|---|
| F01 | Organization landing page | Home | V | Preserve |
| F02 | Mission and purpose | Home / About | V | Consolidate repeated copy |
| F03 | Fellowship discovery cards | Home | V | Preserve three tracks |
| F04 | Deep ML track details | Programs | V | Preserve |
| F05 | AI Product track details | Programs | V | Preserve |
| F06 | AI for Everyone / Marketing track | Programs | V | Normalize name |
| F07 | Application CTAs | Programs | V | Preserve and test |
| F08 | External application form | Shared Google URL | U | Obtain access; verify |
| F09 | Eligibility and policies | Programs FAQ | V | Preserve |
| F10 | FAQ interaction | Four questions/answers | U | Accessible accordion if desired |
| F11 | Localized AI ethics demonstration | Home | V | Preserve |
| F12 | Dialect-diversity controls | Four buttons | V | Preserve |
| F13 | Data-cleaning controls | Four buttons | V | Preserve |
| F14 | Simulator outputs | Three displayed metrics and status | V | Verify calculation |
| F15 | Simulator behavior | Input-output execution | U | Inspect JS and test |
| F16 | Community testimonials | Two attributed entries | V | Obtain evidence/consent |
| F17 | Supporting company names | Five names | V | Verify relationships |
| F18 | Organizational principles/values | About | V | Preserve |
| F19 | Mentorship offer | Home / About / Partner | D | Keep accurate |
| F20 | GPU/hardware/API support | About / Programs | D | Confirm availability |
| F21 | Workshops and project training | Home / Programs | D | Document schedule when known |
| F22 | Capstones and Demo Day | Programs FAQ | D | Confirm operating process |
| F23 | Investor partnership | Partner | V | Preserve |
| F24 | Academic referrals | Partner | V | Preserve |
| F25 | Practitioner volunteering | Partner | V | Preserve |
| F26 | Student inquiry pathway | Partner | V | Preserve |
| F27 | Partnership inquiry form | Six field labels and submit button | V | Test validation and delivery |
| F28 | Direct contact email | Partner | V | Confirm domain/mailbox |
| F29 | Talent dashboard/recruitment portal | Described by site | D | Verify before claiming live |
| F30 | Donation portal | Donate | V | Preserve approved flow |
| F31 | Preset/custom donation amount | Six presets and custom field | V | Test amounts/currency |
| F32 | Donor identity inputs | Name and email | V | Preserve with privacy notice |
| F33 | Payment processing | No verified transaction flow | U | Integrate/verify provider |
| F34 | Footer navigation | Five pages | V | Preserve and fix placeholders |
| F35 | Newsletter capture | Email and Subscribe | V | Test subscription handler |
| F36 | Legal and contact destinations | Resolve to home in extraction | U | Implement real destinations |
| F37 | Nonprofit and donation claims | Site copy | D | Obtain supporting records |
| F38 | Header / mobile nav / responsive CSS | Not available in text extraction | U | Inspect browser/source |

The register contains 38 audit entries, including claims and unknowns; it does not mean 38 functioning software features were verified.

## 11. User journeys

These are link-level journey maps with unknown submission/checkout steps explicitly marked.

```text
Prospective fellow
Home → Programs → Choose track → Apply CTA → External Google Form
                                         → Submission outcome [unverified]

Mentor / academic partner / investor / student inquiry
Home → Partner → Choose pathway and track → Complete inquiry → Submit
                                                      → Delivery [unverified]

Donor
Footer Sponsor Talent → Donate → Choose amount → Name + Email
                              → Donate Securely → Payment [unverified]

Visitor exploring responsible AI
Home → AI Ethics Sandbox → Choose diversity and cleaning settings
                        → Metric updates [interaction unverified]

Newsletter visitor
Any audited page → Footer → Enter email → Subscribe → Confirmation [unverified]
```

## 12. Content verification and gaps

| Priority | Finding | Recommended owner action |
|---|---|---|
| P0 | Legal/footer links do not expose independent policy pages | Publish real Privacy, Terms and Contact routes |
| P0 | Payment, inquiry and newsletter backend not verified | Inspect handlers and test using controlled test environment |
| P0 | Nonprofit status, donation allocation and corporate support claims | Obtain documents, approvals and appropriate public wording |
| P0 | External application form could not be read | Confirm current public access and field/track schema |
| P1 | Third-track naming conflict | Standardize public name, slug and form choices |
| P1 | Student impact and simulator numbers could be mistaken for real outcomes | Clearly label illustrative data and publish validated evidence separately |
| P1 | Testimonial and industry branding approval unknown | Verify attribution, consent and asset rights |
| P1 | Cohort logistics not available | Publish verified schedule, requirements and selection information |
| P1 | No inspectable leadership/mentor directory or dashboard | Confirm what exists internally and expose only approved content |
| P2 | Repeated organizational messages on Home and About | Improve hierarchy while preserving substantive information |
| P2 | Contact domain differs from web domain | Confirm ownership, delivery and public support address |
| P2 | Source assets, CSS and responsive behavior uninspected | Request source repository and conduct device review |

Priority labels in this table are suggested engineering/content priorities, not formal severity ratings.

## 13. Recommended redesign structure

Reference: [MATS Research](https://www.matsprogram.org/). Its public home page follows an institutional story: mission-led hero, numerical summary, problem/mission explanation, program paths, community voices, benefits, focus tracks and conversion calls to action. Its visual identity uses burgundy, charcoal and white (also described by [Brandfetch](https://brandfetch.com/matsprogram.org)). The redesign uses an original interpretation of this hierarchy rather than reproducing third-party source code or branding.

| Route | Redesign content |
|---|---|
| `index.html` | Mission-led hero, three program indicators, access challenge, three fellowship cards, benefits, sandbox, community impact and partnership CTAs |
| `programs.html` | All three tracks with individual anchors, prerequisites, learning topics, application link, shared benefits and FAQ |
| `about.html` | Story, principles, values, impact and verification note |
| `partner.html` | Investors, academic partners, practitioners and student inquiries; validated inquiry draft |
| `donate.html` | USD presets, custom amount, donor details and sponsorship inquiry; no fake payment confirmation |
| `contact.html` | Published email and contact routing |
| `privacy.html`, `terms.html` | Clearly marked interim implementation notes for team review, not final legal policies |

Design proposal: restrained burgundy accents, warm off-white surfaces, charcoal type, large editorial headings, responsive grids, original AI4BD illustrations, accessible navigation, visible keyboard focus and reduced-motion support. Preserve old URLs and useful anchors to avoid breaking existing links. Use the supplied AI4BD brand mark and approved photos when the team makes them available.

## 14. Implementation and acceptance checklist

- [ ] Confirm brand mark and asset licenses, third-track naming, contact mailbox and application form ownership.
- [ ] Review fellowship duration, benefits, eligibility, recruitment details and availability with program managers.
- [ ] Confirm consent, attribution, sponsorship and nonprofit claims before publishing the migrated impact content.
- [ ] Obtain original simulator logic if parity is required; until then identify the new demonstration as illustrative.
- [ ] Test every internal route and anchor, keyboard navigation, FAQ, responsive navigation, simulator and donation inputs.
- [ ] Connect a verified newsletter provider and partnership inquiry endpoint; do not represent an email draft as a submitted inquiry.
- [ ] Connect approved payment checkout and validate donation amounts/currency server-side; never use an unverified payment endpoint.
- [ ] Obtain reviewed privacy, retention, consent, terms and donation/refund policies before launch.
- [ ] Verify external links and run accessibility, performance, mobile and security checks in the real hosting environment.
- [ ] Release only after owner acceptance and backup of the current site.

## 15. Sources and audit limitations

Public source pages accessed December 11, 2026:

- https://ai4bd.net/index.html
- https://ai4bd.net/programs.html
- https://ai4bd.net/about.html
- https://ai4bd.net/partner.html
- https://ai4bd.net/donate.html
- https://docs.google.com/forms/d/e/1FAIpQLScEQQFm4zOi7-pJFDRMU5kZJTYdCwxasCVS_fDT5JOwDSRw8A/viewform (linked; form content unavailable)
- https://www.matsprogram.org/ (design structure reference; original site source and exact live CSS not available)
- https://brandfetch.com/matsprogram.org (secondary color reference)
- https://www.ai-camp.org/ (also inspected because the supplied Markdown link text differed from its MATS destination; not the selected design target)

The retrieval used public indexed/linked page content rather than authenticated access or a full JavaScript crawl. Raw deployed source, original image files, backend databases, analytics, real form submission and payment operation were not available. The user's supplied link displayed AI Camp but pointed to MATS Research; the destination was selected as the redesign reference. No production site changes were made.
