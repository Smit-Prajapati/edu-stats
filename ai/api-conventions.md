# API conventions

- Base path `/api`. JSON only. Resources are plural nouns (`/api/students`).
- **Success**: `{ "data": ... }` (lists will add `meta: { page, pageSize, total }`). `204` for empty successes.
- **Error**: `{ "error": { "code": "STABLE_CODE", "message": "Human readable", "details"?: ... } }`. The client switches on `code`, never on message text.
- Validate every body with a Zod schema via `validateBody`. Never read `schoolId`, `userId` or `role` from the request; use `req.auth`.
- **One endpoint per page element** (new work): stat cards, a table, a chart and a filter-options list each get their own small read endpoint and client query, so they load, cache and fail independently; never one big "page API". Pick the split that is best for performance. Endpoints written before this rule (e.g. the leaderboard also returning its class filter list) stay as they are.
- Lists must be paginated and filterable; list filters are comma-separated (`status=draft,published`, `classIds=â€¦`) and validated item by item; `tests` also take `subjectIds` and sort by name/date/maxMarks/status, `audit-logs` take `action` and sort by createdAt/summary, `platform/schools` take `status` and sort by name/createdAt/status; never return unbounded collections. Table lists accept `page`, `pageSize` (â‰¤50), `search`, and `sort` + `order` (`asc`/`desc`) where `sort` is an allow-list of fields per endpoint (teachers and students: `name`, `username`).
- Auth header: `Authorization: Bearer <access token>`. The refresh token travels only in the HTTP-only cookie scoped to `/api/auth`.

