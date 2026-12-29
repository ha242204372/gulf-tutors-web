# Vizprolms marketplace integration

Use the Windows PostgreSQL 17 database specified by DATABASE_URL. Run npm run db:migrate for schema and package/curriculum reference data. Do not run db:setup on a real directory since db:seed adds illustrative tutors. Use npm run dev:all with no other Vite instance running. Default local API port is 4021. Set VIZPROLMS_PORT in the shell to override it for both processes. For a fresh isolated Docker demo set DB_PASSWORD to a random hex secret and run docker compose up --build. Docker uses a separate database on 55418 and demo seed data.

## Walkthrough

1. Create a parent account via Account. Close the account dialog and select Requests. Enter a total four-week budget, not an hourly quote. The assessment time must be on the hour. Parents can also book a direct assessment from the finder.
2. In another browser profile, create a tutor account and submit the application while signed in. Guest applications have no linked account. Verify qualifications and identity independently before approval.
3. For admin access create a separate account. After independently verifying ownership of that account, run node scripts/admin.mjs followed by the account email in the project directory. Sign in again. Account shows application and assessment queues. Requests has publish and close actions.
4. Approve an application and publish a request. Matching approved tutors can refresh Requests to submit one package proposal. As parent refresh and shortlist a proposal. Booking reserves a free introductory assessment. It does not collect money.
5. The parent account shows package orders. Moyasar hosted checkout requires a server-only test secret and HTTPS PUBLIC_ORIGIN. Return to the account and verify using the server-side invoice lookup. Webhooks, refunds, tutor withdrawals and receipts are described in docs/PAYMENTS.md. This is not licensed escrow.

## Checks and boundaries

Run npm run build and node scripts/market-test.mjs. The test only runs on local PostgreSQL, uses port 4087, and drops its own randomized test schema. The static dist build has no database, sign-in or checkout unless a same-origin API is provided. Keep .env files private. Do not publish sample profiles or present future service features as currently delivered.

The older Next.js demo is independent. This Vite build does not provide video, recording, full tutor onboarding to the public directory, automated parent reports or real settlement. Before launch add identity checks, password recovery, consent handling, verified tutor publication, moderated communication, LiveKit, verified payment notifications, refunds and production hosting controls. Review local requirements and remove placeholders before accepting real students.

Migration 008 adds matched tutor checkout. See Vizprolms-Coverage.md for current scope and launch gates.