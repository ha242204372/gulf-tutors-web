# Vizprolms user guide

How to use Vizprolms, step by step, with a screenshot of every screen. Button names are the English labels. The Arabic site has the same screens in the same order.

The people, prices and bookings in the screenshots are made-up demo data.

| Guide | For |
|---|---|
| **This page** | Everyone: how the platform works, accounts, settings, common problems |
| [Parent guide](user-guide/parent.md) | Find a tutor, book, pay, join lessons, follow progress |
| [Tutor guide](user-guide/tutor.md) | Apply, set times, send proposals, teach, get paid |
| [Admin guide](user-guide/admin.md) | Approve tutors and requests, manage users, money and courses |

**On this page:** [How it works](#how-it-works) · [The public site](#the-public-site) · [Accounts](#accounts) · [The dashboard](#the-dashboard) · [Settings](#settings) · [Quick reference](#quick-reference) · [Common problems](#common-problems) · [What must be set up on the server](#what-must-be-set-up-on-the-server)

## How it works

```mermaid
flowchart TD
  A["Parent posts a learning request"] --> B["Admin publishes it"]
  B --> C["Matching tutors send proposals"]
  C --> D["Parent shortlists a tutor"]
  D --> E["15-minute video interview"]
  E --> F["Parent awards the tutor"]
  F --> G{"Tutor accepts within 36 hours?"}
  G -- "No" --> C
  G -- "Yes" --> H["Free assessment is booked"]
  H --> I["Lesson in the video classroom"]
  I --> J["Tutor shares report and homework"]
  J --> K["Parent pays for the plan and books paid lessons"]
  K --> L["Paid lesson, then 24-hour parent review"]
  L --> M["Tutor's share is added to the balance"]
  M --> N["Tutor withdraws, admin pays"]
```

There is also a shorter way: a parent can open a tutor's profile, pick a free time and book directly, without posting a request. See [Book a tutor directly](user-guide/parent.md#book-a-tutor-directly).

| Role | What they do |
|---|---|
| **Parent** | Adds students, posts requests, chooses a tutor, pays, follows progress |
| **Tutor** | Applies, sets available times, sends proposals, teaches, withdraws earnings |
| **Admin** | Approves tutors, publishes requests, handles refunds, withdrawals and users |

Each account has one role. Someone who is both a parent and a tutor needs two accounts with two email addresses.

## The public site

Anyone can see this page without an account.

<img src="user-guide/images/home.webp" alt="Home page with the main controls numbered" width="800">

1. **Sign in**, or create an account.
2. **Dashboard** opens your own area.
3. **EN / AR** changes the language.
4. **SAR / AED** changes the currency.
5. **Search** finds tutors, subjects and pages.
6. **Book assessment** sends a short enquiry to the team. No account is needed.

In Arabic the whole page runs from right to left:

<img src="user-guide/images/home-arabic.webp" alt="Home page in Arabic" width="800">

**Search:** type a subject or a name and press Enter to open a result.

<img src="user-guide/images/search.webp" alt="Search box with results for physics" width="800">

**Theme:** the button in the bottom corner changes the colours of the public site.

<img src="user-guide/images/theme.webp" alt="Theme choices" width="800">

## Accounts

### Create an account

1. Select **Sign in** at the top of the page, then **Create account**.

   <img src="user-guide/images/sign-in.webp" alt="Sign-in window with the Create account button marked" width="800">

2. Fill in the form:

   <img src="user-guide/images/create-account.webp" alt="Create account window with four numbered steps" width="800">

   1. **Account type:** parent or tutor.
   2. **Email.**
   3. **Password:** at least 10 characters.
   4. Select **Register**.

Admin accounts cannot be created here. See [First admin account](user-guide/admin.md#first-admin-account).

### Forgotten password

Select **Forgot password?** in the sign-in window. A link that works for 20 minutes is sent by email. If the site has no email service set up, ask an admin to reset the password.

### Temporary password

If an admin created your account or reset your password, you get a temporary password. After you sign in with it, you must choose your own before you can continue.

<img src="user-guide/images/force-password.webp" alt="Choose a new password window" width="800">

## The dashboard

Select **Dashboard** at the top of the public site. The menu depends on your role.

<img src="user-guide/images/parent-dashboard.webp" alt="Parent dashboard" width="800">

- The **cards** show your counts. Select one to open that list.
- **Your schedule** shows the next days. Select a day to see its lessons.
- The **bell** shows notifications. Select one to go to the right page.

<img src="user-guide/images/notifications.webp" alt="Notifications window" width="800">

**On a phone** the same menu is at the top of the page:

<img src="user-guide/images/phone-dashboard.webp" alt="Dashboard on a phone" width="390">

## Settings

Open **Dashboard > Settings**.

<img src="user-guide/images/settings.webp" alt="Settings page" width="800">

- **Private profile:** display name and picture.
- **Change password:** this signs you out on your other devices.
- **Send verification link:** confirms your email address.
- **WhatsApp lesson reminders:** enter your number with the country code, tick the agreement and save. Messages are sent only if the site has a WhatsApp service set up.

## Quick reference

| I want to... | Who | Where |
|---|---|---|
| Add a child | Parent | Dashboard > Students |
| Ask for a tutor | Parent | Marketplace Hub > Post a request |
| Compare proposals | Parent | Marketplace Hub > Bids or Review |
| Move or cancel a lesson | Parent | Dashboard > Assessments |
| Pay | Parent | Dashboard > Payments |
| Report a problem with a paid lesson | Parent | Dashboard > Payments > Report issue |
| Get unused lessons refunded | Parent | Dashboard > Support |
| Apply to teach | Tutor | Teach with us |
| Set teaching times | Tutor | Dashboard > Availability |
| Send a proposal | Tutor | Marketplace Hub > Review > Propose a plan |
| Accept a job | Tutor | Marketplace Hub > Bids > Accept |
| Withdraw money | Tutor | Dashboard > Earnings |
| Join a lesson | Parent, tutor | Dashboard > Assessments > Join classroom |
| Approve a tutor | Admin | Dashboard > Applications |
| Publish a request | Admin | Marketplace Hub > Publish |
| Pay a tutor | Admin | Dashboard > Finance |
| Approve a refund | Admin | Dashboard > Support |
| Reset someone's password | Admin | Dashboard > Users |

## Common problems

| Problem | What to check |
|---|---|
| I cannot sign in | Check the spelling of the email. Passwords are case-sensitive. An admin can reset the password. |
| My request gets no proposals | It must be **Open**. While it says **Awaiting review**, tutors cannot see it. |
| A tutor sees no requests | The application must be accepted, and the request must match the tutor's curriculum, subject and gender preference. |
| **Join classroom** does not open | The room opens 10 minutes before the lesson and closes one hour after it starts. |
| The other person cannot see or hear me | Allow camera and microphone in the browser, then turn on **Camera** and **Microphone** in the room. |
| A tutor has no times to choose | The tutor has not added free times yet. |
| I paid but it still says **Waiting for payment** | Wait a minute and refresh. Payments are checked every minute. If nothing changes, write to Support with the order number. |
| **Payment setup pending** | Payments are not switched on for this site or this currency. Nothing is charged. |
| **Withdraw full balance** is grey | Save the bank details first. The balance must be at least 200. |
| My message was refused | Phone numbers, email addresses and links are not allowed in proposals, messages and homework. |

## What must be set up on the server

Some features work only after the site owner adds the settings to `.env`.

| Feature | Needs | Without it |
|---|---|---|
| Video interview and classroom | LiveKit | The room does not open |
| Online payment | Moyasar, see [PAYMENTS.md](PAYMENTS.md) | Checkout is off and nothing is charged |
| Password reset and verification emails | SMTP | An admin resets passwords |
| WhatsApp reminders | A WhatsApp provider | No reminders are sent |

An admin can see the state under **Marketplace Hub > Integrations & setup** and **Dashboard > Finance > Payment setup**.
