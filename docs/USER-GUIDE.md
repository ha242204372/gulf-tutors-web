# TutorsHubs user guide

> The pictures show the current site, December 2026. In some of them the test accounts play the story: **Staging Parent** is Sara, **Staging Tutor One** is Layla and **Staging Admin** is the admin. To check the site step by step, use the [test guide](TEST-GUIDE.md).

This guide follows one family through the whole system, from the first visit to the day the tutor is paid. Every step has a screenshot and says who does it.

| Person in the story | Role |
|---|---|
| **Sara Ahmed** | Parent. Her child Amal needs help with IGCSE Mathematics. |
| **Layla Noor** | Tutor. She applies, sends a bid and teaches Amal. |
| **Platform Admin** | Checks tutors and requests, and handles the money. |

All people, prices and bookings are made-up demo data. Button names are the English labels. The Arabic site has the same screens in the same order.

Tasks that are not part of this story, such as live courses, refunds, user accounts and settings, are in [Other tasks](user-guide/other-tasks.md).

Only need the parent's side? Use the shorter [parent guide](PARENT-GUIDE.md).

## The full cycle

```mermaid
flowchart TD
  A["Stages 1-2: tutor sends documents, is published and opens times"] --> C["Stages 3-4: parent signs up, adds a student, posts a request"]
  C --> D["Stage 5: admin publishes the request"]
  D --> E["Stage 6: tutors send bids"]
  E --> F["Stages 7-8: parent compares, interviews and chooses"]
  F --> G{"Tutor accepts within 36 hours?"}
  G -- "No" --> F
  G -- "Yes" --> H["Stages 9-10: free assessment, report and homework"]
  H --> I["Stages 11-12: parent pays and books the lessons"]
  I --> J["Stage 13: lessons and weekly progress"]
  J --> K["Stage 14: 24-hour review, tutor is credited"]
  K --> L["Stage 15: tutor withdraws, admin pays"]
```

