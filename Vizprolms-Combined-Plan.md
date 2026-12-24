# Vizprolms | Combined delivery plan
## Product decision
Keep one English-first, Arabic RTL marketplace on React, Express, portable PostgreSQL and LiveKit. Families can browse tutors, post a free request, or join a live Academy course. The Freelancer-inspired changes extend Requests. The classroom and Academy stay connected to the existing accounts.

## What users do
1. Parent opens Post a request for free. Choose a student, curriculum, board, current score and goal. Enter a screening question, four-week lesson count, Saudi or UAE time and a package or hourly range. Submit for admin review.
2. Admin reviews the request before publishing it. Eligible tutors see matching work without a learner name.
3. Tutor answers the screening question, outlines weeks 1–4 and quotes an hourly or full-package amount. Each successful submission uses one of ten free proposals per Riyadh calendar month. Failed submissions do not spend a credit.
4. Parent compares ratings, teaching approach, price per hour, package total and savings against the maximum budget. Shortlist, book a free assessment and review the matched package.
5. The selected tutor can post weekly evidence. The parent reviews it. Approval records learning progress only. The existing paid lesson review and dispute window runs separately for 24 hours. No new bank escrow, paid bid boosts or guaranteed response times.
6. In the classroom, both parties opt in before the tutor can record a private replay. In group lessons, the tutor can grant drawing, run a poll, unlock a learner microphone and see time together. Academy lessons and tests feed study suggestions.

## Engineering handoff
Migration 025 adds recordings, session timers, polls, votes and shared boards. Migration 026 adds screening, budget floors, proposal usage and milestone evidence. Existing teaching_offers and package_orders remain authoritative. Use npm run db:migrate and npm run build. Seed synthetic profiles only in an isolated demo.
Private recordings capture the tutor camera, active tutor microphone at start and visible whiteboard. WebM clips are capped at 10 minutes each, 10 clips per booking, retained up to 30 days. Withdrawal deletes the stored clips. Playback is restricted to the assigned accounts. Group recording stays disabled. On-device copies cannot be recalled.
For the local Node API, set the following values in .env.ai.local and restart the API. Install these models on the corresponding localhost services. The language model generates drafts and does not publish or grade them.

    VIZPROLMS_AI_URL=http://127.0.0.1:11438
    VIZPROLMS_AI_MODEL=qwen2.5:1.5b
    VIZPROLMS_SPEECH_URL=http://127.0.0.1:11439
    VIZPROLMS_SPEECH_MODEL=Systran/faster-whisper-tiny

## Remaining gates
- Verify real classroom voice, microphone switching, Arabic and English accuracy and long recordings with consenting test participants. Test retention and backups. Test 50 simultaneous students and mobile permissions.
- Keep milestones separate from financial approval until provider settlement, disputes, partial releases, refunds and reconciliation are specified and tested. Require explicit payment approval and verify provider records on the server.
- Use only verified and consented performance evidence for a public outcome feed. Collect time-to-first-relevant-proposal, shortlist rate, assessment attendance and paid conversion before publishing speed or savings claims.
- Review financial and education licensing, privacy, recording permissions, hosting controls, moderation, backups and recovery before public launch. No production deployment is implied.

## Marketplace refinement · migration 027
Open #jobs for the dedicated list or #jobs/new to post. Tutors filter by keyword, curriculum, currency and maximum hourly budget, save matching jobs privately and view sent proposals. The Milestones tab shows matched jobs. Open a request to compare offers or review a weekly plan where supplied. Older unstructured proposals have no weekly timeline. Browser checks covered persistence, mobile filters, request review, assessment booking and one approved demo milestone.
The main Vite portal includes the rotating outcomes hero and proposal comparison with rating sort. APPROVED_OUTCOMES_URL is optional. Only supply anonymous, publication-approved records. Without a feed the carousel displays illustrative examples. Next and Prisma remain separate references.
Migration 028 adds demo-only milestone holds. Use a matched four-week proposal after booking. Each week is 25% of the quote. Parent approval starts the 24-hour review. Release is calculated when read. Admin can simulate a disputed refund. No gateway charge, binding hire, or wallet entry.
## Marketplace Hub — migration 029
Open #jobs from Marketplace Hub. Parent compares offers, shortlists a tutor, sends an optional interview invite and books an assessment. Use Weekly learning plan to return to a booked plan. Teachers accept through the in-app alert. The interview starts when the tutor joins. Admin checks evidence on the request before assigning credentials.
### Single server configuration
Run npm run db:migrate against your selected DATABASE_URL before launching. Use a single private server environment. Restart after changing settings. Never use VITE_ variables for secrets.
- LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET enable interview rooms. Test two distinct accounts and media devices. Monitor room cleanup and verify disconnect at 15 minutes.
- Set PUBLIC_ORIGIN to the HTTPS site origin and MOYASAR_SECRET_KEY to the test key first. SPONSOR_SAR_MINOR is optional, in halalas. An empty value disables paid highlights. Test invoice completion, failure and cancellation before enabling live checkout. ENABLE_LIVE_PAYMENTS must stay false during testing. The sponsorship fee buys a label only. Reconcile unresolved creating invoices before retrying. Do not treat package checkout as weekly escrow.
- Alerts are in-app only. Visible hub and alert refresh intervals are 10 seconds. Configuration indicators are not uptime probes. Review demo and production separately.
- Ranking uses up to 40 points for published ratings, 20 for experience, 25 for a diagnostic and four-week plan, 5 for approval and 10 for degree and identity checks. Shortlisted offers come first. No sponsorship bonus.
Dashboard update. Overview and Assessments now link to marketplace actions. Admin Run system checks probes database objects and LiveKit connectivity. Moyasar reports configuration only.
## 030 | Paid lesson settlement audit
Open Dashboard > Payments (parent/admin) or Earnings (tutor). This applies to one-to-one lessons booked against a paid package in the Express and PostgreSQL portal. The Next preview, group classes and weekly mock holds are separate.
- A booking reserves a lesson share in internal accounting. Remainder units are assigned by lesson position. Cancelled slots can be reused. Historical closed bookings are kept as legacy records for manual reconciliation.
- Every minute while the API runs, scheduled time must have ended and sampled joint family and tutor presence must reach 2,400 seconds. This is not individual student identity proof. The 24-hour review starts when completion is recorded. Missing evidence leaves the reservation held. The parent can report an issue after scheduled start.
- Disputes freeze release. An admin can clear the dispute or queue a full lesson refund for manual processing. No bank or card reversal occurs. Use the existing booking controls for eligible changes before class. Post-dispute automatic rescheduling is pending.
- A unique lesson split records the order commission snapshot and tutor remainder in minor units. 40 percent is the default gross share before fees and taxes. The tutor requests all eligible SAR credits within the same environment at SAR 200 or more. Admin approves entries. Thursday in Riyadh assigns a batch date to approved balances at the threshold. No bank files or transfers are sent. AED settlement needs its own threshold.
- Alerts are in-app. Financial email and WhatsApp receipts, provider custody, payout rails, reconciliation, tax classification and ZATCA invoicing are outstanding. Do not treat this ledger as licensed escrow, a bank statement or a compliant tax invoice.
- Run npm run db:migrate before API startup. Use isolated test data. The live merchant configuration must remain disabled until financial integration and review are complete.
