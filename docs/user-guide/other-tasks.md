# Other tasks

> The pictures below show an earlier colour theme. The steps and button names are the same. For the current screens, see the [test guide](../TEST-GUIDE.md).

[Back to the full cycle](../USER-GUIDE.md)

**Everyone:** [Sign in and passwords](#sign-in-and-passwords) · [Menus and notifications](#menus-and-notifications) · [Settings](#settings) · [Arabic and search](#arabic-and-search)

**Parents:** [Book a tutor directly](#book-a-tutor-directly) · [Buy a package](#buy-a-package) · [Join a live course](#join-a-live-course) · [Refund for lessons not booked](#refund-for-lessons-not-booked)

**Admins:** [First admin account](#first-admin-account) · [Daily checklist](#daily-checklist) · [Choose a tutor for a family](#choose-a-tutor-for-a-family) · [Users](#users) · [Reviews](#reviews) · [Approve a refund](#approve-a-refund) · [Create a live course](#create-a-live-course) · [Insights and platform fee](#insights-and-platform-fee) · [Site colours](#site-colours) · [System check](#system-check)

**Help:** [Common problems](#common-problems) · [What must be set up on the server](#what-must-be-set-up-on-the-server)

## Sign in and passwords

<img src="images/sign-in.webp" alt="Sign-in page" width="800">

**Forgotten password:** select **Forgot password?**. A link that works for 20 minutes is sent by email. If the site has no email service, an admin can reset the password.

**Temporary password:** if an admin created your account or reset your password, you must choose your own password after you sign in.

<img src="images/force-password.webp" alt="Choose a new password window" width="480">

## Menus and notifications

| Role | Menu |
|---|---|
| Parent | Home, My requests, Lessons, Live courses, Reports, Payments. Under **More**: Students, Support, Settings |
| Tutor | Home, Find jobs, Lessons, My times, Earnings. Under **More**: Reports, Live courses, My application, Support, Settings |
| Admin | Home, Requests, Tutors, Lessons, Finance, Users. Under **More**: Live courses, Orders, Reviews, Insights, Support, Settings |

The **bell** shows notifications. Select one to go to the right page.

<img src="images/notifications.webp" alt="Notifications window" width="800">

On a phone the same menu is at the top of the page:

<img src="images/phone-dashboard.webp" alt="Parent home page on a phone" width="390">

## Settings

Open **More > Settings**.

<img src="images/settings.webp" alt="Settings page" width="800">

- **Private profile:** name, WhatsApp number and picture.
- **Change password:** this signs you out on your other devices.
- **Send verification link:** confirms your email address.
- **WhatsApp lesson reminders:** enter your number with the country code, tick the agreement and save. Messages are sent only if the site has a WhatsApp service.

## Arabic and search

Select **AR** on the home page, or **العربية** when you are signed in. The whole page then runs from right to left.

<img src="images/home-arabic.webp" alt="Home page in Arabic" width="800">

**Search:** type a subject or a name and press Enter to open a result.

<img src="images/search.webp" alt="Search results for maths" width="800">

## Book a tutor directly

A parent can skip the request and pick a tutor from the list on the home page.

<img src="images/tutor-card.webp" alt="Tutor card with two numbered buttons" width="574">

1. **Profile & availability** opens the full profile and the calendar.
2. **Book Free Assessment** goes straight to choosing a time.

Pick a green time, choose the student and confirm. If the tutor has no open times, use **Request a time**. An admin then opens **Lessons** and selects **Set tutor and time**. Each student gets one free assessment with each tutor.

<img src="images/tutor-profile.webp" alt="Tutor profile with the booking calendar" width="480">

## Buy a package

Packages are on the home page and under **Payments**. They are for lessons that you book directly. A package cannot pay for a bid that you accepted. That has its own **Pay for this plan** button.

<img src="images/payments.webp" alt="Payments page with plan, packages and history" width="480">

After payment you see the same page as in [stage 11](../USER-GUIDE.md#11-the-parent-pays), choose a tutor and book the times.

## Join a live course

Open **Live courses** and select **Enrol now**.

<img src="images/courses.webp" alt="Live group courses with Enrol now marked" width="800">

Choose the student, check the details and pay. The price covers the full course. Your seat is held for 15 minutes while you pay.

<img src="images/course-enrol.webp" alt="Enrolment window with student, details and price" width="480">

After payment the course is listed on the same page, with **Join class** when it is time. If a course is full, you can join the waitlist. Only parent accounts can enrol.

## Refund for lessons not booked

A refund covers lessons you have **not booked**. To include upcoming lessons, cancel them first. Then open **More > Support**.

<img src="images/refund-request.webp" alt="Support form with three numbered steps" width="800">

1. Choose the refund for the order. The amount is shown.
2. Write the reason.
3. Select **Submit ticket**.

The answer appears in the same place. The money goes back to the way you paid.

<img src="images/refund-status.webp" alt="Ticket with the status Refunded" width="800">

For any other question choose **General support**.

## First admin account

1. Create a normal account on the site.
2. On the server, run this once with that email address:

   ```bash
   node scripts/admin.mjs name@example.com
   ```

3. Sign out and sign in again. Later admins can be made under **Users**.

## Daily checklist

| Check | Where |
|---|---|
| New tutor applications | Tutors |
| Requests waiting to be published | Requests |
| Withdrawals and failed refunds marked **Needs you** | Finance |
| Support tickets and refund requests | More > Support |
| Reported lessons | More > Orders |
| Reviews waiting for approval | More > Reviews |

## Choose a tutor for a family

If a family asks by phone, open the request under **Requests** and choose a tutor for them. You must write a reason of at least 10 characters. It is kept in the record. The tutor still has to accept.

## Users

<img src="images/admin-users.webp" alt="Users page with four numbered steps" width="800">

**Create a user**

1. Enter the email address.
2. Choose the role.
3. Select **Create user**.
4. **Copy** the temporary password. It is shown **only once**. Send it privately.

**Change a user:** select the user to open the row.

<img src="images/admin-user-row.webp" alt="Open user row with four numbered controls" width="800">

1. **Change role**, then save. The user is signed out.
2. **Sign in as** opens the site as this user. It works only after **Mark as test account**.
3. **Reset password** gives a new temporary password.
4. **Disable account** stops sign-in. The same button enables it again.

While you are signed in as a test account, a bar at the top says so. Select **Back to admin** to return.

<img src="images/signed-in-as.webp" alt="Bar shown while signed in as a test account" width="800">

## Reviews

A public comment is shown only after you approve it under **More > Reviews**.

<img src="images/admin-reviews.webp" alt="Review moderation with two numbered buttons" width="800">

1. **Publish review**
2. **Hide review**

## Approve a refund

Open **More > Support**.

<img src="images/admin-refund.webp" alt="Refund request with three numbered steps" width="800">

1. Choose to approve and send the refund, or to decline it.
2. Write a reply.
3. Select **Send reply & close**.

> **Approving sends the money at once.** It cannot be undone.

If a refund fails, it shows **Needs you** under **Finance > Refunds**.

## Create a live course

Open **Live courses**, then **+ Create a course & batch**. Only published tutors can be chosen. Times are Riyadh time.

<img src="images/admin-course.webp" alt="Course form with five numbered fields" width="800">

1. The course title.
2. The tutor.
3. The first class. The others follow every week.
4. The fee for the full course.
5. Select **Publish course**.

You can close enrolment on the course card and open it again later.

## Insights and platform fee

**More > Insights** shows the last six months, new families and tutor earnings. **CSV** downloads the numbers.

<img src="images/admin-insights.webp" alt="Insights page" width="800">

**Commission policy** sets the platform fee. Enter the percentage, tick the box and select **Save rate**. It applies to **new** orders only.

## Site colours

Under **More > Settings** the admin chooses one of six colour sets. The change is for the whole site and every visitor.

<img src="images/site-colours.webp" alt="Six colour sets" width="800">

## System check

Under **More > Settings**, select **Run system checks**. It tests the database, notifications and video, and shows the payment mode.

<img src="images/system-check.webp" alt="Results of the system check" width="800">

## Common problems

| Problem | What to check |
|---|---|
| I cannot sign in | Check the spelling of the email. Passwords are case-sensitive. An admin can reset the password. |
| My request gets no bids | An admin must publish it first. Until then the page says that the team is checking it. |
| A tutor sees no jobs | The application must be accepted, and the request must match the tutor's curriculum and subject. |
| The first lesson time has passed | Open the request and select **Pick a new time**. |
| **Join class** does not appear | The tutor has not started the class yet. The tutor can start 10 minutes before the lesson. The room closes one hour after the start time. |
| The other person cannot see or hear me | Allow camera and microphone in the browser, then turn on **Camera** and **Microphone** in the room. |
| A tutor has no times to choose | The tutor has not opened any under **My times**. |
| I paid but the lessons are not there | Wait a minute and refresh. Payments are checked every minute. If nothing changes, write to Support with the order number. |
| **Withdraw full balance** is grey | Save the bank details first. The balance must be at least 200. |
| My text was refused | Phone numbers, email addresses and links are not allowed in bids, messages and homework. |

## What must be set up on the server

| Feature | Needs | Without it |
|---|---|---|
| Video interview and classroom | LiveKit | The room does not open |
| Online payment | Moyasar, see [PAYMENTS.md](../PAYMENTS.md) | Checkout is off and nothing is charged |
| Password reset and verification emails | SMTP | An admin resets passwords |
| WhatsApp reminders | A WhatsApp provider | No reminders are sent |
