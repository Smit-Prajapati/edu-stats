# Business rules

Source of truth for domain rules. Do not invent rules; if ambiguous, record it under *Open questions* and ask.

## Separation of concepts
Academic **marks** ≠ achievement **points** ≠ **rankings**. Keep them in separate models and calculations.

## School structure
- **Setup order**: teachers → classes → subjects (assigned to classes) → students. The UI guides users through whichever step is missing.
- **Class teacher**: every class has exactly one class (main) teacher, chosen at creation and changeable. A teacher may be class teacher of several classes (not restricted yet) and may also teach subjects.
- **Class subjects**: a class has a list of subjects; each is taught by one teacher in that class.
- **Usernames**: teachers and students have no email. Username = first name + first letter of surname + `.` + school unit number (`rahulv.0001`); duplicates become `rahulv2.0001`. The unit number is allocated when the school registers. Sign-in accepts an email or a username.
- **Usernames** carry a role letter: `t.rahulv.0001` (teacher), `s.rahulv.0001` (student). On a clash more surname letters are used (`t.rahulve.0001`, …); only when the full surname is used and it is still identical does a number follow (`t.rahulverma2.0001`).
- **Credentials**: principals and school admins can **view** (never change) the CURRENT login details of teachers and students, for people who forget. When a user changes their own password the viewable copy follows. Each view is audit-logged.

## Gender
- Every person (principal, teacher, student) can have an optional gender: Male, Female or Other. Not set is allowed and is the default for existing accounts. It is entered when adding or editing a teacher or student and when a school registers its principal, and it can be cleared again.
- Student and teacher lists have a Gender column that can be sorted and filtered (including "Not set"). It is used for records and filtering only: never shown on a smartboard or leaderboard, never used to rank or compare anyone.

## Year-end promotion
- **Who**: principals and school admins (`academics:manage`), from the Year-end page. It starts the next academic year in one step and makes it the current one.
- **Classes belong to a year**, so the new year gets its own classes. Every class of the current year needs a decision: a **new name** (suggested by raising the number in its name: Grade 8-B → Grade 9-B) or **final class** (its students leave). Several old classes may move into one new class. The class teacher of the old class is kept unless another is chosen; a class teacher must be active.
- **Students** move up with their class, get a new enrolment in the new year and an empty roll number. **Exceptions** are chosen per student: *repeats* (goes to a class with the OLD name in the new year, created if needed) or *leaves*. Students of a final class leave unless marked as repeating. Leavers are deactivated exactly like any student who leaves (sign-in blocked, enrolment ended, audit entry), never deleted. A student who already has a place in the new year is left where they are.
- **Subjects and their teachers** are copied from the old class to a new class that has none (optional); a subject whose teacher is no longer active is left out and reported. They can be changed afterwards in the class.
- **History is kept**: the old year's classes, enrolments, tests, marks and points are not touched. Tests, points and leaderboards follow the CURRENT year, so after promotion the leaderboards and the "place in class" start from zero.
- **Unspent points** (the reward balance) are carried over by default, as one `carry_over` ledger row per student with a positive balance. It counts towards what a student can spend but never towards points earned or any leaderboard. Students who leave do not carry points.
- **Safe to repeat**: everything is checked before anything is written, and every write is an upsert that never overwrites, so a run that stopped half way can be run again with the same choices. The run is audit-logged (`academic_year.promoted`) with its counts.
- Not covered yet: undoing a promotion, promoting only some classes, and changing a student's class inside the new year other than by editing the student.

## Leaving the school (deactivate / delete)
- **Deactivate is the normal action**; people are never hard-deleted when records refer to them. Deactivating blocks sign-in and revokes all sessions. Everything is audit-logged.
- **Teacher**: every class they lead needs a replacement class teacher (enforced server-side, nothing changes if one is missing). Subjects they teach can be handed to another teacher, or left out: the subject is then removed from that class and can be added back later. Their draft tests move to the new subject teacher, otherwise the class teacher. Published tests and entered marks stay untouched.
- **Student**: a reason is recorded. Their enrolment is ended (`endedAt`), so they vanish from class counts, marks grids and rankings from then on. Results already published remain in that test's history. Reactivating needs a class and re-opens the enrolment.
- **Permanent delete** is only allowed when nothing refers to the person (teacher: no classes, subjects, tests or entered marks; student: no results) and requires typing their username. Otherwise the dialog offers "Deactivate instead".
- Not yet covered: points and achievements will need to be added to the student "no history" check when Phase 3 lands.