## Current endpoints
| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | /api/health | no | liveness |
| POST | /api/auth/login | no | body `{identifier, password}` (email or username); rate limited (10/15 min/IP) |
| POST | /api/auth/refresh | cookie | rotates refresh token, rate limited |
| POST | /api/auth/logout | cookie | revokes the token family, clears cookie |
| GET | /api/auth/me | bearer | current user |
| POST | /api/auth/register-school | no | creates a **pending** school + principal + first academic year; no sign-in; rate limited |
| GET | /api/platform/schools | platform:schools.manage | paginated; `status` (pending/active/suspended), `search` |
| PATCH | /api/platform/schools/:id/status | platform:schools.manage | body `{status: 'active' \| 'suspended'}` (approve / reject / suspend / reactivate) |
| GET | /api/dashboard/summary | academics:manage | counts for the school overview |
| GET | /api/dashboard/marks-pending | tests:write | one dashboard element: tests waiting for marks (drafts whose date has passed). A teacher gets `{total, teachers: []}` for their own tests; a principal gets the school total plus up to 10 `{teacherId, name, count}` rows. Counts only |
| GET/POST | /api/academic-years, POST /api/academic-years/:id/make-current | academics:manage | |
| GET | /api/promotion/overview, /api/promotion/classes, /api/promotion/classes/:classId/students | academics:manage | year-end page: current year and suggested next one; classes with suggested names; students of a class (for exceptions) |
| POST | /api/promotion/run | academics:manage | starts the next year: body `nextYear`, `classes[]` (one per class: `toName` or null = final class, optional `classTeacherId`), `exceptions[]` (`repeat` / `leave`), `copySubjects`, `carryOverPoints`; answers with counts |
| GET/POST/PATCH | /api/classes, /api/classes/:id | academics:manage | defaults to the current year; create needs `classTeacherId`; PATCH renames and/or changes the class teacher |
| GET/POST/DELETE | /api/classes/:id/subjects[/:assignmentId] | academics:manage | subjects taught in the class, with their teachers |
| GET/POST | /api/subjects | academics:manage | |
| GET/POST | /api/teachers, GET /api/teachers/options | users:manage | paginated (`page`, `pageSize`â‰¤50, `search`); POST `{firstName,lastName}` returns generated `credentials` |
| GET/POST | /api/students | users:manage | paginated + `classIds` filter (comma-separated class ids); POST `{firstName,middleName?,lastName,rollNumber?,classId}` creates user + enrollment, returns `credentials` |
| GET | /api/teachers/:id/credentials, /api/students/:id/credentials | credentials:view | view-only current username/password; audit-logged |
| GET | /api/nav-badges | any signed-in user | `{path: count}` of what is waiting behind menu entries (student: `/upcoming-tests`, `/my-rewards` = open requests; staff: `/tests` = drafts past their date, `/redemptions` = requests to decide); zeros are left out; counts only |
| GET | /api/teachers, /api/students `?status=active,inactive` | users:manage | comma-separated multi-select; missing (or both) = everyone; `gender=male,female,other,unspecified` filters the same way (`unspecified` = not set); `sort=name|username|gender`; `inactive` means anything not active. Lists in query strings are comma-separated and validated item by item (`csvQuery`) |
| PATCH | /api/subjects/:id | academics:manage | `{name, code?}`: rename / change code (classes and tests follow, they use the id) |
| DELETE | /api/subjects/:id | academics:manage | only while no class teaches it and no test uses it, else 409 with what still uses it; audit-logged |
| PATCH | /api/students/:id | users:manage | `{firstName, middleName?, lastName, rollNumber?, classId}` for active students; username/password do not change; audit-logged |
| POST | /api/students/:id/photo/signature | users:manage | signed upload for ONE photo: `{cloudName, apiKey, uploadUrl, publicId, params, signature, expiresInSeconds}`; the browser POSTs the file plus `params`, `api_key` and `signature` to `uploadUrl`; 503 `NOT_CONFIGURED` when Cloudinary settings are missing; rate-limited |
| PUT | /api/students/:id/photo | users:manage | `{publicId}` the id from the signature; must be inside the school's folder and not expired; keeps it, deletes the replaced asset, audit `student.photo_changed`; returns `{photoUrl}` |
| DELETE | /api/students/:id/photo | users:manage | removes the photo and its asset, audit `student.photo_removed`; returns `{photoUrl: null}` |
| PATCH | /api/teachers/:id | users:manage | `{firstName, lastName}` for active teachers; username/password do not change; audit-logged |
| GET/PUT | /api/points/settings | points:view / points:manage | the school's point rules (PUT validates tiers, applies to results published from now on; audit-logged) |
| GET | /api/points/leaderboard `?board=overall\|improvement&period=all\|month\|week&classIds=a,b` | points:view | top 10 with positive points (`data` rows + `classes` the caller may filter by); teachers see only their own classes |
| GET | /api/points/students | points:award | students the caller may award points to (teachers: own classes) |
| POST | /api/points/award | points:award | `{studentUserId, points (-100..100, nonzero), reason}`: ledger row + audit |
| GET | /api/points/students/:id | points:view | one student's total, last 50 ledger rows and achievements |
| GET | /api/points/achievements | points:view | the achievement catalogue with how many students earned each |
| GET/POST | /api/smartboards | board:manage | paginated (`search`, `status`, `sort`: name, username, status, lastLoginAt); POST `{name, classIds[] (empty = whole school), show, slideSeconds}` creates the `display` account and returns its `credentials` |
| PATCH | /api/smartboards/:id | board:manage | same body; active boards only; audit-logged |
| POST | /api/smartboards/:id/deactivate, /reactivate | board:manage | deactivate revokes every session; audit-logged |
| POST | /api/smartboards/:id/reset-password | board:manage + credentials:view | new generated password (viewable afterwards), board signed out; audit-logged |
| GET | /api/smartboards/:id/credentials | board:manage + credentials:view | view-only current login; audit-logged |
| GET | /api/board/config | board:view | the signed-in board's name, school, `show`, `slideSeconds`, `allClasses` and the classes it may show |
| GET | /api/board/leaderboard `?classId=&subjectId=` | board:view | top 10 `{rank,name,className,points}` of one class of the board, or of all its classes together; a class not on the board is a 404; `subjectId` counts only that subject's published tests |
| GET | /api/board/subjects | board:view | `[{id,name}]` subjects with points on this board (one slide each) |
| GET | /api/board/improved | board:view | top 10 improvement points over the last 30 days, over the board's classes |
| GET | /api/board/students | board:view | the "Everyone" slide: `{name,className,photoUrl}` of every current, active student of the board's classes, ordered by class then name, capped at `everyoneMax` (server `boardConfig`); no ids, ranks, points or marks |
| GET | /api/board/achievements | board:view | the 8 newest achievements `{name,className,title,description,awardedAt}` of the board's classes |
| GET | /api/me/summary | me:view | the student's cards: `balance`, `earned`, `rank` (null unless top 10 and top half), achievements counts, class |
| GET | /api/me/leaderboard | me:view | top 10 of the student's own class `{rank,name,points,isMe}`, no ids |
| GET | /api/me/achievements | me:view | the catalogue with `earned` / `awardedAt` for the signed-in student |
| GET | /api/me/points-history `?page&pageSize` | me:view | the student's own ledger, newest first |
| GET | /api/me/results `?page&pageSize` | me:view | own published results `{name,subjectName,date,maxMarks,status,marks,percentage,rank}`; `rank` only when worth showing |
| GET | /api/me/upcoming-tests `?page&pageSize` or `?limit` | me:view | tests of the student's own class that are not published yet and dated today or later, soonest first `{name,subjectName,type,typeLabel,date,maxMarks,description,instructions}`; never marks |
| GET | /api/me/awaiting-results | me:view | tests of the student's own class that are not published yet, dated before today and within 30 days, newest first (max 20) `{id,name,subjectName,type,typeLabel,date}`; never marks, teacher or lateness |
| GET | /api/me/rewards | me:view | active rewards `{cost,stock,soldOut,requiresApproval}` |
| GET | /api/me/redemptions `?page&pageSize` | me:view | the student's own requests |
| POST | /api/me/rewards/:id/redeem | rewards:redeem | spends the points (409 if short or out of stock); returns the redemption |
| POST | /api/me/redemptions/:id/cancel | rewards:redeem | only while `requested`; refunds |
| GET/POST | /api/rewards | rewards:manage | paginated (`search`, `status`, `sort`: name, cost, stock, createdAt); POST `{name, description, cost, stock (null = unlimited), requiresApproval}` |
| PATCH | /api/rewards/:id | rewards:manage | same body; audit-logged; earlier requests keep their name and cost |
| POST | /api/rewards/:id/deactivate, /reactivate | rewards:manage | audit-logged |
| GET | /api/redemptions `?status=a,b&search&sort&page` | rewards:approve | the request queue (teachers: only their own classes' students) |
| POST | /api/redemptions/:id/approve, /reject, /fulfil | rewards:approve | `{reason}` (required for reject); atomic status step, refund on reject; audit-logged |
| GET | /api/teachers/:id/impact, /api/students/:id/impact | users:manage | what leaving affects (classes led, subjects, draft tests) and whether permanent delete is possible |
| POST | /api/teachers/:id/deactivate | users:manage | `{classTeachers:[{classId,teacherId}], subjects:[{assignmentId,teacherId}]}`; class teacher replacements required, subjects optional |
| POST | /api/students/:id/deactivate | users:manage | `{reason: left_school\|transferred\|other, note?}` |
| POST | /api/teachers/:id/reactivate, /api/students/:id/reactivate | users:manage | students need `{classId}` |
| POST | /api/teachers/:id/delete, /api/students/:id/delete | users:manage | `{username}` must match; refused with 409 if the person has any history |
| POST | /api/auth/change-password | bearer | `{currentPassword,newPassword}`; keeps the viewable copy current; signs out other sessions |
| GET | /api/teaching/classes | tests:write | the signed-in teacher's own classes and subjects only |
| GET/POST | /api/tests, GET /api/tests/options | tests:write | list is scoped (teachers: own + led classes); create needs an assigned class+subject. `status` takes `draft`, `pending` (marks pending) and `published`, comma-separated: draft = draft dated today or later, pending = draft dated before today, so list badge and filter agree exactly |
| GET/PATCH | /api/tests/:id | tests:write | detail returns the marks grid, ranks and statistics; PATCH only while draft |
| PUT | /api/tests/:id/marks | tests:write | batch of `{studentUserId,status,marks}`; after publish needs `reason` and is audited |
| POST | /api/tests/:id/publish | results:publish | requires every student to have an entry |
| GET | /api/audit-logs | audit:view | paginated activity log (read-only; there is no write/delete API) |

Lists return `{ data, meta: { page, pageSize, total } }`.

## Client side
Query keys come from `createQueryKeys(resource)`; query functions pass TanStack's `signal` to Axios.

The signed-in user object (login, refresh, me) also carries `schoolName` (null for platform staff).

| GET | /api/teaching/classes/:id/students | tests:write (teachers) | the students of one of the caller's own classes (led or taught): {id,name,rollNumber,photoUrl}; another class is a 404 |
