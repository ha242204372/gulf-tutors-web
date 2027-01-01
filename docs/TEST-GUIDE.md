# TutorsHubs test guide

This guide helps a testing team check the whole site, process by process. For each test it says who does it, the steps, and what you should see. There are 121 tests.

Work on the **test copy** of the site, never on the live site. Everything in the pictures is made-up data.

## Before you start

**What the team gets from the project owner**

- The address of the test copy. It must start with `https://`, or payments, the camera and the microphone do not work.
- One password for the four test accounts. It is sent privately and is not written in this guide.
- A note that says if card payments are switched on in the test copy.

| Role | Sign in with | What it is |
|---|---|---|
| Parent | `parent@staging.invalid` | A family with one student, Amal |
| Tutor | `tutor@staging.invalid` | Staging Tutor One, with open times |
| Second tutor | `tutor2@staging.invalid` | Staging Tutor Two, for bids and changes |
| Admin | `admin@staging.invalid` | The TutorsHubs team |

The setup steps for the owner are in [Staging](STAGING.md).

**What each tester needs**

- One browser per role, for example Chrome for the parent, Firefox for the tutor and a private window for the admin. Two roles in the same browser window sign each other out.
- Two devices with a camera and microphone for the class tests, and one real phone.
- A Moyasar test card. Never a real card.

**Who should test what.** Three people work well: one plays the parent, one the tutor and one the admin. They do each process together, in the order of this guide, because later tests use what earlier tests made.

**Two days.** A paid lesson is under parent review for 24 hours before the tutor earns from it. Do the tests marked **Day 2** on the next day, after at least three paid lessons on day 1.

**Times.** All times are in Riyadh time. To test a class soon, the tutor opens the next full hour under **My times**, and the parent books it.

## How to write down a result

Mark every test in the test sheet (`TutorsHubs-test-sheet.xlsx`) or in this guide.

| Result | When |
|---|---|
| **Working** | Everything under "You should see" happened |
| **Not working** | Something is different, missing or unclear |
| **Not tested** | You could not do it. Write why |

For each **Not working**, write down:

1. The test code, for example `ASM-1`.
2. The role, the device and the browser.
3. What you did, what you expected and what happened.
4. The time, a screenshot and the page address.

Report anything that is confusing, even if it works. Say how bad it is: **Blocks** (you cannot go on), **Serious** (wrong result, money or privacy) or **Small** (text, look).

## All processes