## Tests and results
- A test belongs to one class + subject (the class's assigned subject) and is owned by that subject's teacher. Teachers create tests and enter marks only for subjects they teach; principals can manage any test. A class teacher can see (not edit) the tests of their class.
- Marks per student: a number (0 to max, 2 decimals), **Absent** or **Not evaluated**. Empty = not entered.
- **Upcoming tests**: every test a teacher (or principal) adds is shown automatically; there is no switch. Students of that class see its subject, name, date, type, maximum marks and notes, from today until the test is published. Students never see marks of a draft, and never tests of other classes. Published tests move to the student's results instead.
- **Awaiting results**: a test of the student's class that is still a draft but dated before today (up to 30 days back) is listed on the Results page as "Awaiting results", so the student knows the results are coming. Older ones stay hidden (probably postponed or dropped). Wording is neutral: never "pending", "late" or "overdue", and never marks, the teacher or how many days it has been.
- **Marks pending**: a draft test whose date is before today (UTC) is shown as **Marks pending** instead of Draft. It is a display state only, nothing is stored, and nothing is published, closed or deleted automatically (publishing still needs every student's marks). It has its own Status filter option, the teacher dashboard counts the teacher's own such tests, and the principal's dashboard counts the whole school with a per-teacher breakdown. A wrong date can be fixed with Edit test; students see no change (the test just drops off their Upcoming list).
- **Draft**: marks autosave and can change freely. **Publish** is only allowed when every enrolled student has marks, absent or not evaluated.
- **After publishing**: marks can only be corrected with a written reason; every correction is written to the audit log with before/after values. Test details can no longer be edited.
- **Ranking**: competition ranking on marks (ties share a rank: 1, 2, 2, 4). Only students with marks are ranked or averaged: absent / not-evaluated students never lower the average and are never shown as last. Statistics: average, highest, lowest, count, distribution by percentage band.
- Attachments (question papers, answer sheets) are not built yet: they need the object-storage decision.

## Points, leaderboards and achievements (Phase 3)
- **Automatic points** are awarded when results are **published**, per student, from four configurable rules (principal / school admin, `points:manage`): participation (took the test), score band (highest tier reached), rank bonus (rank in the class; ties share it; needs at least 3 ranked students), improvement (beat the previous published test of the same subject by at least N percentage points). Absent / not-evaluated students earn nothing and lose nothing. Defaults: 5 for taking a test, bands 90/75/60/40% = 20/15/10/5, ranks 1/2/3 = 15/10/5, improvement of 10 points = 10.
- **Ledger**: every change of points is a new, immutable row (`pointtransactions`); nothing is edited or deleted. A corrected result writes **correction rows** with the difference (positive or negative); the sync is idempotent, it compares what the test should have earned with what the ledger holds.
- **Rule changes are not retroactive**: the rules in force are snapshotted on the test when it is published, and corrections use that snapshot. Points already awarded never change.
- **Manual awards / deductions** (`points:award`: teachers for students in their own classes, principals for anyone): -100..100, nonzero, a reason is required, each is a ledger row plus an audit entry.
- **Ties are never cut**: the top 10 is by RANK, not by row count. Everyone who shares a rank of 10 or better is listed (so ten students tied on rank 1 are all shown), and nobody at rank 11 or below is. On a smartboard places follow the distinct scores (dense ranking: 1, 1, 2, 3, not 1, 1, 3): every group of equal scores gets its own place, so five students on top, five on the next score and five on the next fill the first, second and third blocks. Students sharing a place stand side by side on its block with smaller photos (sized to fit the screen width). A crowded place ends the podium: more than 3 students on 1st and only 1st is drawn; more than 2 on 2nd and only 1st and 2nd are drawn (`podium.maxSharing`). The students of the places left out go to the "Next in line" list with their ranks, so nobody disappears; the board shows the first 10 places. Staff lists and a student's own place keep the competition ranking (1, 1, 3), so nobody is told they are higher than they are.
- **Leaderboards**: top 10 only, positive points only, ties share a rank, names/class/points only. Never a bottom ranking, never individual marks. Boards: overall and "most improved" (improvement-rule points only); periods: whole year, last 30 days, last 7 days. Teachers see only their own classes. Students who left a class are not on the boards.
- **Achievements** (fixed catalogue: first steps, perfect score, top of the class, high flyer, rising star, steady scorer) are granted automatically when results are published or corrected and are never revoked automatically.

## Students and rewards (Phase 5)
- **A student's own home** shows their points to spend (the ledger sum) and points earned (the ledger without spending), their place in the class, the class list (EVERY student of their own class with points, most first, ties share a rank, students without points included; names, photos and points only, never marks or another class: decided by the owner, so the old "top 10 only" limit does not apply here), achievements and their own published results. A student only ever sees their own marks, and a rank (for a test or for points) only when it is in the top 10 **and** the top half of those ranked (never in a group smaller than 3). The "place in the class" card still follows that rule; the class list is the one place a student can see everyone's points.
- **Rewards**: a school offers rewards with a cost in points, an optional stock and an **approval setting per reward**. Editing a reward never changes requests already made (they keep their name and cost). Switched-off rewards are hidden from students.
- **Redeeming** takes the points at once (a negative `redemption` ledger row) so they cannot be spent twice. A reward that needs no approval is ready to hand over straight away; one that needs approval waits as **requested**. The balance never goes below zero and stock never below zero: stock is taken with one conditional update, and after the spending row is written the balance is read back; if a parallel request got there first the request undoes itself with a refund row and fails (no database transactions needed).
- **Decisions**: staff can approve a waiting request, **reject** a waiting or approved one (a reason is required and the student sees it), and mark an approved one as **handed over**. The student can **cancel** while it is still waiting. Rejecting or cancelling gives the points back as a new `refund` ledger row and puts the reward back in stock; nothing is edited or deleted, and a request can only be refunded once. Every step is audit-logged. Principals and school admins handle every student; teachers only students of their own classes.
- Spending points **never lowers a leaderboard place**: leaderboards rank points earned, not the balance.
- Students who have results, points, achievements or redemptions cannot be permanently deleted (deactivate instead).

## Student photos
- **Who**: principals and school admins (`users:manage`, the same permission as editing a student) add, change or remove a student's photo, for active students. Students cannot change their own photo. Every change is audit-logged (`student.photo_changed`, `student.photo_removed`).
- **Compression happens before upload**, in the browser. A picture already within the limits (1000 × 1000 by default) is uploaded as it is and never enlarged; a bigger one is centre-cropped to the shape of the limits (a square by default) and scaled down, as JPEG. Wrong file types and files over the size limit (10 MB by default) are refused. All numbers live in `client/src/config/mediaConfig.ts`.
- **Adjust (optional)**: after choosing a photo the staff member can press **Adjust** to drag and zoom the photo inside a square frame (zoom slider or pinch, Reset button) instead of accepting the automatic centre crop. The chosen piece is cut out exactly, scaled down to the same limits, never enlarged, and saved as JPEG. Nothing changes unless the photo was really moved or zoomed; Back in the crop window keeps the default. The crop window opens by itself when a photo is chosen, in both the Student photo and the Add student dialogs (Add student uploads the photo right after creating the student; if only the photo fails, the student is kept and the photo can be added from the list). A phone photo taken sideways is shown upright in the frame. The frame shape and zoom limits (`crop` in `client/src/config/mediaConfig.ts`) are constants.
- **Storage**: pictures live in Cloudinary under `<prefix>/<schoolId>/students/`, never in MongoDB. The browser uploads with a short-lived signature from the server (the API secret never leaves the server); the server then accepts only an id that it issued, for that school, within the signature window (15 minutes by default). The id is unguessable (time plus 24 random hex characters). Delivery sizes and the face-aware square crop come from `server/src/config/mediaConfig.ts`.
- **Who sees photos**: signed-in users of the same school (staff lists, the student's own pages, the student's class list) and that school's own smartboards. API answers only ever carry a `photoUrl`, not the stored id. With no photo, or if it fails to load, initials are shown.
- **Lifecycle**: replacing or removing a photo deletes the old asset (a failed delete is logged, never blocks the change). Deactivating a student keeps the photo (they may return); permanently deleting a student deletes it too.
- **Not set up**: without the three `CLOUDINARY_*` settings the server still runs and the photo dialog says upload is not set up yet; everything else works with initials.

## Smartboards (Phase 4)
- A smartboard is a **login** (role `display`, username `b.<name>.<unit>`), created and managed by principals / school admins. It shows the top 10 (positive points only, ties share a rank), most improved (last 30 days) and recent achievements of the classes chosen for it: one class, several divisions of a standard, or the whole school (no classes chosen). The principal chooses whether it shows the classes together, one slide per class, or both.
- A board never shows marks, a bottom ranking or private remarks, and never anything about a class that is not on it. Ranked slides stay at the **top 10**: the top three on a podium, ranks 4 to 10 in a list beside it. Showing ranks below that would show the bottom of the ranking.
- **Subject slides**: after the class slides there is one slide per subject in which students of the board have earned points from published tests, with the same podium layout as the first slide. It counts only the points of that subject's tests in the board's classes (manual awards belong to no subject and are left out), top 10, positive points only, ties share a rank, no marks. Subjects without points get no slide.
- **"Everyone" slide**: the board's last slide lists every student of its classes (name, class, photo), alphabetical by class and name, under a rotating encouraging message ("Every test is a chance to grow. Keep working hard for the next one!"). It is **not a ranking**: no rank, points or marks are sent or shown, so a student at the bottom of the ranking appears exactly like everyone else. It is the neutral way to include every student; do not add ranks, points or ordering by performance to it.
- Deactivating a board blocks it at once; resetting its password signs it out. Logins of boards can be viewed again by principals / school admins, audit-logged like those of teachers and students.

## Hard rules
- Tenant isolation on every school-owned record.
- Historical data is never silently deleted or overwritten (classes, enrollments, results, rankings, points).
- Points: immutable ledger; rule changes are not retroactive; corrections are new transactions.
- Published result changes are audited (actor, change, reason).
- Private teacher remarks never reach leaderboards, smartboards or other students.
- Leaderboards/smartboards never highlight bottom-ranked students and never show individual marks unless explicitly permitted.
- Students see other students' permitted ranking info only, never private academic details; evaluated answer sheets are private to the student.
- Super admin cannot see individual student marks by default.
- **School approval**: a newly registered school is `pending`; nobody from it can sign in (`SCHOOL_PENDING`) until a super admin approves it. Super admins can later suspend/reactivate (`SCHOOL_SUSPENDED`). Rejecting a registration sets it to `suspended`.
- Suspended or pending school → its users cannot sign in or refresh (checked on every refresh, so a suspension bites within one access-token lifetime).
- Revoked display tokens stop working immediately.

## Open questions
- Exact ranking tie-break rules (competition vs dense ranking).
- Whether point expiry applies to ledger balances or only to period leaderboards. (Currently nothing expires; period boards just look at a time window.)
- ~~Whether reward redemption always requires approval or is per-reward.~~ Decided: per reward.

- **Teachers and their classes**: a teacher can open a class they lead or teach a subject in and see its students as a read-only list of names, roll numbers and photos (never usernames, passwords, gender, marks or other classes), their own subjects there, the tests the server already shows them and that class's points. Anything else about a class stays with principals and school admins.
