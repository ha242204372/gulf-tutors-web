# Tutor onboarding

A new tutor goes through six steps: Applied, Documents submitted, Under review, Demo lesson, Approved, Published.

| Step | Who | What happens |
| --- | --- | --- |
| Applied | Tutor | Signs up with name, email, WhatsApp and password, then sends the application form. |
| Documents submitted | Tutor | Uploads ID or passport, degree, proof of teaching and a bank letter with IBAN. A video of up to 2 minutes is optional. |
| Under review | Admin | Under Tutors, opens each file and marks it verified, or sends it back with a reason. |
| Demo lesson | Admin | Holds the lesson and presses "Demo lesson passed". This also sets the application to accepted. |
| Approved | Admin | Fills in the public profile under "Publish verified profile". |
| Published | | Families see the profile. |

Rules, all checked in `server/onboarding.mjs`:

- A profile cannot be published before the four documents are verified and the demo pass is recorded. A tutor who was already published keeps the earlier flow.
- Only admins can open a file. The tutor sees its name and status. Uploads, openings and decisions are kept in `tutor_document_log`.
- PDF, JPEG or PNG up to 8 MB; MP4 or WebM up to 40 MB. The type is read from the file's content. The length of a video is checked in the browser only.
- Files are in the database (`tutor_documents`), so a database backup contains them. Treat backups as private.
- The IBAN is only looked at. Payouts use the bank details a tutor enters under Earnings.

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