| Code | Process | Tests | Who |
|---|---|---|---|
| PUB | [Public site](#pub-public-site) | 11 | Visitor |
| LANG | [Arabic, currency and phone](#lang-arabic-currency-and-phone) | 7 | Visitor, Parent |
| ACC | [Accounts and sign-in](#acc-accounts-and-sign-in) | 6 | Visitor, Parent |
| TUT | [Tutor application and approval](#tut-tutor-application-and-approval) | 8 | Visitor, Admin, Tutor |
| DOC | [Tutor documents and verification](#doc-tutor-documents-and-verification) | 12 | Tutor, Admin |
| HOM | [Home page after sign-in](#hom-home-page-after-sign-in) | 3 | Parent, Tutor |
| ASM | [Free assessment](#asm-free-assessment) | 5 | Parent, Admin |
| CLS | [Live class](#cls-live-class) | 8 | Parent, Tutor, Admin |
| REP | [Report, homework and review](#rep-report-homework-and-review) | 10 | Tutor, Parent, Admin |
| PKG | [Package and paid lessons](#pkg-package-and-paid-lessons) | 9 | Parent, Tutor |
| NOS | [Someone does not come](#nos-someone-does-not-come) | 3 | Parent, Tutor, Admin |
| BID | [Request, bids and choosing a tutor](#bid-request-bids-and-choosing-a-tutor) | 9 | Parent, Admin, Tutor |
| CALL | [Call me](#call-call-me) | 3 | Parent, Admin |
| CRS | [Live group courses](#crs-live-group-courses) | 4 | Admin, Parent, Tutor |
| MON | [Money: disputes, refunds and tutor pay](#mon-money-disputes-refunds-and-tutor-pay) | 7 | Parent, Admin, Tutor |
| ADM | [Admin area](#adm-admin-area) | 9 | Admin |
| SEC | [Messages, support and access](#sec-messages-support-and-access) | 7 | Parent, Tutor, Admin, Visitor |

```mermaid
flowchart TD
  A["Tutor applies, sends documents and is published"] --> B["Tutor opens times"]
  B --> C["Parent books a free assessment"]
  B --> D["Parent posts a request, tutors bid"]
  D --> C
  C --> E["Class"]
  E --> F["Report and homework"]
  F --> G["Parent pays"]
  G --> H["Paid lessons"]
  H --> I["24-hour review"]
  I --> J["Tutor is paid"]
```

## PUB. Public site

Do these signed out, in a private window. The first page must explain the service to a family that has never seen it.

### PUB-1 Home page opens

**Who:** Visitor

1. Open the site address.
2. Scroll slowly from top to bottom.

<img src="test-guide/images/home.webp" alt="Home page" width="800">

**You should see**

- The TutorsHubs logo, a slider, the trust line, how it works, a periodic report example, tutors and packages.
- No empty boxes, broken pictures or overlapping text.

Result: ☐ Working ☐ Not working ☐ Not tested

### PUB-2 Slider

**Who:** Visitor

1. On a computer, wait on the home page without touching it.
2. Then press one of the slide names under the slider.

**You should see**

- The slide changes about every 8 seconds.
- After you press a name, that slide stays and the slider stops moving by itself.

Result: ☐ Working ☐ Not working ☐ Not tested

### PUB-3 Animations

**Who:** Visitor

1. On a computer, move the mouse over the main button and the cards.
2. Scroll down, then press the arrow button at the bottom corner.

**You should see**

- Effects are smooth and never cover text.
- Sections appear as you scroll. The arrow brings you back to the top.

Result: ☐ Working ☐ Not working ☐ Not tested

### PUB-4 Menus

**Who:** Visitor

1. Open **Tutors** and **Packages** in the top menu, and press each link.

**You should see**

- Both menus open and every link in them works. Search has its own tests, PUB-9 to PUB-11.

Result: ☐ Working ☐ Not working ☐ Not tested

### PUB-5 Tutor list and filters

**Who:** Visitor

1. Open **Tutors**.
2. Use each filter: female tutors, curriculum, subject, grade, country, price.
3. Clear the filters.

<img src="test-guide/images/pub-tutors.webp" alt="Tutor list" width="800">

**You should see**

- The list changes with each filter. Clearing brings all tutors back.

Result: ☐ Working ☐ Not working ☐ Not tested

### PUB-6 Tutor profile and calendar

**Who:** Visitor

1. Open a tutor from the list.
2. Move the calendar to the next month and switch to **Week** and **Day**.

<img src="test-guide/images/profile.webp" alt="Tutor profile" width="480">

**You should see**

- The profile shows subjects, checks, price and a calendar with open times in green.
- On the test copy the tutors are marked as sample profiles. This is correct.

Result: ☐ Working ☐ Not working ☐ Not tested

### PUB-7 Country and exam pages

**Who:** Visitor

1. Open these addresses after the site name: `/ksa`, `/uae`, `/qatar`, `/kuwait`, `/oman`, `/bahrain`, `/igcse-tutors`, `/ib-tutors`, `/qudurat-tutors`, `/tahsili-tutors`, `/pakistani-tutors`, `/mock-bootcamp`.

<img src="test-guide/images/pub-ksa.webp" alt="Saudi Arabia page" width="800">

**You should see**

- Every page opens with its own title and text.
- `/ksa`, `/qudurat-tutors` and `/tahsili-tutors` open in Arabic for a first-time visitor. `/uae` shows prices in AED.

Result: ☐ Working ☐ Not working ☐ Not tested

### PUB-8 Wrong address

**Who:** Visitor

1. Open the site address followed by `/abc123`.

**You should see**

- A "Page not found" page with a way back to the home page.

Result: ☐ Working ☐ Not working ☐ Not tested

### PUB-9 Search by subject

**Who:** Visitor · On a computer

1. Press the magnifier at the top and type `maths`.
2. Clear it and type `physics`, then `chemistry`.

<img src="test-guide/images/search.webp" alt="Search for maths with two tutors" width="800">

**You should see**

- `maths` and `physics` show Staging Tutor One and Staging Tutor Two, with the number of results at the bottom.
- `chemistry` says **No results**, unless your team has published a chemistry tutor.

Result: ☐ Working ☐ Not working ☐ Not tested

### PUB-10 Search opens the tutor

**Who:** Visitor · On a computer

1. Search for `staging tutor two` and press the result.
2. Open the address `/ksa`, search for `staging tutor one` and press the result.

<img src="test-guide/images/search-open.webp" alt="The chosen tutor's card has a coloured frame" width="800">

**You should see**

- The page moves to the card of that tutor. The card has a coloured frame for about two seconds.
- It works the same from `/ksa`, which opens in Arabic.

Result: ☐ Working ☐ Not working ☐ Not tested

### PUB-11 Search with the keyboard

**Who:** Visitor · On a computer

1. Press **/** on the keyboard. Type `packages` and press **Enter**.
2. Press **Ctrl** and **K** together. Look at the list before you type.
3. Type `maths`, press the down arrow, then **Esc**.

**You should see**

- **/** and **Ctrl K** both open the search. **Enter** opens the **Packages** part of the home page.
- The earlier search `packages` is shown under **Recent**.
- The arrow moves the coloured line to the next result. **Esc** closes the search.

Result: ☐ Working ☐ Not working ☐ Not tested

## LANG. Arabic, currency and phone

The site must work the same in both languages and on a phone.

### LANG-1 First visit from Saudi Arabia

**Who:** Visitor

1. Set the computer time zone to Riyadh.
2. Open the site in a new private window.

<img src="test-guide/images/home-riyadh.webp" alt="Home page in Arabic" width="800">

**You should see**

- The site opens in Arabic, from right to left.

Result: ☐ Working ☐ Not working ☐ Not tested

### LANG-2 First visit from Dubai

**Who:** Visitor

1. Set the time zone to Dubai (Abu Dhabi, Muscat).
2. Open the site in a new private window.

**You should see**

- The site opens in English with prices in AED.

Result: ☐ Working ☐ Not working ☐ Not tested

### LANG-3 Your choice is kept

**Who:** Visitor

1. Change the language and the currency at the top.
2. Reload the page and open two other pages.

**You should see**

- Your language and currency stay the same.

Result: ☐ Working ☐ Not working ☐ Not tested

### LANG-4 Arabic screens

**Who:** Parent

1. Sign in as the parent and switch to Arabic.
2. Open every item in the menu.

**You should see**

- Menus, buttons and forms are in Arabic and read from right to left.
- Note any English sentence that is left. Names and texts typed by users stay as typed.

Result: ☐ Working ☐ Not working ☐ Not tested

### LANG-5 Site on a phone

**Who:** Visitor

1. Open the site on a real phone.
2. Open **Menu** and try each link.

<img src="test-guide/images/phone-menu.webp" alt="Menu on a phone" width="390">

**You should see**

- Text is readable without zooming. Nothing goes outside the screen sideways.

Result: ☐ Working ☐ Not working ☐ Not tested

### LANG-6 Dashboard on a phone

**Who:** Parent

1. Sign in on the phone as the parent.
2. Open Home, Lessons, Reports and Payments.

<img src="test-guide/images/phone-dash.webp" alt="Parent home on a phone" width="390">

**You should see**

- Home shows the next class first, then the week and the homework. Nothing goes past the side of the screen.
- All menu items can be reached. Buttons are large enough to press with a finger.

Result: ☐ Working ☐ Not working ☐ Not tested

### LANG-7 Search in Arabic

**Who:** Visitor · On a computer

1. Press **AR**, open the search and type `رياضيات`.
2. Clear it and type `maths`.
3. Go back to **EN** and type `رياضيات`.

<img src="test-guide/images/search-ar.webp" alt="Arabic search with two tutors" width="800">

**You should see**

- All three searches show the same two staging tutors.
- In Arabic the search window runs from right to left.
- On a phone there is no search button yet. This is known, so do not report it.

Result: ☐ Working ☐ Not working ☐ Not tested

## ACC. Accounts and sign-in

Use made-up names and addresses that end in `@example.com`. The test copy sends no email.

### ACC-1 Parent signs up

**Who:** Visitor

1. Press **Sign in**, then **Parent or student**.
2. Fill in name, email, WhatsApp number and password.
3. Press **Create account**.

<img src="test-guide/images/signup.webp" alt="Parent sign-up form" width="800">

**You should see**

- Beside the form: **Together, we build a generation of innovators.** and four steps, from **Sign up free** to **Periodic reports**. On a phone the headline is above the form and the steps are below it.
- After you choose **Tutor**, an example request takes their place.
- The account opens and asks **Who will be learning?**.

Result: ☐ Working ☐ Not working ☐ Not tested

### ACC-2 Add a student

**Who:** Parent

1. Type the student's first name.
2. Choose the curriculum and answer the questions that follow.
3. Press **Save student**.

<img src="test-guide/images/student-form.webp" alt="Student form" width="800">

**You should see**

- The student is listed under **More**, **Students**.
- The student is filled in for you in later requests.

Result: ☐ Working ☐ Not working ☐ Not tested

### ACC-3 Sign in and sign out

**Who:** Parent

1. Sign out.
2. Sign in with a wrong password.
3. Sign in with the right password.

<img src="test-guide/images/signin-wrong.webp" alt="Message after a wrong password" width="800">

**You should see**

- The wrong password shows a clear message and does not open the account.
- The right password opens the parent home page.
- After too many wrong passwords the account waits 15 minutes. Do not try this on a shared test account.

Result: ☐ Working ☐ Not working ☐ Not tested

### ACC-4 Same email twice

**Who:** Visitor

1. Try to sign up again with an email that already has an account.

**You should see**

- The site refuses and tells you what to do. It must not open the other account.

Result: ☐ Working ☐ Not working ☐ Not tested

### ACC-5 Forgot password page

**Who:** Visitor

1. On the sign-in page press **Forgot password?**, type an email and send it.

**You should see**

- A confirmation is shown. It must not say whether the email has an account.
- No email arrives on the test copy.

Result: ☐ Working ☐ Not working ☐ Not tested

### ACC-6 Change password

**Who:** Parent

1. Open **More**, **Settings** and change the password.
2. Sign out and sign in with the new one.
3. Change it back if you use a shared test account.

<img src="test-guide/images/p-settings.webp" alt="Settings" width="800">

**You should see**

- The old password stops working and the new one works.

Result: ☐ Working ☐ Not working ☐ Not tested

## TUT. Tutor application and approval

A new person applies, sends documents, gives a demo lesson and is published.

**Order:** do TUT-1, then DOC-1 to DOC-10 in the next section, then come back to TUT-2.

### TUT-1 Tutor signs up and applies

**Who:** Visitor

1. Press **Sign in**, then **Tutor**, and create a tutor account.
2. The home page opens. Look at the five steps, then press **Fill in the form**.
3. Fill in the form and tick the last box about private lesson rules. Send it.

<img src="test-guide/images/doc-account.webp" alt="Tutor home page right after sign-up" width="800">

<img src="test-guide/images/newt-form.webp" alt="Tutor application form" width="480">

<img src="test-guide/images/doc-home.webp" alt="Tutor home asks for the documents" width="800">

**You should see**

- Right after sign-up the home page says **Your account is ready**. **Account created** has a tick, and the next steps are **Documents**, **Admin review**, **Demo lesson** and **Published**.
- **Application received** is shown, with the button **Upload your documents**.
- The tutor home page then has the button **Upload your documents**. The word "pending" is not on the tutor's home page or on **My application**.
- The tutor is not in the public tutor list.

Result: ☐ Working ☐ Not working ☐ Not tested

### TUT-2 Admin completes the checks

**Who:** Admin

1. Do DOC-1 to DOC-10 first. Recording the demo lesson already accepts the tutor.
2. Open **Tutors** and then **Tutor checks** on the application.
3. Tick **Live teaching check** and press **Save checks**.

<img src="test-guide/images/a-checks.webp" alt="Tutor checks in the admin area" width="800">

**You should see**

- **Identity**, **Qualifications** and **Demo lesson** are already ticked. They follow the documents and the demo result.
- After saving, the line says **Tutor checks · 4/4**.

Result: ☐ Working ☐ Not working ☐ Not tested

### TUT-3 Admin publishes the profile

**Who:** Admin

1. Open **Publish verified profile**.
2. Fill in the bio, languages, both fees and the grades. Tick the consent box.
3. Press **Publish to directory**.

<img src="test-guide/images/a-publish.webp" alt="Publish form" width="800">

**You should see**

- The tutor appears in the public tutor list, with the four checks on the profile.
- The admin and the tutor both see **Published** on the timeline.
- The tutor's application page says **Your profile is live and families can book you.**

Result: ☐ Working ☐ Not working ☐ Not tested

### TUT-4 Tutor opens times

**Who:** Tutor

1. Open **My times**.
2. Press a day, choose the times and, if you want, repeat them every week.
3. Save.

<img src="test-guide/images/t-times-day.webp" alt="Choosing times for a day" width="800">

**You should see**

- The times show as open in the tutor's calendar and on the public profile.

Result: ☐ Working ☐ Not working ☐ Not tested

### TUT-5 Tutor removes a time

**Who:** Tutor

1. Remove one open time that nobody has booked.

**You should see**

- It disappears from the public profile too.

Result: ☐ Working ☐ Not working ☐ Not tested

### TUT-6 Tutor applies without an account

**Who:** Visitor and Admin

1. Signed out, open **Teach with us** and send an application with a new email.
2. Follow **Create a tutor account** on the confirmation and sign up with the same email.
3. Admin: open **Tutors**, find the application and press **Connect account**.
4. Tutor: open **More**, **My application** and upload the documents. Then go on as in DOC-5 to DOC-10, TUT-2 and TUT-3.

<img src="test-guide/images/a-connect.webp" alt="Connecting an account" width="800">

**You should see**

- The confirmation tells the person to create a tutor account.
- Before the account is connected, the admin sees **No account connected** and cannot publish. The tutor cannot upload documents.
- After connecting, the tutor sees **Upload your documents** on their home page.

Result: ☐ Working ☐ Not working ☐ Not tested

### TUT-7 Families see what was checked

**Who:** Visitor · After TUT-3

1. Open **Tutors** and look at the card of the tutor you published in TUT-3.
2. Open the tutor's profile page and press **How we verified this tutor**.
3. Close the window, press **AR** and open it again.
4. Open the page of **Staging Tutor One**.

<img src="test-guide/images/trust-tutor.webp" alt="Tutor page with badges, checks and the date" width="600">

<img src="test-guide/images/trust-dialog.webp" alt="What we checked window" width="480">

**You should see**

- The card and the page show **Verified Tutor**. The page also has the four ticks and **Verified on** with a date.
- The window **What we checked** has a date for each check. It shows no ID number, no permit number and no file.
- In Arabic the window runs from right to left and nothing is cut off.
- Staging Tutor One says **Sample profile** and has no badges and no button. This is correct.

Result: ☐ Working ☐ Not working ☐ Not tested

### TUT-8 Permit and police certificate badges

**Who:** Admin and Visitor · After TUT-3, with a tutor whose only country is Saudi Arabia

1. Admin: open **Tutors**, then **Permit and police certificate badges** on the tutor you published.
2. Enter a last day next year for **Police certificate** and press **Save with this last day**. Do the same for **Saudi freelance document**.
3. Visitor: reload the tutor's page and open **How we verified this tutor**.
4. Admin: press **Remove** on **Police certificate**. Visitor: reload the page.

<img src="test-guide/images/a-papers.webp" alt="Two papers with their last day" width="640">

**You should see**

- After saving, the line says **badge shown**. A day in the past cannot be chosen.
- The tutor's page shows **Background Check on file** and **Freelance document on file**, without the last day or a number.
- The UAE permit is not offered for a tutor in Saudi Arabia.
- After **Remove**, the police certificate badge is gone.

Result: ☐ Working ☐ Not working ☐ Not tested

## DOC. Tutor documents and verification

Use the new tutor from TUT-1. **Use made-up files only, never a real ID or bank letter.** Any picture or PDF with the words "Sample ID" is enough.

Do each test in English. Then press **العربية** at the top and compare the screen with the line "In Arabic".

The tutor sees five steps:

| Step | English | Arabic | What moves it on |
|---|---|---|---|
| 1 | Account created | تم إنشاء الحساب | Done at sign-up |
| 2 | Documents | المستندات | All four required documents are uploaded |
| 3 | Admin review | مراجعة الإدارة | The admin verifies all four |
| 4 | Demo lesson | الحصة التجريبية | The admin records that the tutor passed |
| 5 | Published | منشور | The admin publishes the profile |

The admin sees six:

| Step | English | Arabic | What moves it on |
|---|---|---|---|
| 1 | Applied | تم التقديم | The tutor sends the application |
| 2 | Documents submitted | إرسال المستندات | All four required documents are uploaded |
| 3 | Under review | قيد المراجعة | The admin verifies all four |
| 4 | Demo lesson | الحصة التجريبية | The admin records that the tutor passed |
| 5 | Approved | مقبول | The application is accepted. This happens with step 4 |
| 6 | Published | منشور | The admin publishes the profile |

### DOC-1 Upload page and consent

**Who:** Tutor

1. Press **Upload your documents** on the home page, or open **More**, **My application**.
2. Before ticking anything, try to press **Upload** on a card.
3. Tick the consent box.

<img src="test-guide/images/doc-upload.webp" alt="Upload page with five cards" width="800">

**You should see**

- Five cards: **ID or passport**, **Degree**, **Proof of teaching**, **Bank letter with IBAN** and **Intro video**. The video says **Optional**, the others **Not uploaded**.
- **Account created** has a tick, the timeline is on step 2, **Documents**, and the label says **0 of 4 uploaded**.
- **Upload** works only after the consent box is ticked.
- The hint on the ID card fits the country in the application, for example Iqama for Saudi Arabia.

**In Arabic:** the title is **التحقق من حسابك**. The cards are **الهوية أو جواز السفر**, **الشهادة الجامعية**, **إثبات الخبرة التدريسية**, **خطاب بنكي يحمل الآيبان** and **فيديو تعريفي**.

Result: ☐ Working ☐ Not working ☐ Not tested

### DOC-2 Files that must be refused

**Who:** Tutor

1. On a document card, choose a Word file or a text file. If the window hides it, choose **All files**.
2. Rename a text file to `test.pdf` and choose it.
3. Choose a PDF or picture larger than 8 MB.
4. On the video card, choose a video longer than 2 minutes, then one larger than 40 MB.

**You should see**

- Each file is refused with a message on its card. Nothing is saved.
- Wrong type: **Choose a PDF, JPEG or PNG file.**
- Too large: **This file is larger than 8 MB. Choose a smaller one.**
- Too long: **This video is longer than 2 minutes. Cut it and try again.**

**In Arabic:** **اختر ملف PDF أو JPEG أو PNG.**, **حجم الملف أكبر من ٨ ميغابايت. اختر ملفاً أصغر.** and **مدة الفيديو أكثر من دقيقتين. اختصره وحاول مجدداً.**

Result: ☐ Working ☐ Not working ☐ Not tested

### DOC-3 Tutor sends the four documents

**Who:** Tutor

1. Upload a file on three of the four required cards.
2. Press **Replace file** on one of them and choose another file.
3. Upload the fourth.

**You should see**

- Each card shows the file name and **In review**. After three files the label says **3 of 4 uploaded**.
- After the fourth the timeline moves to **Admin review**: "We have your documents. A review usually takes 24 to 48 hours."
- The admin gets one notification: **A tutor sent all documents for review**.

**In Arabic:** the card says **قيد المراجعة**, the button **استبدال الملف**, and the admin notification **أرسل معلم كل مستنداته للمراجعة**.

Result: ☐ Working ☐ Not working ☐ Not tested

### DOC-4 Optional intro video

**Who:** Tutor

1. Upload an MP4 or WebM video of up to 2 minutes and 40 MB.

**You should see**

- The video card says **In review**.
- The four documents alone are enough: the timeline moved to **Admin review** without the video.
- Families never see this video, also after publishing. Only the admin can play it.

**In Arabic:** the card is **فيديو تعريفي** and says **اختياري** before the upload.

Result: ☐ Working ☐ Not working ☐ Not tested

### DOC-5 Admin opens the files

**Who:** Admin

1. Open **Tutors**. The application is under **Tutor applications**.
2. Press **Open** on each document. A PDF opens in a new tab.
3. Press **Access log**.

<img src="test-guide/images/doc-viewer.webp" alt="Admin looks at a document" width="800">

**You should see**

- The application waiting for review is above those that still miss documents. Its label says **Review the documents**.
- Pictures and the video open on the page, with the line **Private. Every opening is recorded with your name.**
- The log lists who uploaded and who opened each file, with the time.

**In Arabic:** **راجع المستندات**, **فتح** and **سجل الاطلاع**.

Result: ☐ Working ☐ Not working ☐ Not tested

### DOC-6 Admin verifies a document

**Who:** Admin

1. Press **Mark as verified** on **ID or passport**.

**You should see**

- The document says **Verified** for the admin and, within 30 seconds, for the tutor.
- The tutor can no longer replace this file.

**In Arabic:** the button is **اعتماد** and the label **تم التحقق**.

Result: ☐ Working ☐ Not working ☐ Not tested

### DOC-7 Admin sends a document back

**Who:** Admin

1. Press **Send back** on **Degree**.
2. Choose **Other** and try to send it without a note.
3. Choose **The name does not match the ID**, write a short note and press **Send back to the tutor**.

<img src="test-guide/images/doc-review.webp" alt="Sending a document back with a reason" width="800">

**You should see**

- **Other** needs a note of at least 5 letters. With the other reasons the note is optional.
- The document says **Upload again** and the application **Waiting for a new file**.

**In Arabic:** **إعادة**, **السبب**, **إعادة إلى المعلم** and **بانتظار ملف جديد**.

Result: ☐ Working ☐ Not working ☐ Not tested

### DOC-8 Tutor sends a new file

**Who:** Tutor

1. Open the notification **A document needs a new file. See the reason.**
2. Read the reason on the **Degree** card.
3. Press **Replace file** and choose a new file.

<img src="test-guide/images/doc-sent-back.webp" alt="Tutor sees why the degree was sent back" width="800">

**You should see**

- The label says **Action needed** and the timeline is back on **Documents**.
- The card shows the reason and the note. Only this card asks for a new file.
- After the upload the card says **In review** and the timeline is on **Admin review** again.

**In Arabic:** **مطلوب إجراء**, **أعد الرفع** and **الاسم لا يطابق الهوية**. The note stays in the language the admin typed.

Result: ☐ Working ☐ Not working ☐ Not tested

### DOC-9 Publishing stays closed

**Who:** Admin

1. Before all documents are verified, change the status of the application to **accepted** and confirm.
2. Look for **Publish verified profile**.
3. In a private window, look for the tutor under **Tutors**.

**You should see**

- There is no **Publish verified profile**. Instead: **Publishing opens once the four documents are verified and the demo lesson is recorded.**
- The tutor is not in the public list.
- The tutor can already open **Find jobs**, because **accepted** opens bidding. This is how it works today.

**In Arabic:** **يُتاح النشر بعد التحقق من المستندات الأربعة وتسجيل الحصة التجريبية.**

Result: ☐ Working ☐ Not working ☐ Not tested

### DOC-10 Demo lesson is recorded

**Who:** Admin

1. Press **Mark as verified** on the other three required documents.
2. Hold the demo lesson with the tutor outside this page, for example in a video call.
3. Press **Demo lesson passed** and confirm.

<img src="test-guide/images/doc-demo.webp" alt="Recording the demo lesson" width="800">

**You should see**

- **Demo lesson passed** appears only after all four documents are verified.
- Before it is pressed, the tutor reads that the documents are verified and that we will contact them on WhatsApp. The site itself sends no WhatsApp message for this.
- After it, the application is **accepted**, the label says **Ready to publish** and **Publish verified profile** appears.
- The tutor gets the notification **You passed the demo lesson and are approved**.

**In Arabic:** the button is **اجتاز الحصة التجريبية** and the label **جاهز للنشر**.

Result: ☐ Working ☐ Not working ☐ Not tested

### DOC-11 Files stay private

**Who:** Tutor and Visitor

1. As the admin, open a PDF document and copy the address of the new tab.
2. Open this address in the browser where the tutor is signed in.
3. Open it in a private window without signing in.

**You should see**

- Both are refused. Only an admin can open the file, not even the tutor who sent it.
- The public profile shows the checks, but no document, file name or IBAN.

Result: ☐ Working ☐ Not working ☐ Not tested

### DOC-12 Arabic on a phone

**Who:** Tutor and Admin

1. On a phone, open **My application** as the tutor and press **العربية**.
2. Read each card and scroll to the end.
3. Do the same as the admin under **Tutors**.

<img src="test-guide/images/doc-phone-ar.webp" alt="Tutor documents in Arabic on a phone" width="390">

**You should see**

- The page reads from right to left. The tutor's five steps stand one below the other.
- Nothing goes outside the screen sideways. Buttons are easy to press.
- All text is Arabic, except file names and notes that people typed.

**In Arabic:** the menu item is **طلب التدريس**.

Result: ☐ Working ☐ Not working ☐ Not tested

## HOM. Home page after sign-in

The homework part has its own tests, REP-8 and REP-9. The admin's classes are in ADM-9.

### HOM-1 Parent's home page

**Who:** Parent · Best after a package is paid and lessons are booked

1. Sign in and look at **Home** from top to bottom.
2. Under **Next 7 days**, press a day that has a number, then a day without one.
3. Press each of the four boxes with a number and come back.

<img src="user-guide/images/parent-home.webp" alt="Parent's home page" width="800">

**You should see**

- The large card shows your next class with student, tutor, day and time. If no class is booked, it says so and has a button to book one.
- The chosen day lists its classes. Without a class it says that there is none.
- The numbers match the pages they open: classes, homework to do, lessons left to book and the average mark.

Result: ☐ Working ☐ Not working ☐ Not tested

### HOM-2 Tutor's home page

**Who:** Tutor

1. Sign in and compare **Home** with **Lessons**, **Reports** and **Find jobs**.
2. Press each of the four boxes and come back.

<img src="user-guide/images/tutor-home.webp" alt="Tutor's home page" width="800">

**You should see**

- The next class is the largest card. **Start class** appears in it from 10 minutes before the time.
- The numbers match: classes in the next 7 days, reports to write, homework to mark, and bids left out of 10.
- The family's phone number and email address are nowhere on the page.

Result: ☐ Working ☐ Not working ☐ Not tested

### HOM-3 Home page in Arabic and on a phone

**Who:** Parent, then Tutor

1. On a phone, sign in and press **العربية**.
2. Scroll down slowly to the end.

<img src="test-guide/images/phone-home-ar.webp" alt="Parent's home page in Arabic on a phone" width="390">

**You should see**

- Everything runs from right to left and no English sentence is left, apart from names.
- Nothing goes past the side of the screen and no text covers other text.
- The homework shows one column at a time, with buttons to change the column.

Result: ☐ Working ☐ Not working ☐ Not tested

## ASM. Free assessment

The main path of the site. Every family starts here.

### ASM-1 Parent books with a tutor

**Who:** Parent

1. Open **Tutors** and choose **Staging Tutor One**.
2. Choose an open time. For the class tests below, take the next full hour.
3. Choose the student and press **Book free assessment**.

<img src="test-guide/images/book-form.webp" alt="Booking a free assessment" width="800">

<img src="test-guide/images/p-home-booked.webp" alt="Parent home after booking" width="800">

**You should see**

- The booking is confirmed and appears under **Lessons** and on the home page.
- The tutor sees it on their home page.

Result: ☐ Working ☐ Not working ☐ Not tested

### ASM-2 No second free assessment

**Who:** Parent

1. Try to book another free assessment with the same tutor for the same student.

**You should see**

- The site refuses: "This student already has a free assessment with this tutor."

Result: ☐ Working ☐ Not working ☐ Not tested

### ASM-3 Two families, one time

**Who:** Parent

1. Open the same tutor in two browsers, signed in as two parents.
2. Both choose the same time. Book in the first, then in the second.

**You should see**

- The first booking works. The second is refused and must choose another time.

Result: ☐ Working ☐ Not working ☐ Not tested

### ASM-4 Request without a time

**Who:** Parent

1. Open `/igcse-tutors` and press **Book Free Assessment**.
2. Fill in the form and press **Confirm assessment request**.

<img src="test-guide/images/assess-form.webp" alt="Assessment request form" width="480">

**You should see**

- **Assessment request received** is shown.

Result: ☐ Working ☐ Not working ☐ Not tested

### ASM-5 Admin gives a tutor and time

**Who:** Admin

1. Open **Lessons** and find the pending request.
2. Open **Set tutor and time**, choose the tutor and an open time.
3. Press **Book this assessment**.

<img src="test-guide/images/a-assign.webp" alt="Set tutor and time" width="800">

**You should see**

- The parent and the tutor both see the lesson with its time.

Result: ☐ Working ☐ Not working ☐ Not tested

## CLS. Live class

Needs two devices, each with a camera and microphone. Use headphones, or keep the devices in separate rooms. **This process has never been run on two real devices, so test it with the most care.**

### CLS-1 Student cannot enter first

**Who:** Parent

1. Before the tutor starts, open the lesson as the parent.

<img src="test-guide/images/class-parent-wait.webp" alt="Parent waits for the tutor" width="800">

**You should see**

- There is no working join button. The page says to wait for the tutor.

Result: ☐ Working ☐ Not working ☐ Not tested

### CLS-2 Tutor starts the class

**Who:** Tutor

1. From 10 minutes before the time, press **Start class** on the home page.
2. Allow the camera and microphone.

<img src="test-guide/images/class-tutor-start.webp" alt="Tutor can start the class" width="800">

**You should see**

- The class room opens and the tutor sees their own picture.
- Earlier than 10 minutes before, the class cannot be started.

Result: ☐ Working ☐ Not working ☐ Not tested

### CLS-3 Student joins

**Who:** Parent

1. Press **Join class** on the second device.

<img src="test-guide/images/class-parent-join.webp" alt="Parent can join" width="800">

<img src="test-guide/images/classroom.webp" alt="Class room" width="800">

**You should see**

- Both sides see and hear each other clearly.
- The parent got a notification that the class started.

Result: ☐ Working ☐ Not working ☐ Not tested

### CLS-4 Tools in the class

**Who:** Tutor and Parent

1. Turn the microphone and camera off and on.
2. Share the screen.
3. Draw on the whiteboard from both sides.
4. Open **Messages** and send a message.

**You should see**

- The other side sees each change within a few seconds.

Result: ☐ Working ☐ Not working ☐ Not tested

### CLS-5 Recording needs both sides

**Who:** Tutor and Parent

1. Open **Recording preferences** in the class. Agree on one side only, then on both sides.

**You should see**

- Nothing can be recorded until both sides agreed. Taking the consent back deletes the recordings.

Result: ☐ Working ☐ Not working ☐ Not tested

### CLS-6 Connection lost

**Who:** Parent

1. During the class, reload the page or turn Wi-Fi off for 20 seconds.

**You should see**

- The student can come back to the same class.

Result: ☐ Working ☐ Not working ☐ Not tested

### CLS-7 Parent and admin watch

**Who:** Parent and Admin

1. As the parent on a third device or browser, press **Watch as parent**.
2. As the admin, open **Home** and look at **Classes to watch**.

<img src="test-guide/images/class-admin-watch.webp" alt="Admin sees the running class" width="800">

**You should see**

- The parent watches without a camera or microphone.
- The admin sees the class under **On now**, with the label **Live**.

Result: ☐ Working ☐ Not working ☐ Not tested

### CLS-8 Class ends

**Who:** Tutor

1. Leave the class as the tutor.

**You should see**

- The lesson shows as finished and the tutor is asked for the report.

Result: ☐ Working ☐ Not working ☐ Not tested

## REP. Report, homework and review

### REP-1 Tutor writes the report

**Who:** Tutor

1. Press **Write report** on the home page.
2. Fill in the subject, strengths and next steps.
3. Press **Complete and share report**.

<img src="test-guide/images/t-report.webp" alt="Lesson report form" width="800">

**You should see**

- The report is saved. The parent gets a notification and can read it.

Result: ☐ Working ☐ Not working ☐ Not tested

### REP-2 Tutor gives homework

**Who:** Tutor

1. On the same lesson choose a due date, write the instructions and press **Assign homework**.

<img src="test-guide/images/t-homework.webp" alt="Homework form" width="800">

**You should see**

- The parent sees the homework with its due date.

Result: ☐ Working ☐ Not working ☐ Not tested

### REP-3 Student answers

**Who:** Parent

1. Open **Reports**, write an answer and press **Submit answer**.

<img src="test-guide/images/p-report.webp" alt="Report, rating and homework for the parent" width="800">

**You should see**

- The tutor sees the answer.

Result: ☐ Working ☐ Not working ☐ Not tested

### REP-4 Tutor gives a mark

**Who:** Tutor

1. Open the lesson, give a score and feedback and save it.

<img src="test-guide/images/t-grade.webp" alt="Giving a score" width="800">

**You should see**

- The parent sees the score and the feedback.

Result: ☐ Working ☐ Not working ☐ Not tested

### REP-5 Parent rates the lesson

**Who:** Parent

1. Choose the stars, write a short review and press **Submit anonymous rating**.

**You should see**

- The rating is saved. The text is not public yet.

Result: ☐ Working ☐ Not working ☐ Not tested

### REP-6 Admin checks the review

**Who:** Admin

1. Open **More**, **Reviews**.
2. Press **Publish review** on one review and **Hide review** on another.

<img src="test-guide/images/a-review.webp" alt="Review moderation" width="800">

**You should see**

- Only the published review appears on the tutor's public profile, without the parent's name.

Result: ☐ Working ☐ Not working ☐ Not tested

### REP-7 Periodic report

**Who:** Parent · **Day 2**

1. Open **Reports** and look at the periodic report.
2. If there are lessons in two different weeks, press the arrows to change the week.

<img src="test-guide/images/p-reports-full.webp" alt="Reports page with the periodic report first" width="480">

**You should see**

- Lessons, homework and scores match what really happened in that week, Sunday to Saturday.
- The current week says **This week so far**. With two weeks of marked homework, the change from the week before is shown.
- An arrow is grey when there is no earlier or later week.

Result: ☐ Working ☐ Not working ☐ Not tested

### REP-8 Homework on the tutor's home page

**Who:** Tutor · Needs a lesson with a report

1. Open **Home** and find **Homework**.
2. Under **To give**, press **Give homework** on a lesson, write the task and a due date, and save.
3. After the parent has answered (REP-9), press **Mark it** under **To mark**, then give a score and feedback.

<img src="test-guide/images/t-home-homework.webp" alt="Tutor's homework in four columns" width="800">

**You should see**

- The columns are **To give**, **With the student**, **To mark** and **Marked**, each with a count.
- After each step the window closes, a short message appears and the card moves to the next column.
- A link, email address or phone number in the text is refused, with the reason, and your text stays in the box.

Result: ☐ Working ☐ Not working ☐ Not tested

### REP-9 Homework on the parent's home page

**Who:** Parent

1. Open **Home** and press **Write the answer** under **To do**. Send an answer.
2. After the tutor has marked it, open **Home** again.
3. If you have two students, press each name above the homework.

<img src="test-guide/images/p-home-homework.webp" alt="Parent's homework in three columns" width="800">

**You should see**

- The card moves from **To do** to **With the tutor**, and then to **Marked** with the score.
- Homework that is due today or tomorrow says so. Homework past its date says **Overdue since**.
- Each name shows only that student's homework.

Result: ☐ Working ☐ Not working ☐ Not tested

### REP-10 Share and print the periodic report

**Who:** Parent · **Day 2**

1. Under the periodic report press **Share on WhatsApp**. Read the message, but do not send it.
2. Go back and press **Print / Save PDF** under the periodic report. Look at the preview.
3. Press **العربية** and look at the report again.

<img src="test-guide/images/p-weekly.webp" alt="Periodic report with the share and print buttons" width="800">

**You should see**

- WhatsApp opens with the report in English and Arabic. The numbers are the same as on the page.
- The preview has only the logo and this report, without the menu.
- In Arabic the labels and the numbers are Arabic. The tutor's own words stay as typed.

Result: ☐ Working ☐ Not working ☐ Not tested

## PKG. Package and paid lessons

Use a Moyasar **test** card only. Never type a real card. The Moyasar website lists its test cards.

### PKG-1 Parent pays for a package

**Who:** Parent

1. Open **Payments** and choose **Steady Progress**.
2. Press **Continue to payment** and pay with a test card.

<img src="test-guide/images/p-package.webp" alt="Choosing a package" width="800">

<img src="test-guide/images/package-paid.webp" alt="Package after payment" width="800">

**You should see**

- You come back to the site and see **Payment received** and 8 lessons left to book.

Result: ☐ Working ☐ Not working ☐ Not tested

### PKG-2 Payment refused

**Who:** Parent

1. Start another payment with a test card that is declined, or close the bank page.

**You should see**

- No package is added. You can try again.

Result: ☐ Working ☐ Not working ☐ Not tested

### PKG-3 Receipt

**Who:** Parent

1. Press **Receipt** on the package page.

<img src="test-guide/images/receipt.webp" alt="Receipt" width="480">

**You should see**

- A receipt opens with the right amount, date and order number.

Result: ☐ Working ☐ Not working ☐ Not tested

### PKG-4 Parent books lessons

**Who:** Parent

1. Choose a tutor on the package page.
2. Choose a time, choose **Weekly, 4 lessons** and press **Book lesson**.

<img src="test-guide/images/book-lessons.webp" alt="Booking package lessons" width="800">

**You should see**

- Four lessons appear under **Lessons**, one each week.
- The package now has 4 lessons left.

Result: ☐ Working ☐ Not working ☐ Not tested

### PKG-5 Move a lesson

**Who:** Parent

1. Open a lesson and press **Reschedule**. Choose another open time.

<img src="test-guide/images/lesson-card.webp" alt="Lesson with its buttons" width="800">

**You should see**

- Both sides see the new time. The old time is open again.

Result: ☐ Working ☐ Not working ☐ Not tested

### PKG-6 Cancel a lesson

**Who:** Parent

1. Press **Cancel booking** on another lesson and confirm.

**You should see**

- The lesson goes back to the package.

Result: ☐ Working ☐ Not working ☐ Not tested

### PKG-7 Too late to change

**Who:** Parent

1. Try to move or cancel a lesson less than 10 minutes before it starts.

**You should see**

- The site does not allow it.

Result: ☐ Working ☐ Not working ☐ Not tested

### PKG-8 Change tutor

**Who:** Parent

1. Book a lesson with **Staging Tutor Two**.
2. Open the lesson and choose **Change tutor**.

<img src="test-guide/images/change-tutor.webp" alt="No replacement for this lesson" width="800">

**You should see**

- Tutors with the same curriculum, grade and an open time are offered.
- For a female tutor only female tutors are offered. From Staging Tutor One you may see "No eligible replacement". This is correct.

Result: ☐ Working ☐ Not working ☐ Not tested

### PKG-9 Paid lesson is counted

**Who:** Tutor and Parent

1. Hold one paid lesson and stay in the class together for at least 40 minutes.
2. Write the report.

**You should see**

- The lesson is under parent review for 24 hours. The tutor sees it in **Earnings**.

Result: ☐ Working ☐ Not working ☐ Not tested

## NOS. Someone does not come

Book lessons for the next full hour. These tests need a wait of 15 minutes after the start time.

### NOS-1 Tutor did not come

**Who:** Parent

1. Do not start the class as the tutor.
2. 15 minutes after the start time, press **Tutor did not come** as the parent.

<img src="test-guide/images/absent-tutor.webp" alt="Parent reports the tutor" width="800">

**You should see**

- The lesson is cancelled and a paid lesson goes back to the package.
- The admin gets a notification.

Result: ☐ Working ☐ Not working ☐ Not tested

### NOS-2 Student did not come

**Who:** Tutor

1. Start the class as the tutor. Do not join as the student.
2. 15 minutes after the start time, press **Student did not come**.

<img src="test-guide/images/absent-student.webp" alt="Tutor reports the student" width="800">

**You should see**

- The class is closed. A paid lesson counts as used.
- The tutor is paid after the 24-hour review.

Result: ☐ Working ☐ Not working ☐ Not tested

### NOS-3 Admin gives the lesson back

**Who:** Admin

1. Within 24 hours open **Lessons** and press **Give the lesson back** on that lesson.

<img src="test-guide/images/a-lessons-absent.webp" alt="Give the lesson back" width="480">

**You should see**

- The lesson returns to the parent's package and the tutor is not paid for it.

Result: ☐ Working ☐ Not working ☐ Not tested

## BID. Request, bids and choosing a tutor

The second path: tutors compete for the family's request.

### BID-1 Parent posts a request

**Who:** Parent

1. Press **Post a request**. Choose the subject and the goal.
2. Choose the number of lessons, the highest budget and the first lesson time. Send it.

<img src="test-guide/images/request-1.webp" alt="Request, step 1" width="792">

<img src="test-guide/images/request-2.webp" alt="Request, step 2" width="480">

**You should see**

- **My requests** shows it as waiting for our review. Tutors do not see it yet.

Result: ☐ Working ☐ Not working ☐ Not tested

### BID-2 Admin publishes it

**Who:** Admin

1. Open **Requests**, read the request and press **Publish**.

<img src="test-guide/images/a-requests.webp" alt="Requests waiting for review" width="800">

**You should see**

- The status changes to **Published** and the message says how many tutors can see it. The button in the row is now **View**.
- Tutors who teach this subject see it under **Find jobs**.

Result: ☐ Working ☐ Not working ☐ Not tested

### BID-3 Tutors send bids

**Who:** Tutor

1. As both tutors, open **Find jobs** and then the request.
2. Fill in the price, the answer and the four-week plan. Press **Send bid**.
3. Also try a price above the family budget.

<img src="test-guide/images/t-bid.webp" alt="Bid form" width="792">

**You should see**

- Both bids are sent and each tutor has one bid less this month.
- A price above the budget is refused.

Result: ☐ Working ☐ Not working ☐ Not tested

### BID-4 Parent compares and shortlists

**Who:** Parent

1. Open the request, compare the bids and shortlist one.

<img src="test-guide/images/p-compare.webp" alt="Comparing bids" width="800">

**You should see**

- Price, plan and checks can be compared. The chosen tutor is marked **On your shortlist**.

Result: ☐ Working ☐ Not working ☐ Not tested

### BID-5 Video interview

**Who:** Parent and Tutor

1. Press **Invite to 15-minute video intro**. Join from both sides.

<img src="test-guide/images/p-shortlisted.webp" alt="Invite to interview or choose" width="600">

**You should see**

- Both sides see and hear each other.

Result: ☐ Working ☐ Not working ☐ Not tested

### BID-6 Parent chooses, tutor accepts

**Who:** Parent and Tutor

1. Parent: press **Choose this tutor**.
2. Tutor: open the job and accept it.

<img src="test-guide/images/t-accept.webp" alt="Tutor accepts the job" width="800">

**You should see**

- The parent sees that the tutor has 36 hours to answer.
- After the tutor accepts, the free assessment is in both calendars.

Result: ☐ Working ☐ Not working ☐ Not tested

### BID-7 Tutor declines

**Who:** Tutor

1. Repeat with a second request and decline it as the chosen tutor.

**You should see**

- The parent can choose another bid.

Result: ☐ Working ☐ Not working ☐ Not tested

### BID-8 Parent pays for the plan

**Who:** Parent

1. Hold the free assessment and share the report as the tutor.
2. As the parent press **Review and pay**, then **Pay for this plan**, with a test card.

<img src="test-guide/images/pay-plan.webp" alt="Plan of the chosen tutor" width="800">

**You should see**

- The plan is paid and its lessons can be booked with this tutor.

Result: ☐ Working ☐ Not working ☐ Not tested

### BID-9 Weekly progress

**Who:** Tutor and Parent

1. Tutor: open the job, write a note for week 1 and press **Share progress**.
2. Parent: press **Approve progress**.

<img src="test-guide/images/p-week.webp" alt="Parent approves the week" width="800">

**You should see**

- Week 1 counts as done for both sides.

Result: ☐ Working ☐ Not working ☐ Not tested

## CALL. Call me

For parents who want help on the phone instead of a form.

### CALL-1 Parent asks for a call

**Who:** Parent

1. Open **More**, **Call me**.
2. Type a phone number, choose the best time, add a note and press **Call me**.

<img src="test-guide/images/callme.webp" alt="Call me form" width="800">

**You should see**

- The page confirms that the team will call.

Result: ☐ Working ☐ Not working ☐ Not tested

### CALL-2 Admin writes the request

**Who:** Admin

1. Open **More**, **Calls** and press **Write the request**.
2. Fill in the request for the parent and send it.

<img src="test-guide/images/a-calls-1.webp" alt="Parents waiting for a call" width="800">

**You should see**

- The request goes straight to the tutors. The parent sees it under **My requests** and chooses the tutor.

Result: ☐ Working ☐ Not working ☐ Not tested

### CALL-3 No answer and close

**Who:** Admin

1. With two more call requests, press **No answer** on one and **Close without a request** on the other.

**You should see**

- The first stays in the list. The second is finished.

Result: ☐ Working ☐ Not working ☐ Not tested

## CRS. Live group courses

### CRS-1 Admin publishes a course

**Who:** Admin

1. Open **More**, **Live courses** and open **+ Create a course & batch**.
2. Fill in the title, tutor, first class, weeks, seats and price.
3. Press **Publish course**.

<img src="test-guide/images/a-course.webp" alt="Course form" width="800">

**You should see**

- The course appears for visitors and parents.

Result: ☐ Working ☐ Not working ☐ Not tested

### CRS-2 Parent enrols and pays

**Who:** Parent

1. Open **Live courses** and press **Enrol now**.
2. Choose the student, check the total and pay with a test card.

<img src="test-guide/images/course-enrol.webp" alt="Enrolment" width="480">

<img src="test-guide/images/course-enrolled.webp" alt="Course after payment" width="480">

**You should see**

- The course shows the student as enrolled, with a receipt. One seat less is left.

Result: ☐ Working ☐ Not working ☐ Not tested

### CRS-3 Group class

**Who:** Tutor and Parent

1. Publish a course whose first class is within the next hour, and enrol.
2. Tutor: press **Start class**. Student: press **Join class**.
3. Student: press **Raise hand**.

<img src="test-guide/images/group-tutor.webp" alt="Group class, tutor side" width="800">

**You should see**

- The student sees and hears the tutor.
- The student can speak only after the tutor opens the microphone.

Result: ☐ Working ☐ Not working ☐ Not tested

### CRS-4 Learning centre and study group

**Who:** Parent

1. On the **Live courses** page open **Learning centre** and look at the lessons and exams.
2. Open **+ Create a private study group** and press **Create invite link**.

**You should see**

- Both open without an error. The invite link works for a second parent.

Result: ☐ Working ☐ Not working ☐ Not tested

## MON. Money: disputes, refunds and tutor pay

The site must pay back and pay out the right amounts. Amounts below are for the 819 SAR package: one lesson is 102.38 SAR.

### MON-1 Parent reports a problem

**Who:** Parent

1. Within 24 hours of a paid lesson open **Payments**, then **Report issue** on the lesson.
2. Describe the problem and press **Freeze payment**.

<img src="test-guide/images/report-issue.webp" alt="Reporting a lesson" width="800">

**You should see**

- The lesson is marked as disputed. The tutor is not paid while it is open.

Result: ☐ Working ☐ Not working ☐ Not tested

### MON-2 Admin decides

**Who:** Admin

1. Open **Finance**. Press **Clear dispute** on one lesson and **Refund this lesson** on another.

<img src="test-guide/images/a-dispute.webp" alt="Dispute in Finance" width="800">

**You should see**

- Cleared: the tutor is paid. Refunded: the parent gets the amount for that lesson and the tutor gets nothing.

Result: ☐ Working ☐ Not working ☐ Not tested

### MON-3 Refund of unused lessons

**Who:** Parent

1. Open the package and press **Refund unbooked lessons**.
2. Describe the reason and press **Submit ticket**.

<img src="test-guide/images/p-refund.webp" alt="Refund request" width="800">

**You should see**

- The amount shown is only for lessons that are not booked.

Result: ☐ Working ☐ Not working ☐ Not tested

### MON-4 Admin approves the refund

**Who:** Admin

1. Open **More**, **Support**, choose **Approve and send the refund**, write a reply and press **Send reply & close**.

<img src="test-guide/images/a-refund.webp" alt="Approving a refund" width="800">

**You should see**

- The parent sees the refund and the reply. The refunded lessons can no longer be booked.
- The refund appears in the Moyasar test dashboard.

Result: ☐ Working ☐ Not working ☐ Not tested

### MON-5 Tutor sees earnings

**Who:** Tutor · **Day 2**

1. 24 hours after a paid lesson open **Earnings**.

<img src="test-guide/images/t-earnings.webp" alt="Tutor earnings" width="800">

**You should see**

- The lesson is **Added to balance**. With the standard 30% fee the tutor keeps about 71.66 SAR of 102.38 SAR.

Result: ☐ Working ☐ Not working ☐ Not tested

### MON-6 Tutor asks for payment

**Who:** Tutor · **Day 2**

1. Save made-up bank details. Use the example IBAN `SA0380000000608010167519`.
2. When the balance is 200 SAR or more (three package lessons), press **Withdraw full balance**.

<img src="test-guide/images/t-bank.webp" alt="Bank details" width="800">

**You should see**

- The withdrawal is waiting for the team. Below 200 SAR it is not possible.

Result: ☐ Working ☐ Not working ☐ Not tested

### MON-7 Admin pays the tutor

**Who:** Admin · **Day 2**

1. Open **Finance**, type a made-up bank reference and press **Mark as paid by bank**.
2. For a second withdrawal press **Return to balance** with a reason.

<img src="test-guide/images/a-payout.webp" alt="Withdrawal in Finance" width="800">

<img src="test-guide/images/t-paid.webp" alt="Tutor sees the payment" width="480">

**You should see**

- The tutor sees **Paid** with the reference.
- A returned amount is back in the balance.

Result: ☐ Working ☐ Not working ☐ Not tested

## ADM. Admin area

### ADM-1 Home page of the day

**Who:** Admin

1. Open **Home** and compare each number with its page.

<img src="test-guide/images/a-home.webp" alt="Admin home" width="800">

**You should see**

- The numbers match and each box opens the right page.

Result: ☐ Working ☐ Not working ☐ Not tested

### ADM-2 Create a user

**Who:** Admin

1. Open **Users**, type an email, choose the role and press **Create user**.
2. Sign in with the temporary password in a private window.

<img src="test-guide/images/force-password.webp" alt="First password change" width="800">

**You should see**

- The password is shown once. The new user must choose their own password first.

Result: ☐ Working ☐ Not working ☐ Not tested

### ADM-3 Test account and sign in as

**Who:** Admin

1. Press **Mark as test account**, then **Sign in as**.
2. Press **Back to admin**.

<img src="test-guide/images/signed-in-as.webp" alt="Admin inside a test account" width="800">

**You should see**

- A bar at the top shows whose account you are in. Going back opens your admin account.

Result: ☐ Working ☐ Not working ☐ Not tested

### ADM-4 Disable an account

**Who:** Admin

1. Press **Disable account** on the user you made and try to sign in as that user.

<img src="test-guide/images/a-user-row.webp" alt="User actions" width="800">

**You should see**

- The user cannot sign in.

Result: ☐ Working ☐ Not working ☐ Not tested

### ADM-5 Commission

**Who:** Admin

1. Open **More**, **Insights** and find **Commission policy**.
2. Put a tutor in another tier and save.
3. Book a new package lesson with this tutor.

<img src="test-guide/images/a-commission.webp" alt="Commission policy" width="800">

**You should see**

- The new lesson uses the new rate. Lessons booked earlier keep the old rate.

Result: ☐ Working ☐ Not working ☐ Not tested

### ADM-6 Site colours

**Who:** Admin

1. Open **More**, **Settings**, choose another colour set and open the home page in a private window.
2. Set it back to **Coral**.

<img src="test-guide/images/a-colours.webp" alt="Colour sets" width="800">

**You should see**

- Everyone sees the new colours, and all text stays readable.

Result: ☐ Working ☐ Not working ☐ Not tested

### ADM-7 Payment methods and licences

**Who:** Admin

1. In **Settings** tick one payment method, type a test number in a licence box and save.
2. Look at the public site. Then clear both and save again.

<img src="test-guide/images/a-facts.webp" alt="Payment methods and licences" width="800">

**You should see**

- Visitors see only what is filled in. When it is empty, nothing is shown.

Result: ☐ Working ☐ Not working ☐ Not tested

### ADM-8 System check

**Who:** Admin

1. In **Settings** press **Run system checks**.

<img src="test-guide/images/a-check.webp" alt="System check" width="800">

**You should see**

- The database and alerts are **Ready**, LiveKit is **Connected** and Moyasar is in test mode.

Result: ☐ Working ☐ Not working ☐ Not tested

### ADM-9 Classes to watch

**Who:** Admin · Needs a class that was missed today, and one missed on an earlier day

1. Open **Home** and look at **Classes to watch**.
2. Press **Open class** on one card.
3. Go back and open **Earlier misses**.

**You should see**

- **Needs you** has only the problems of today, with the label **Late**, **Missed** or **Student absent**.
- **On now** and **Next 24 hours** have the other classes, with **Live**, **Waiting** or **Upcoming**.
- **Open class** opens **Lessons** at that class.
- **Earlier misses** is closed at first and shows a count. It has the missed classes of earlier days, up to 7 days back.

Result: ☐ Working ☐ Not working ☐ Not tested

## SEC. Messages, support and access

### SEC-1 Notifications

**Who:** Parent, Tutor and Admin

1. After each process above, open the bell at the top.

<img src="test-guide/images/notifications.webp" alt="Notifications" width="800">

**You should see**

- There is a message for each important step. Pressing it opens the right page.

Result: ☐ Working ☐ Not working ☐ Not tested

### SEC-2 Support

**Who:** Parent

1. Open **More**, **Support** and send a question.
2. Answer it as the admin.

**You should see**

- The parent sees the answer.

Result: ☐ Working ☐ Not working ☐ Not tested

### SEC-3 Lesson messages

**Who:** Parent and Tutor

1. Open a lesson, press **Messages** and write to each other. Also try to send a phone number.

**You should see**

- Messages arrive on both sides. A phone number or an email address is refused.

Result: ☐ Working ☐ Not working ☐ Not tested

### SEC-4 Pages need a sign-in

**Who:** Visitor

1. Copy the address of a lesson page while signed in.
2. Open it in a private window.

**You should see**

- The site asks you to sign in and shows nothing from the lesson.

Result: ☐ Working ☐ Not working ☐ Not tested

### SEC-5 One family cannot see another

**Who:** Parent

1. Sign in as a second parent and open the copied address of the first parent's package or request.

**You should see**

- Nothing from the first family is shown.

Result: ☐ Working ☐ Not working ☐ Not tested

### SEC-6 Contact details stay private

**Who:** Tutor

1. As a tutor, look at requests, lessons and reports.

**You should see**

- The parent's phone number and email are not shown to the tutor.

Result: ☐ Working ☐ Not working ☐ Not tested

### SEC-7 Other browsers

**Who:** Parent

1. Repeat ASM-1 and CLS-1 to CLS-4 in Chrome, Safari and Firefox, and on an iPhone and an Android phone.

**You should see**

- The same result everywhere. Write the browser and device in the notes.

Result: ☐ Working ☐ Not working ☐ Not tested

## What cannot be tested on the test copy

- Emails, such as the password reset link. The test copy sends none.
- WhatsApp messages that the site sends by itself. Sharing the periodic report (REP-10) works.
- The **Top-Rated** badge. It needs 5 ratings from 3 families and 10 lessons with a report.
- Real cards and real bank transfers. Only Moyasar test payments work.
- Bank payouts through Moyasar. The admin marks them as paid by hand.

## Known points

| Point | What to do |
|---|---|
| A class between two real devices has not been run before | Test CLS first and carefully |
| A payment on Moyasar's own page has not been completed before. It was checked with a stand-in only | Test PKG-1 before the other money tests |
| Safari, Firefox and real phones have not been checked | See SEC-7 |
| There is no rule yet for how long tutor documents are kept | Use made-up files only |
