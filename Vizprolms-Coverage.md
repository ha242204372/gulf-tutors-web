# Vizprolms | Blueprint coverage review

Scope covers the supplied Word research prompt and six-page PDF against the local Vite project gulf-tutors-web. The earlier Next.js prototype is excluded. No production service or market estimate was independently certified.

## Decision

The local build demonstrates both discovery paths. Matched plans now support tutor-specific checkout and credit redemption. Payment verification used a simulated provider. Real settlement remains unverified. Treat this as a pre-launch integration build. Do not accept real funds or advertise verified results from sample profiles.

## Word modules

| Module | Coverage | Evidence and remaining work |
|---|---|---|
| 01 Market validation | Partial research | PDF p3 has estimates, without traceable supporting sources. Validate by country, exam board and actual willingness to pay. |
| 02 Hybrid discovery | Functional core | TutorGrid, Market, server/market.mjs and calendar.mjs support search, requests, approval, offers, shortlist and booking. Target scores, exam dates, proposal sorting and per-lesson comparisons added. Hiring terms remain open. |
| 03 Competitors | Incomplete | The prompt requests 25 or more competitor reviews. No complete source-linked matrix in the PDF or project. |
| 04 UI and UX | Partial | Bilingual site, role views and responsive glass dashboard. Complete Arabic localization, accessibility review and reference comparison. |
| 05 3D | Partial | Orbit.tsx uses a canvas projection. Celestial.tsx uses animated SVG. The current build does not use a full WebGL geographic tutor map. |
| 06 Open source | Partial | React, Vite, Tailwind, Lucide, PostgreSQL and LiveKit dependencies. Missing comparative maintenance and license audit. |
| 07 Sitemap | Partial | Public sections and role dashboards exist. Missing sibling accounts, support tickets, full learning resources, CMS and most SEO landing pages. |
| 08 Homepage | Partial | Finder, request CTA, packages, safety and teaching application. No live outcome evidence. Do not expose identifiable student requests on a public feed. |
| 09 Search | Basic | Curriculum, subject, grade and gender filters. Missing price and availability search, side-by-side tutor comparison, saved alerts and weighted ranking. |
| 10 Economics | Partial | Prior illustrative model and sample packages. No validated 12/24/36-month forecasts. The modeled tutor split excludes other direct expenses. |
| 11 Retention | Partial | Linked assessment chats, contact-pattern rejection, reports and 24-hour review. No provider escrow, robust content moderation, loyalty system or dispute-resolution service. |
| 12 Architecture | Intentional deviation | Vite React, Express, SQL migrations, PostgreSQL sessions and Docker instead of Next.js, Prisma and Supabase. Preserves the later portability requirement. No public VPS deployment verified. |
| 13 Classroom | Partial | LiveKit token route, booking membership and time window, opt-in devices, lesson messages. Integrated video needs two-party validation. Shared drawing, undo and private report archives are implemented. Recording, consent, homework and automated summaries remain. |
| 14 Payments and compliance | Partial | Moyasar hosted invoice code, callback, status fetch, receipts, monthly credits and payout review. Simulated tests only. No live merchant test, bank disbursements, provider-held escrow, automated refunds or cleared regulatory position. |
| 15 Growth and SEO | Incomplete | WhatsApp links and earlier channel ideas. No campaign attribution, verified keyword research, school partnerships or complete acquisition plan. |
| 16 Brand | Partial | Vizprolms and public contacts applied. The PDF does not establish that trademarks or domains have been secured. |
| 17 Roadmap | Partial | Earlier phases and local integration tests. No complete gated rollout and regression plan across all phases. |
| 18 Implementation documents | Incomplete | Source, migrations, tests and guides are available. The complete set of 24 requested documents is absent. |

## PDF reconciliation

- Pages 1–2 propose a narrower launch than the later four-curriculum request. Keep IGCSE, IB, Qudurat/Tahsili and Quran/Arabic in the catalog. Edexcel and Cambridge need separate filters.
- Page 2 requests Cairo. The website specifies IBM Plex Sans Arabic. The amber and navy palette is close but the green varies.
- Page 3 describes held payments and releases. An invoice marked paid does not establish escrow. The current tutor earning is 60% of a monthly package divided by its lesson count, rounded down to minor units. No real transfer follows approval. The exam-season package has no fixed session count and is excluded from automatic checkout.
- Pages 4–5 give an example schema. The working implementation uses accounts, sessions, tutor_applications, learning_requests, teaching_offers, assessment_bookings, teaching_slots, package_orders, package_receipts, tutor_earnings and related audit tables. There is no independent student role. Only eligible, approved accounts should be published.
- Pages 5–6 include deployment examples. Shared static hosting serves the UI only. A persistent API, PostgreSQL, secure media infrastructure, TLS, backups and monitoring are necessary for the complete service.
- Page 6 includes an embedded instruction to ask which code to write. It was treated as document content.