| Stage | Who | Where |
|---|---|---|
| [1. The tutor joins](#1-the-tutor-joins) | Tutor, admin | Tutor application, **My application**, **Tutors** |
| [2. The tutor opens times](#2-the-tutor-opens-times) | Tutor | **My times** |
| [3. The parent joins](#3-the-parent-joins) | Parent | Sign up, **Students** |
| [4. The parent posts a request](#4-the-parent-posts-a-request) | Parent | **My requests** |
| [5. The admin publishes the request](#5-the-admin-publishes-the-request) | Admin | **Requests** |
| [6. Tutors send bids](#6-tutors-send-bids) | Tutor | **Find jobs** |
| [7. The parent compares and interviews](#7-the-parent-compares-and-interviews) | Parent, tutor | **My requests** |
| [8. The parent chooses, the tutor accepts](#8-the-parent-chooses-the-tutor-accepts) | Parent, tutor | **My requests**, **Find jobs** |
| [9. The free assessment](#9-the-free-assessment) | Parent, tutor | **Lessons** |
| [10. Report and homework](#10-report-and-homework) | Tutor, parent | **Lessons**, **Reports** |
| [11. The parent pays](#11-the-parent-pays) | Parent | **Payments** |
| [12. The parent books the lessons](#12-the-parent-books-the-lessons) | Parent | The page after payment |
| [13. Lessons and weekly progress](#13-lessons-and-weekly-progress) | Tutor, parent | **Lessons**, **Reports**, **My requests** |
| [14. The review after each paid lesson](#14-the-review-after-each-paid-lesson) | Parent, admin | **Payments**, **Orders** |
| [15. The tutor is paid](#15-the-tutor-is-paid) | Tutor, admin | **Earnings**, **Finance** |

## The home page

Everyone starts here. No account is needed to look around.

<img src="test-guide/images/home.webp" alt="Home page" width="800">

- **Get a free assessment** starts with a first meeting. **Post a request** lets tutors send their prices.
- **EN / AR** changes the language, and **SAR / AED** the currency.
- **Sign in** is at the top, also for new accounts.

**Search**

Select the magnifier at the top, or press **/** on the keyboard. Type a subject, a tutor's name or a page. English and Arabic words both work.

<img src="user-guide/images/search.webp" alt="Search for maths with two tutors" width="800">

- Tutors who teach the subject come first. Select one, and the page moves to that tutor's card and marks it for a moment.
- The arrow keys move through the results, **Enter** opens one and **Esc** closes the search.
- The last five searches are kept on your device.
- On a phone the search button is not shown yet. Use the filters under **Tutors**.

The page also explains the idea in four steps:

<img src="user-guide/images/how-it-works.webp" alt="How it works section with four steps" width="800">

## Your home page after sign-in

**Home** opens first after sign-in and shows what comes next.

**Parent**

<img src="user-guide/images/parent-home.webp" alt="Parent home page with the next class, the week, counts and homework" width="800">

- **Next class:** the large card at the top. **Join class** appears here once the tutor has started.
- **Next 7 days:** select a day to see its classes.
- **Counts:** classes, homework to do, lessons left to book and the average homework mark. Each one opens its page.
- **Homework:** **To do**, **With the tutor** and **Marked**. Select a card to write the answer or read the feedback. With more than one student, choose a name above the columns.

**Tutor**

<img src="user-guide/images/tutor-home.webp" alt="Tutor home page with the next class, the week, counts and homework" width="800">

- The next class has **Start class**.
- **Homework** has four columns: **To give**, **With the student**, **To mark** and **Marked**. Select a card to give homework or to mark it.
- Below are your bids and new jobs.

**Admin**

<img src="user-guide/images/admin-watch.webp" alt="Admin home page with classes in three groups and earlier misses" width="800">

- **Counts:** the work that waits for you. Each one opens its page.
- **Needs you:** today's classes with a problem, marked **Late**, **Missed** or **Student absent**.
- **On now** and **Next 24 hours:** the classes that run or come next.
- **Earlier misses:** missed classes of the last 7 days. Select it to open the list.
- **Open class** on a card opens that class under **Lessons**.

## 1. The tutor joins

**Tutor: create an account**

Select **Sign in**, then create an account and choose **Tutor**. One email address can have only one account type.

<img src="user-guide/images/signup-tutor.webp" alt="Sign-up page for a tutor" width="800">

The home page opens. It shows the five steps, with **Account created** already done, and the next thing to do. Select **Fill in the form**.

<img src="test-guide/images/doc-account.webp" alt="Tutor home page after sign-up, with the first step done" width="800">

Fill in contact, country, experience, curricula, subjects, qualifications and the times for a demo lesson. Then send it.

<img src="test-guide/images/newt-form.webp" alt="Tutor application form" width="480">

**Tutor: send the documents**

After the form, select **Upload your documents**. The same button is on the home page. In the menu the page is under **More**, **My application**.

<img src="test-guide/images/doc-upload.webp" alt="Upload page with the timeline and five document cards" width="800">

1. Tick the consent box. The documents are used only to verify the tutor. Only admins can open them, and families never see them.
2. Upload the four required documents, and the video if you like:

| Document | Needed | File |
|---|---|---|
| ID or passport | Yes | PDF, JPEG or PNG, up to 8 MB |
| Degree, with the same name as the ID | Yes | PDF, JPEG or PNG, up to 8 MB |
| Proof of teaching: experience letter, contract or certificate | Yes | PDF, JPEG or PNG, up to 8 MB |
| Bank letter with IBAN | Yes | PDF, JPEG or PNG, up to 8 MB |
| Intro video, up to 2 minutes | Optional | MP4 or WebM, up to 40 MB |

The bank letter is only for this check. To be paid, the tutor adds bank details under **Earnings** later (stage 15).

The timeline at the top always shows where the application stands:

| Step | What it means for the tutor |
|---|---|
| Account created | Done at sign-up. |
| Documents | The form comes first, then the four documents. |
| Admin review | We have the documents. A review usually takes 24 to 48 hours. |
| Demo lesson | The documents are verified. The team agrees a time on WhatsApp. After the lesson is passed, the tutor can bid on requests. |
| Published | Families can see and book the tutor. |

**Admin: check the documents**

The admin gets a notification when all four documents have arrived. The home page also counts what is waiting.

<img src="user-guide/images/admin-home.webp" alt="Admin home page" width="800">

1. Open **Tutors** and select **Open** on each document. Every opening is written to the **Access log** with the admin's name.
2. Select **Mark as verified** if the document is right.
3. If not, select **Send back**, choose the reason and add a note. For the reason **Other**, the note is required.

<img src="test-guide/images/doc-review.webp" alt="Admin sends a degree back with a reason" width="800">

**Tutor: replace a document that was sent back**

The tutor gets a notification. The card shows the reason and the note. Select **Replace file**. Documents that are already verified stay as they are.

<img src="test-guide/images/doc-sent-back.webp" alt="Tutor sees the reason on the degree card" width="800">

**Admin: record the demo lesson**

When all four documents are verified, hold the demo lesson with the tutor. Then select **Demo lesson passed**. This also changes the application to **accepted**.

<img src="test-guide/images/doc-demo.webp" alt="Demo lesson passed button" width="800">

**Admin: publish the profile**

1. Open **Tutor checks**. Identity, qualifications and demo lesson are already ticked. Tick **Live teaching check** once it is done, then select **Save checks**. Families see these ticks.
2. Open **Publish verified profile**. Fill in the public text, languages, monthly fee and grades. Tick the last box only if everything it names is true. Then publish.

   <img src="test-guide/images/a-publish.webp" alt="Publish verified profile form" width="800">

**Publish verified profile** appears only when the four documents are verified **and** the demo lesson is recorded. Changing the status to **accepted** by hand does not open it. Families see only published tutors.

<img src="test-guide/images/doc-published.webp" alt="Timeline with all five steps done" width="800">

**Parent: see what was checked**

Every published tutor's page shows badges, a tick for each passed check and the date.

<img src="test-guide/images/trust-tutor.webp" alt="Tutor page with badges, four checks and the date" width="600">

Select **How we verified this tutor** to see each check with its date. Families never see ID numbers, permit numbers or files.

<img src="test-guide/images/trust-dialog.webp" alt="What we checked window with six checks and dates" width="480">

| Badge | What it means |
|---|---|
| **Verified Tutor** | Identity, qualifications and demo lesson are all checked. |
| **Top-Rated** | At least 5 ratings from 3 families with an average of 4.5, 10 lessons with a report, and in the last 90 days no missed lesson and no late report. |
| **UAE Private Tutor Permit on file** | The team has seen the permit. Only for tutors in the UAE. |
| **Freelance document on file** | The team has seen the document. Only for tutors in Saudi Arabia. |
| **Background Check on file** | The team has seen a police certificate. |
| **Female tutor** | From the tutor's profile. |

Sample profiles have no badges. The admin records the permit, the freelance document and the police certificate by hand, see [Permit and police certificate badges](user-guide/other-tasks.md#permit-and-police-certificate-badges).

The rules in detail are in [Tutor onboarding](TUTOR-ONBOARDING.md).

## 2. The tutor opens times

**Tutor:** open **My times** and select a day.

<img src="test-guide/images/t-times-day.webp" alt="One day with the repeat list and the times numbered" width="800">

1. **Repeat when I open a time:** the same time can repeat for up to 8 weeks.
2. Tap a time to open it. Tap it again to close it. Each time is one 60-minute lesson.

The month view shows open and booked times:

<img src="user-guide/images/tutor-times-done.webp" alt="Month view with open times" width="800">

Without open times, families cannot book or move lessons with this tutor.

## 3. The parent joins

**Parent:** select **Sign in**, then create an account.

<img src="test-guide/images/signup.webp" alt="Parent sign-up form with five numbered steps" width="800">

Keep **Parent or student**, then fill in:

1. Your name.
2. Your email address.
3. Your WhatsApp number. Only the TutorsHubs team sees it.
4. A password with at least 10 characters.
5. Select **Create account**.

**Add your child.** This form opens next. The answers fill in every later request, so you write them once. Tutors never see the child's name.

<img src="test-guide/images/student-form.webp" alt="Student profile form" width="480">

You can skip it and add a child later under **More > Students**. Each child has one profile.

<img src="user-guide/images/student-saved.webp" alt="Saved student profile" width="800">

## 4. The parent posts a request

**Parent:** select **Post a request**. It has two steps.

**Step 1.** Check the student, then choose the subject and the goal. **Change** lets you use other details for this request.

<img src="test-guide/images/request-1.webp" alt="Request step 1 with student, subject and goal" width="792">

**Step 2.** Time and budget:

<img src="test-guide/images/request-2.webp" alt="Request step 2 with four numbered parts" width="480">

1. The number of lessons in four weeks.
2. The highest total price you would pay for these lessons.
3. The day and time of the first lesson, which is a **free assessment**.
4. Select **Post request**. Posting is free.

The request is saved, and the team checks it first. The line of six steps always shows where you are.

<img src="user-guide/images/request-sent.webp" alt="Request waiting for the team's check" width="800">

## 5. The admin publishes the request

**Admin:** open **Requests**.

<img src="test-guide/images/a-requests.webp" alt="Request table with Publish and Review numbered" width="800">

1. **Publish** opens the request to matching tutors.
2. **Review** shows the details first.

After publishing, the status is **Published** and the message says how many tutors can see the request. If it says **no approved tutor teaches this yet**, nobody can bid until you approve a tutor for that subject. To close a request, open **View** and press **Close request**. A closed request cannot be opened again.

Tutors cannot see a request before this step. If the parent wrote **Other** as curriculum or subject, choose the right one before you publish.

## 6. Tutors send bids

**Tutor:** new matching jobs are on the home page and under **Find jobs**. Only requests that fit the tutor's profile are shown, without the family's name or contact details.

<img src="user-guide/images/tutor-find-jobs.webp" alt="Find jobs page with one open job" width="800">

Select **Place a bid**.

<img src="test-guide/images/t-bid.webp" alt="Bid form with four numbered parts" width="792">

1. The price for all lessons. It cannot be above the family's budget.
2. The answer to the family's question.
3. A short plan for each of the four weeks.
4. Select **Send bid**.

A tutor has **10 bids per month**. Phone numbers, email addresses and links are not allowed. A bid can be withdrawn until the family shortlists or chooses it, and the bid is then given back.

<img src="user-guide/images/tutor-bid-sent.webp" alt="Bid sent and waiting for the family" width="800">

## 7. The parent compares and interviews

**Parent:** the home page shows how many bids have arrived. Select **Compare bids**.

<img src="user-guide/images/parent-home-bids.webp" alt="Parent home page with two bids to compare" width="800">

<img src="test-guide/images/p-compare.webp" alt="Two bids side by side" width="800">

1. **Sort** the bids, for example by best match.
2. **Shortlist** a tutor you like. More than one is fine.

Open **Four-week plan** and **About the tutor** to read more.

A shortlisted tutor can be invited to a video call:

<img src="test-guide/images/p-shortlisted.webp" alt="Shortlisted bid with the interview button" width="600">

Select **Invite to 15-minute video intro**. The tutor is notified. Then both select **Join 15-minute interview**. The tutor joins first. Allow the camera and microphone when the browser asks.

<img src="user-guide/images/interview.webp" alt="Video interview with two people" width="800">

The interview is optional.

## 8. The parent chooses, the tutor accepts

**Parent:** select **Choose this tutor**, number 2 in the last picture of stage 7, and confirm.

The tutor now has **36 hours** to answer. The page shows the exact time.

<img src="user-guide/images/parent-waiting-tutor.webp" alt="Waiting for the tutor's answer" width="800">

**Tutor:** the home page says that a family chose you. Open the job.

<img src="test-guide/images/t-accept.webp" alt="Job with the accept and decline buttons numbered" width="800">

1. **Accept and book assessment:** the free assessment is booked for the time the family picked.
2. **Decline:** the family can choose another tutor.

**Parent:** the home page now shows the booked assessment.

<img src="user-guide/images/parent-home-assessment.webp" alt="Parent home page with the free assessment booked" width="800">

## 9. The free assessment

**Both:** open **Lessons**. The calendar shows every booked lesson, with a card for each one below it.

<img src="user-guide/images/parent-lessons-first.webp" alt="Lessons page with the booked assessment" width="480">

**Tutor:** select **Start class** on **Home** or **Lessons**. The button opens **10 minutes before** the lesson. The room closes one hour after the start time.

**Student:** use the parent's account. **Join class** appears by itself once the tutor has started. If someone does not come, see [Someone does not come](user-guide/other-tasks.md#someone-does-not-come).

<img src="user-guide/images/join-class.webp" alt="Class card of the parent with Join class" width="800">

<img src="test-guide/images/classroom.webp" alt="Classroom with two videos and a shared board" width="800">

- **Board:** both sides can draw. It is saved with the lesson report.
- **Messages** and **Files:** chat and share material.
- **Consent:** recording works only if **both** sides allow it. Clips are up to 10 minutes long and kept for 30 days.
- **Microphone**, **Camera** and **Share screen** are under the video. **Leave** is at the top.

A parent can also select **Watch as parent** on the class card to watch without camera or microphone.

**If the time does not suit:** a lesson can be moved or cancelled until 10 minutes before it starts. Select **Reschedule** on the lesson card and pick another open time.

<img src="test-guide/images/lesson-card.webp" alt="Lesson card with Reschedule marked" width="480">

## 10. Report and homework

**Tutor:** after the lesson, open **Lessons** and write the report.

<img src="test-guide/images/t-report.webp" alt="Report form with four numbered steps" width="800">

1. Choose the subject.
2. Write the strengths.
3. Write the next steps.
4. Select **Complete and share report**. The parent sees it at once.

Then set homework with a due date, here or under **Homework** on the home page:

<img src="test-guide/images/t-homework.webp" alt="Homework form" width="800">

**Parent:** open **Reports**. The homework is also on the home page.

<img src="test-guide/images/p-report.webp" alt="Report with rating and homework steps numbered" width="800">

1. Choose a rating. A public comment is optional, and an admin checks it before it is shown.
2. Select **Submit anonymous rating**.
3. Write your child's homework answer and select **Submit answer**.

**Tutor:** give a score and feedback, then select **Share feedback**.

<img src="test-guide/images/t-grade.webp" alt="Marking the homework" width="800">

The parent sees the score and feedback in the same place:

<img src="user-guide/images/parent-report-done.webp" alt="Report with score and feedback" width="800">

## 11. The parent pays

**Parent:** if you are happy with the free assessment, select **Review and pay** on the home page.

<img src="user-guide/images/parent-home-pay.webp" alt="Parent home page with Review and pay" width="800">

Check the plan and the price, then select **Pay for this plan**.

<img src="test-guide/images/pay-plan.webp" alt="Agreed plan with the payment button marked" width="800">

Moyasar's secure payment page opens. TutorsHubs never sees your card details. Moyasar's page is not shown in this guide.

After payment you come back to this page:

<img src="test-guide/images/package-paid.webp" alt="Payment received, eight lessons left to book" width="800">

**Receipt** opens a numbered receipt that you can print or save as PDF.

<img src="test-guide/images/receipt.webp" alt="Payment receipt" width="544">

If a page says **Test**, no real money was charged.

## 12. The parent books the lessons

**Parent:** choose the times on the same page. You can also come back later with **Book lessons** on the home page.

<img src="test-guide/images/book-lessons.webp" alt="Lesson calendar with three numbered steps" width="800">

1. Pick a green time.
2. Under **Repeat**, choose how many weeks to book at once, up to 8. Each lesson uses one lesson from the plan.
3. Select **Book lesson**.

The booked lessons are listed, and the number left goes down:

<img src="user-guide/images/lessons-booked.webp" alt="Booked lessons and lessons left" width="480">

**Join, move or cancel** opens the Lessons page. A cancelled lesson goes back to your plan.

## 13. Lessons and weekly progress

Paid lessons work exactly like the free assessment: join, teach, report, homework. A paid lesson counts only if tutor and student were in the room **together for at least 40 minutes**. If the tutor started the class and the student did not come, the lesson also counts and the tutor is paid.

**The periodic report**

**Parent:** open **Reports**. The periodic report comes first. It is made by itself from the lessons, attendance, homework and lesson reports, with one card per student. A week runs from Sunday to Saturday.

<img src="test-guide/images/p-weekly.webp" alt="Periodic report with the arrows and the share and print buttons" width="800">

- It shows the lessons attended, the homework handed in, the average score, the change from the week before, the topics, what is going well and what comes next.
- The arrows open an earlier or a later week. After a full week the page opens on that week. A week that is not over yet says **This week so far**.
- **Share on WhatsApp** opens a message in English and Arabic. It includes your child's name, and you choose who gets it.
- **Print / Save PDF** prints only this report.

**The four-week plan**

**Tutor:** once a week, open the job, write what was done and select **Share progress**.

**Parent:** open the request, read it and select **Approve progress**. This records progress only and does not move money.

<img src="test-guide/images/p-week.webp" alt="Weekly plan with Approve progress marked" width="800">

Below the periodic report, **Reports** shows all homework results over time:

<img src="test-guide/images/p-reports-full.webp" alt="Homework progress with average score" width="800">

## 14. The review after each paid lesson

**Parent:** you have **24 hours** after a paid lesson to report a problem. If all was fine, do nothing. Open **Payments** and look for **Paid lesson review**.

<img src="test-guide/images/report-issue.webp" alt="Paid lesson review with two numbered steps" width="800">

1. Open **Report issue** and write what happened.
2. Select **Freeze payment**. The tutor is not credited until an admin decides.

**Admin:** open **More > Orders** and read the reason.

<img src="test-guide/images/a-dispute.webp" alt="Reported lesson with two numbered decisions" width="800">

1. **Clear dispute:** the lesson was fine, and the normal steps continue.
2. **Refund this lesson:** the parent gets the price of this lesson back, and the tutor is not credited.

## 15. The tutor is paid

**Tutor:** when the 24 hours have passed without a problem, the tutor's share is added to the balance under **Earnings**. Every lesson shows the platform fee and the tutor's share. The standard fee is 30%. An admin can change it for new orders.

<img src="test-guide/images/t-earnings.webp" alt="Earnings page with the balance and each lesson" width="800">

Save your bank details once. Your password is needed to confirm.

<img src="test-guide/images/t-bank.webp" alt="Bank details form" width="800">

Then select **Withdraw full balance**. The smallest withdrawal is 200.

**Admin:** open **Finance** and find **Tutor withdrawals**.

<img src="test-guide/images/a-payout.webp" alt="Withdrawal with three numbered controls" width="800">

1. Send the money from your bank to the IBAN shown, then enter the bank reference here.
2. Select **Mark as paid by bank**. This only records the transfer. It does not send money.
3. If something is wrong, write a reason and select **Return to balance**.

**Tutor:** the withdrawal now says **Paid**, with the bank reference.

<img src="test-guide/images/t-paid.webp" alt="Withdrawal marked as paid" width="800">

### The money in this example

| | SAR |
|---|---|
| Sara pays for 8 lessons at SAR 90 | 720 |
| 5 lessons were taught: Layla's share, 70% | 315 |
| 5 lessons were taught: platform fee, 30% | 135 |
| 3 lessons were not booked and were [refunded](user-guide/other-tasks.md#refund-for-lessons-not-booked) | 270 |

The admin sees such totals under **Finance**. The picture is from another example:

<img src="user-guide/images/admin-finance.webp" alt="Finance page with the money overview" width="800">

That is the end of the cycle. For the next month, the parent posts a new request.
