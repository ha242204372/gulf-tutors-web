# Tutor onboarding

The tutor sees five steps on Home and under My application: Account created, Documents, Admin review, Demo lesson, Published. After sign-up the tutor lands on Home, and the application form opens from there.

The admin works with six: Applied, Documents submitted, Under review, Demo lesson, Approved, Published. The tutor does not see the application status (pending, reviewing, accepted). With pictures: [user guide, stage 1](USER-GUIDE.md#1-the-tutor-joins). To test it: [test guide, DOC](TEST-GUIDE.md#doc-tutor-documents-and-verification).

| Admin step | Who | What happens |
| --- | --- | --- |
| Applied | Tutor | Signs up with name, email, WhatsApp and password, then sends the application form. |
| Documents submitted | Tutor | Uploads ID or passport, degree, proof of teaching and a bank letter with IBAN. A video of up to 2 minutes is optional. |
| Under review | Admin | Under Tutors, opens each file and marks it verified, or sends it back with a reason. |
| Demo lesson | Admin | Holds the lesson and presses "Demo lesson passed". This also sets the application to accepted. |
| Approved | Admin | Ticks the live teaching check under "Tutor checks" and fills in the public profile under "Publish verified profile". |
| Published | | Families see the profile. |

The step is not stored. `stageOf` works it out from `tutor_applications.status`, `tutor_documents.state`, the `demo` row in `tutor_checks` and `tutors.is_verified`. The admin's **Users** list shows it as a label for each tutor with an application, for example **Waiting for documents**.

Rules, all checked in `server/onboarding.mjs`:

- A profile cannot be published before the four documents are verified and the demo pass is recorded. A tutor who was already published keeps the earlier flow.
- Setting an application to accepted by hand opens bidding for the tutor, but not publishing.
- Verifying the ID ticks the public check "Identity", and verifying the degree ticks "Qualifications". Sending one back removes its tick.
- A document is sent back with one of seven reasons: not clear, expired, name does not match the ID, does not support the subjects, sound not clear, video too short, other. "Other" needs a note.
- A verified document cannot be replaced by the tutor. The admin has to send it back first.
- Sending a document back after publishing does not take the profile offline.
- Admins get a notification when all four documents are there. The tutor gets one when a document is sent back, when all four are verified and when the demo lesson is passed.
- Only admins can open a file. The tutor sees its name and status. Uploads, openings and decisions are kept in `tutor_document_log`.
- PDF, JPEG or PNG up to 8 MB; MP4 or WebM up to 40 MB. The type is read from the file's content. The length of a video is checked in the browser only. The intro video is for admins and is never shown to families.
- Files are in the database (`tutor_documents`), so a database backup contains them. Treat backups as private.
- The IBAN is only looked at. Payouts use the bank details a tutor enters under Earnings.
- There is no rule yet for how long documents are kept. Nothing is deleted automatically.

## Badges and the trust dialog

Families see badges on a tutor's card and page, and "How we verified this tutor" opens the checks with their dates. The rules are in `server/trust.mjs`:

| Badge | Shown when |
| --- | --- |
| Verified Tutor | Identity, qualifications and demo lesson are ticked. The date is the latest of the three. |
| Top-Rated | Verified, at least 5 ratings from 3 families with an average of 4.5, 10 lessons with a report, and in the last 90 days no missed lesson and no report more than two days late. |
| UAE Private Tutor Permit on file | The tutor's country is the UAE only, and an admin recorded the permit. |
| Freelance document on file | The tutor's country is Saudi Arabia only, and an admin recorded the document. |
| Background Check on file | An admin recorded a police certificate. |
| Female Tutor | From the profile. |

- An admin records the last three papers under Tutors, "Permit and police certificate badges", each with its last day. After that day the badge is hidden.
- `GET /api/tutors/:slug/trust` is public. It returns checks, dates and badges, never ids, numbers, files or last days.
- Demo tutors have no badges.