## Release gates in order

1. Confirm real tutor credentials, publishing consent, public contact country code and truthful learning claims. Remove illustrative outcomes from public release.
2. Confirm recurring schedules and cancellation terms before purchase. Enforce eligibility and booking overlap constraints. Keep sandbox and live financial records isolated.
3. Validate invoice creation, retries, authenticated status lookup, chargebacks, reconciliation and refunds in a merchant sandbox. Obtain explicit payment and payout provider approval for the intended funds flow.
4. Test family and tutor video across separate networks. Add attendance evidence, guardian permissions, recovery, complaint response, privacy controls, and clear retention policies before handling minors' data.
5. Confirm local education, privacy and cross-border obligations. Rehearse database restore and staged deployment before public traffic.

## Test evidence

The local TypeScript/Vite build passed. Isolated SQL tests exercised direct assessment booking, proposal eligibility, duplicate protection, reports, contact filtering, classroom access control, simulated invoice verification, duplicate notifications, matched and monthly lesson redemption, offer ownership and duplicate purchase checks, dispute and payout approval. Preview widths were checked in English and Arabic at 390, 768 and 1280 pixels. These tests do not establish live payment, production security, educational outcomes or regulatory clearance.


## Profile and classroom update (migration 010)
Admins can link an approved MP4 or WebM by filename when publishing a profile. Place approved files in public/intros before building. No media upload or real tutor footage is included. Ratings are anonymous stars from parents of closed bookings with a report, including assessments. They verify the booking relationship only. Migration 011 adds PostgreSQL board persistence with read-only access for participants after report completion. Optional written reviews need admin publication. Set a retention and deletion policy before production. API tests covered sharing, ownership of undo, access windows, duplicate ratings and tutor aggregates.


## Classroom update (migration 020, supersedes earlier classroom status)
Full-screen LiveKit classroom, visible subscribe-only parent observer, bilateral revocable consent (recording disabled), private PDF/JPEG/PNG materials up to 5 MB each, report-based summaries and moderated tutor introduction uploads (MP4/WebM up to 12 MB). Attendance uses concurrent family and tutor presence during lesson time. This does not verify student identity. Before launch add malware scanning and exercise attendance in a timed live class.

Timed demo test passed for observer exclusion and automatic present with tutor and family. NoteDigest uses an already available browser Summarizer only. Model output unverified. No recordings.

## Academy · migration 021
18 tables added (53 total locally). Open #academy. Admin publishes weekly 60-minute courses and closes or reopens enrollment. Parents enroll learners in free courses, hold seats for 15 minutes on paid courses, join the waitlist when full and organize private study groups via a shareable invitation. Private groups are planning only. Schedule conflicts, instructor acceptance, automatic waitlist promotion, paid checkout, group classrooms, attendance, assessments, certification and recording workflows remain pending. No real payments enabled. Use npm run db:migrate before starting updated API.

## Academy group sessions · migration 022 (supersedes earlier pending items)
LiveKit teacher stage, hand queue, teacher mic permissions, end session and separate learner attendance on concurrent active connections. Attendance is first presence, not duration or identity verification. Group seat checkout supports isolated synthetic demo and optional hosted Moyasar invoices. Production remains disabled without gateway configuration. A payment with no available seat is flagged for manual review. Test before live use with provider sandbox, actual media devices, full cohort load and refund operations. No split payments on private planning groups. Local demo uses early access for future sessions only and simulated money.

## Phase 8 · migrations 023 and 024
Academy learning centre supports text lessons, chapters, MCQ bank, timed quizzes, mock and final exams, grades, aggregate topics and completion QR. Published syllabi lock. Mark every lesson and reach 70 percent per exam. Retry below 70. Deadline enforced server side on access. Local QR points to local site. Demo Algebra Studio uses synthetic learners.
Requests support board, optional city, 3-step review and four-week proposals with approved bios and intros when available. Admin sprint preset is four weekly 60-minute classes. Report-ready template notices are optional, require separate opt-in and WA_REPORT_TEMPLATE plus the existing WhatsApp settings. Simulated only. Earnings requests wait 24 hours and for provider acceptance when notification is queued and opted in. Failed notice retry via admin. This is not bank escrow or confirmed delivery.

## Phase 9 and bidding update
Migrations 025 and 026 supersede earlier classroom and request limitations. See Vizprolms-Combined-Plan.md for scope, local model configuration and remaining launch gates.
