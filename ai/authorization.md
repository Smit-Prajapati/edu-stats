# Authorization & multi-tenancy

## Roles
`super_admin`, `principal`, `school_admin`, `teacher`, `student`, `display` (a classroom smartboard account; parent reserved for later).

## Permissions
`common/constants/permissions.ts` holds the catalogue (`<resource>:<action>`) and default permissions per role. A user's `permissions[]` adds to the role defaults, so principals can tune what admins/teachers may do. Routes use `requirePermission(...)` after `authenticate`; code checks permissions, not roles.

Super admin has **no** student-data permissions by design.

## Tenant isolation rules
1. `schoolId` comes from the verified access token (`requireSchoolId(req)`), never from body/query/params.
2. Services take `schoolId` as an explicit argument; every school-owned query includes it.
3. Resource ids in URLs must be loaded **with** the schoolId filter (never `findById` alone for tenant data).
4. Teachers are further limited to assigned classes/subjects; students to their own records. Enforce in the service, not the route.
5. Add a tenant-isolation test for every new module.

## Points
`points:view` (leaderboards, history, achievements) and `points:award` (manual awards) belong to principals, school admins and teachers; `points:manage` (point rules) to principals and school admins. Teachers only see and award students of classes they lead or teach in; enforced in the service.

## Students and rewards
`me:view` (the student's own home under `/api/me/*`) and `rewards:redeem` (spend one's own points, cancel one's own waiting request) belong **only** to the `student` role: no staff role, and not the `display` role, holds them, so staff cannot call `/api/me`. Every `/api/me/*` answer is built from the signed-in token (`studentContext`: an active student of the caller's school), no endpoint accepts a student id, and nothing returns another student's marks or ids. A student's rank is only shown in the top 10 and top half. Upcoming tests (`/api/me/upcoming-tests`) are limited to the student's own class, `visibleToStudents` drafts dated today or later. `rewards:manage` (create, edit, switch off rewards) belongs to principals and school admins. `rewards:approve` (approve, reject, hand over requests) belongs to principals, school admins and teachers; teachers only handle students of classes they lead or teach in (enforced in the service). `RequireAuth` sends a student home from every page that is not theirs.

## Smartboards
`board:manage` (create, edit, deactivate, reset password of smartboards; view their logins with `credentials:view`) belongs to principals and school admins. `board:view` (read the board data) belongs **only** to the `display` role, which has no other permission. Every `/api/board/*` answer is limited on the server to the classes configured on that board, and the board's account is re-checked (active) on each request. `RequireAuth` sends a `display` user to `/board` from every other page. See smartboard.md.

## Teacher scoping
Student photo changes (`POST /api/students/:id/photo/signature`, `PUT` and `DELETE /api/students/:id/photo`) need `users:manage`, like editing a student; students cannot change their own photo. School-wide class/student/teacher lists require `academics:manage` / `users:manage` (principal, school admin only). Teachers get scoped endpoints instead: `/api/teaching/classes` returns only classes they lead or teach in (and only their own subjects), and tests are filtered to the tests they own or tests of classes they lead; only the owning teacher (or a principal) can enter marks or publish. `students:read` is not yet used by any teacher endpoint.

## Student login ids
Students may have no email. If none is given the server generates a non-deliverable login id `<studentId>@<school-slug>.students.local`, stored in `users.email`. A dedicated username login may replace this later.

## Client
`RequireAuth` / navigation hide things for UX only. Never rely on them for security.
