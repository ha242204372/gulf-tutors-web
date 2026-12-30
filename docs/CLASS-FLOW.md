# How classes work: who does what

The same list is in the app, on the **Lessons** page. The rules are in `src/lib/classFlow.ts` (what each side sees) and `server/classes.mjs`, `server/calendar.mjs`, `server/classroom.mjs`, `server/groups.mjs` (what the server allows).

## One-to-one lessons

| Step | Who | What | Where |
|---|---|---|---|
| 1 | Tutor | Opens times for booking | My times |
| 2 | Parent | Books a free assessment with a tutor, on an open time | Tutors |
| 2b | Our team | Gives a request without a time a tutor and an open time | Lessons, **Set tutor and time** |
| 3 | Tutor | Presses **Start class**, from 10 minutes before the time | Home or Lessons |
| 4 | Student | Presses **Join class** in the parent's account, after the tutor has started. **Watch as parent** opens it without camera and microphone | Home or Lessons |
| 5 | Tutor | Writes the report | Lessons |
| 6 | Parent | Pays for a package, then books the lesson times | Payments |
| 7 | Everyone | Steps 3 to 5 again for each paid lesson | |

A parent who posts a request and accepts a bid gets the same free assessment, then pays for that tutor's plan instead of a package.

## Live group courses

| Step | Who | What | Where |
|---|---|---|---|
| 1 | Our team | Publishes the course: tutor, first class, weeks, seats, price | Live courses |
| 2 | Parent | Presses **Enrol now**, chooses the student and pays. The seat is held for 15 minutes while paying | Live courses |
| 3 | Tutor | Starts each weekly class | Home, Lessons or Live courses |
| 4 | Student | Joins after the tutor has started. The tutor opens the microphone when a hand is raised | Home, Lessons or Live courses |

## Rules

- Only the tutor starts a class. A class counts as started when the tutor is connected to the room, not when the button is pressed. The family then gets a notification.
- A student gets one free assessment with each tutor. Cancelled and missed ones do not count.
- The room closes one hour after the start time.
- A lesson can be moved or cancelled until 10 minutes before it starts.

## When someone does not come (one-to-one)

| Case | Who presses | From | Result |
|---|---|---|---|
| The tutor did not start | Parent: **Tutor did not come** | 15 minutes after the start time | The lesson is cancelled. A paid lesson goes back to the package. The team is told |
| The student did not join | Tutor: **Student did not come** | 15 minutes after the start time, if the tutor had started | The class is closed. A free assessment can be booked again. A paid lesson counts as used, and the tutor is paid after the usual 24-hour parent review. Until then the team can press **Give the lesson back**: the lesson returns to the package and the tutor is not paid for it |
