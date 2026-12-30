# Payments

## Flow

1. A parent pays for a package, a matched tutor plan or a course on Moyasar's hosted page. No card data reaches this server.
2. The payment is confirmed by whichever comes first: the return to the site, the invoice callback, the webhook, or the regular check that runs every minute. The amount and status are always read from Moyasar. The parent then lands on the package page (`#dashboard/package/<order>`), which shows the lessons left and books them.
3. A lesson with at least 40 minutes together goes to a 24-hour parent review. So does a lesson that the tutor started and the student missed. After that the tutor's share is added to the tutor's balance.
4. The tutor saves bank details and withdraws the full balance, from 200 upwards. An admin pays it under **Finance**: through Moyasar, or by bank transfer with a reference.
5. Refunds go back to the original payment method through Moyasar:
   - **Unused lessons:** the parent asks under Support, and an admin approves. Only lessons that are not booked are refunded.
   - **One lesson:** the parent reports the lesson under Payments, and an admin refunds it.
   - **A course:** an admin refunds it under Finance, until the learner has attended a class.
6. Every payment and refund gets a numbered document that can be printed.

## Settings (`.env` on the server)

| Setting | Needed for |
| --- | --- |
| `PUBLIC_ORIGIN`, `MOYASAR_SECRET_KEY` | Checkout. A key that starts with `sk_test_` never charges real money. |
| `ENABLE_LIVE_PAYMENTS=true` | Real charges, together with an `sk_live_` key. |
| `MOYASAR_WEBHOOK_SECRET` | Webhooks. Any random text of 16 or more characters. |
| `MOYASAR_PAYOUT_ACCOUNT_ID` | Optional. Sends SAR withdrawals to Saudi IBANs through Moyasar. Without it, withdrawals are paid by bank and recorded. |
| `SELLER_NAME`, `VAT_NUMBER`, `VAT_RATE` | Receipts. VAT is shown on SAR receipts only when a valid number is set. Prices include VAT. |

In the Moyasar dashboard add a webhook to `https://<your site>/api/moyasar/webhook` with the same secret, for the events `payment_paid`, `payment_refunded` and `payment_voided`. If Moyasar asks for a verification code, it is in `docker compose logs api`.

**Finance > Payment setup** shows which of these are on.

## When something fails

- **The payment page does not open.** **Finance > Payment setup** shows whether Moyasar accepts the key and why the last checkout failed. `docker compose exec api node scripts/moyasar-check.mjs` prints the same without showing the key.
- **A refund or withdrawal says "Needs you".** The reason is shown. Try again, or do it by bank and record the reference.
- **The connection drops while money is being sent.** The result is read back from Moyasar before anything is sent again, so it is not sent twice.
- **A refund is made in the Moyasar dashboard.** The webhook records it here.

## Not included

- Clearance or reporting of invoices to ZATCA (phase 2). The receipt carries the phase 1 QR code only. Ask an accountant whether tutoring is taxed in your case.
- Licensed escrow. Money is held in your own Moyasar and bank accounts.

## Tests

`npm run payments-test` runs the whole flow against a local PostgreSQL and a local stand-in for Moyasar.
