# Admin guide

[All guides](../USER-GUIDE.md) · [Parent guide](parent.md) · [Tutor guide](tutor.md)

**Contents:** [First admin account](#first-admin-account) · [Daily checklist](#daily-checklist) · [Approve a tutor](#approve-a-tutor) · [Publish a request](#publish-a-request) · [Award for a parent](#award-for-a-parent) · [Users](#users) · [Reviews](#reviews) · [Lesson disputes](#lesson-disputes) · [Refunds](#refunds) · [Tutor withdrawals](#tutor-withdrawals) · [Finance page](#finance-page) · [Insights and platform fee](#insights-and-platform-fee) · [Live courses](#live-courses) · [Check the setup](#check-the-setup)

## First admin account

1. Register a normal account on the site.
2. On the server, run this once with that email address:

   ```bash
   node scripts/admin.mjs name@example.com
   ```

3. Sign out and sign in again. Later admins can be made under **Users**.

## Daily checklist

<img src="images/admin-dashboard.webp" alt="Admin dashboard" width="800">

| Check | Where |
|---|---|
| New tutor applications | Applications |
| Requests waiting to be published | Marketplace Hub |
| Support tickets and refund requests | Support |
| Disputed lessons | Payments |
| Withdrawals and failed refunds marked **Needs you** | Finance |
| Reviews waiting for approval | Progress reports |

## Approve a tutor

Approval has two parts. A tutor is visible to parents only after both.

**1. Accept the application.** Open **Applications**, check the details and change the status from **pending** to **accepted** (or **reviewing**, **rejected**).

<img src="images/admin-applications.webp" alt="Applications with the status list marked" width="800">

**2. Publish the profile.** Open **Publish verified profile** under the accepted application. Enter the public text, languages, monthly fee in SAR and AED, and the grades. Tick the last box only when identity, qualifications, the demo lesson and the tutor's consent have been checked. Then select **Publish to directory**.

<img src="images/admin-publish-profile.webp" alt="Publish verified profile form" width="480">

## Publish a request

Tutors cannot see a new request until you publish it. Open **Marketplace Hub**.

<img src="images/admin-publish-request.webp" alt="New request with Publish and Review numbered" width="800">

1. **Publish** opens the request to matching tutors.
2. **Review** shows the details first.

If the parent chose **Other** as the subject or curriculum, set the right one before you publish.

## Award for a parent

If a family asks you by phone, you can award a tutor for them from the **Bids** list. You must write a reason of at least 10 characters. It is kept in the record. The tutor still has to accept.

## Users

Open **Users**.

<img src="images/admin-users.webp" alt="Users page with four numbered steps" width="800">

**Create a user**

1. Enter the email address.
2. Choose the role.
3. Select **Create user**.
4. **Copy** the temporary password. It is shown **only once**. Send it privately. The user must choose a new one at the first sign-in.

**Change a user.** Select the user to open the row.

<img src="images/admin-user-row.webp" alt="Open user row with four controls numbered" width="800">

1. **Change role**, then **Save role**. The user is signed out.
2. **Sign in as** opens the site as this user. It works only for accounts marked with **Mark as test account**.
3. **Reset password** gives a new temporary password.
4. **Disable account** stops sign-in. The same button enables it again.

You cannot change your own role, reset your own password or disable yourself here.

While you are signed in as a test account, a bar at the top says so. Select **Back to admin** to return.

<img src="images/signed-in-as.webp" alt="Bar shown while signed in as a test account" width="800">

## Reviews

A parent's public comment is shown only after you approve it. Open **Progress reports > Review moderation**.

<img src="images/admin-reviews.webp" alt="Review moderation with two buttons numbered" width="800">

1. **Publish review**
2. **Hide review**

## Lesson disputes

When a parent reports a paid lesson, the money is frozen. Open **Payments** and read the reason.

<img src="images/admin-dispute.webp" alt="Disputed lesson with two buttons numbered" width="800">

1. **Clear dispute:** the lesson was fine. The normal steps continue and the tutor is credited.
2. **Refund this lesson:** the price of this lesson goes back to the parent, and the tutor is not credited.

## Refunds

A parent asks for unused lessons under **Support**. You see the exact amount.

<img src="images/admin-refund.webp" alt="Refund request with three numbered steps" width="800">

1. Choose **Approve and send the refund**, or **Decline and release credits**.
2. Write a reply.
3. Select **Send reply & close**.

> **Approving sends the money at once.** It cannot be undone.

If a refund fails, it shows **Needs you** under **Finance > Refunds**. Try again there, or return the money by bank and record the reference.

## Tutor withdrawals

Open **Finance > Tutor withdrawals**.

<img src="images/admin-payout.webp" alt="Withdrawal request with three controls numbered" width="800">

1. Send the money from your bank to the IBAN shown, then enter the bank reference.
2. Select **Mark as paid by bank**. This only records the transfer. It does not send money.
3. If something is wrong, write a reason and select **Return to balance**.

If a Moyasar payout account is set up, there is also a **Send through Moyasar** button, which sends the transfer for you.

## Finance page

<img src="images/admin-finance.webp" alt="Finance page" width="800">

- **Money overview:** collected, refunded, paid to tutors and owed to tutors. Switch between **Test payments** and **Live payments** at the top right.
- **Tutor withdrawals** and **Refunds:** everything marked **Needs you** waits for an admin.
- **Course payments:** appears when there are course orders. **Refund in full** also frees the seat.
- **Payment setup:** shows what is switched on. The settings are explained in [PAYMENTS.md](../PAYMENTS.md).

## Insights and platform fee

Open **Insights** for the last six months, new families and tutor earnings. **CSV** downloads the numbers.

<img src="images/admin-insights.webp" alt="Insights page" width="800">

**Commission policy** sets the platform fee. Enter the percentage, tick the box and select **Save rate**. It applies to **new** orders only. Existing orders keep their rate.

## Live courses

Open **Live courses** and then **+ Create a course & batch**. Only published tutors can be chosen. Times are in Riyadh time. The fee is for the full course.

<img src="images/admin-course.webp" alt="Create a course form" width="800">

**Close enrollment** on the course card stops new students. **Reopen enrollment** allows them again.

## Check the setup

Open **Marketplace Hub > Integrations & setup** and select **Run system checks**. It tests the database, notifications and video, and shows the payment mode.

<img src="images/admin-setup.webp" alt="System checks" width="800">
