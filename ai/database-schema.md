# Database schema

MongoDB via Mongoose. Every school-owned record carries `schoolId` and every query on it filters by `schoolId` taken from the verified token. Indexes are synchronised with the schemas at server start (`syncIndexes`).

## Implemented

### `users`
`schoolId` (null only for super admin) · `email` (principals/admins; unique where present) · `username` (teachers/students, generated like `t.rahulv.0001` / `s.rahulv.0001`; unique where present) · `passwordHash` · `name` (display name, derived) · `firstName` / `middleName` / `lastName` · `role` · `permissions[]` (extra on top of role defaults) · `status` · `passwordEnc` (AES-GCM encrypted CURRENT password, generated accounts only, `select:false`, kept in step on password change) · `emailVerifiedAt` · `lastLoginAt` · timestamps.
Every user has an optional `gender` (`male`, `female`, `other`, or null = not set; older accounts are null). Students also carry `photoPublicId` (the Cloudinary id of their photo, null = none). It is never sent to a client: API answers carry a `photoUrl` built from it and the delivery sizes in `server/src/config/mediaConfig.ts`.
An email **or** a username is required. Indexes: partial-unique `email`, partial-unique `username`, `{schoolId, role}`.

### `schools`
`name` · `slug` (unique) · `code` (4-digit unit number such as `0001`, unique, allocated from `counters`) · `status` (pending | active | suspended) · timestamps.

### `counters`
`{ _id: "school", seq }`: atomic sequence for school unit numbers.

### `academicyears`
`schoolId` · `name` · `startsOn` · `endsOn` · `isCurrent`. Unique `{schoolId, name}`.

### `classes`
`schoolId` · `academicYearId` · `name` · `classTeacherId` (the class's single main teacher; required, changeable). Unique `{schoolId, academicYearId, name}`.

### `classsubjects` (class ↔ subject ↔ teacher)
`schoolId` · `academicYearId` · `classId` · `subjectId` · `teacherId`. Unique `{classId, subjectId}`: a subject appears once per class with one teacher; the same subject may have a different teacher in another class. This is the first form of the planned `teacherAssignments`.

### `subjects`
`schoolId` · `name` · `code`. Unique `{schoolId, name}`.

### `studentenrollments`
`schoolId` · `studentUserId` · `academicYearId` · `classId` · `rollNumber` · `endedAt` (set when the student is deactivated; null = currently enrolled). Unique per student per year; history is never overwritten. (Students have no separate collection or student ID: identity is the user and its username.)

### `tests`
`schoolId` · `academicYearId` · `classId` · `subjectId` · `teacherId` (assigned teacher at creation) · `name` · `type` (weekly|unit|monthly|midterm|final|custom) · `typeLabel` · `date` · `maxMarks` · `description` · `instructions` · `status` (draft|published) · `publishedAt`. Indexes by class/date, teacher/date and class/status/date.

### `testresults`
`schoolId` · `testId` · `studentUserId` · `status` (present|absent|not_evaluated) · `marks` (only when present) · `enteredBy`. Unique `{testId, studentUserId}`; a missing row means "not entered". Ranks/percentages are computed on read, never stored.

### `auditlogs` (append-only)
`schoolId` · `actorId` · `action` (e.g. `results.published`, `results.corrected`, `credentials.viewed`) · `targetType` · `targetId` · `summary` · `reason` · `details` (before/after) · `createdAt`. No update or delete path exists in the app.

### `sessions` (refresh tokens)
`userId` · `familyId` · `tokenHash` (unique, SHA-256 of the opaque token) · `expiresAt` (TTL index) · `revokedAt` · `userAgent` · `ip`. Rotation adds a document in the same family.

### `pointsettings`
One per school (unique `schoolId`): `participation`, `bands`, `rankBonus`, `improvement` (see business rules), `updatedBy`. Missing = defaults in code.

### `pointtransactions` (append-only)
`schoolId` · `academicYearId` · `studentUserId` · `classId` (when earned) · `testId?` · `ruleKey` (participation | band | rank | improvement | manual) · `kind` (auto | correction | manual | redemption | refund | carry_over: the unspent balance moved into a new year, never counted as earned) · `points` (whole, may be negative) · `label` · `reason` · `awardedBy?` · `redemptionId?` (for redemption / refund rows) · `createdAt`. Indexes by student/year/date, test/student/rule and redemption. Balances and leaderboards are summed on read; nothing is stored as a total. The spendable **balance** is the sum of every row; **leaderboards and "points earned"** ignore `redemption` and `refund` rows, so spending never lowers a place.

### `studentachievements`
`schoolId` · `studentUserId` · `key` · `testId?` · `awardedAt`. Unique per student + key.

### `rewards`
`schoolId` · `name` (unique per school) · `description` · `cost` (whole points, at least 1) · `stock` (null = unlimited; decremented with one conditional update, never below 0) · `requiresApproval` (set per reward) · `active` (switched-off rewards are hidden from students, kept for history) · timestamps.

### `rewardredemptions`
`schoolId` · `rewardId` · `rewardName` and `cost` (copied, so edits never change history) · `studentUserId` · `requiresApproval` · `status` (requested | approved | rejected | fulfilled | cancelled) · `decidedBy?` · `decidedAt?` · `reason` (why rejected) · timestamps. Indexes by school/status/date and student/date. Status changes are atomic conditional updates, so a request is never refunded or handed over twice.

### `smartboards`
`schoolId` · `userId` (the `display` account the board signs in with; unique) · `name` · `classIds[]` (empty = whole school; only classes of the current academic year are shown) · `show` (combined | perClass | both) · `slideSeconds` (5 to 120). Whether the board is active is the account's `status`. Users with `role: 'display'` have a username like `b.class6a.0001` and no email.

Also: `tests.pointsSnapshot` holds the point rules in force when the results were published.

## Planned (not yet implemented)
testAttachments, leaderboardSettings, announcements, notifications.

## Rules to honour when adding them
- Students link to classes/years only through **enrollment** records.
- Points are an **append-only ledger**; rule changes never recalculate old transactions.
- Published results keep historical accuracy; corrections are audited.
- Files live in object storage, never in MongoDB.
- Add indexes for every frequent filter; paginate all list endpoints.
