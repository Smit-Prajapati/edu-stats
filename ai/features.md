# Features and status

| Feature | Phase | Status |
|---|---|---|
| Repo, tooling, docs | 1 | Done |
| Design tokens + light (default) / dark themes, make-list-style design system | 1 | Done |
| Responsive shell: glass capsule top bar, sidebar (desktop), hamburger menu drawer (mobile), split auth layout | 1 | Done |
| API client, query client, error + toast dedupe, session manager | 1 | Done, tested |
| Login, refresh rotation, logout, rate limits | 1 | Done, token logic tested; service flows need DB-backed tests |
| School registration (school + principal + first academic year) with super-admin approval | 1 | Done. Registration is pending until approved. No email notifications yet (admins must check the Schools page) |
| Super admin "Schools" page (approve / reject / suspend / reactivate) | 1 | Done |
| Principal dashboard (stat cards, setup checklist) | 1 | Done |
| Academic years (API: list, create, make current) | 1 | API done, no UI yet |
| Classes, each with one class teacher; subjects assigned to a class with a teacher each | 1 | Done (change class teacher via API only; no edit UI) |
| Subjects (list/create/edit/delete when unused) | 1 | Done |
| Teachers (first/last name, generated username + password, view-only credential lookup) | 1 | Done |
| Students (first/middle/last name, class enrolment, generated credentials, lookup) | 1 | Done |
| Sign-in by email or username; school unit numbers | 1 | Done |
| "Add this first" guidance (teacher → class → student) | 1 | Done |
| Email verification, password reset, session management | 1 | Not started |
| Deactivate / reactivate / delete teachers and students (replacement flow, status and class column filters, audited) | 1 | Done (not yet checked in a browser) |
| Bulk CSV/Excel student import, reset password | 1 | Not started |
| Teacher-scoped views (only assigned classes/subjects) | 1 | Done for the dashboard and tests; a teacher view of their students is not built |
| Change password (viewable password stays current) | 1 | Done |
| Teacher dashboard: own classes and subjects only | 1 | Done |
| Tests: create (class + subject, type, date, max marks), list, edit draft | 2 | Done |
| Marks entry: grid on the shared table, Save button, Enter/arrow keys, Excel paste, absent / not evaluated | 2 | Done (not yet checked in a browser against the real API) |
| Results: live ranks, class average/highest/lowest, distribution; publish; audited corrections | 2 | Done |
| Activity (audit) log: credential views, publishing, corrections | 2 | Done (viewer page for principals/admins) |
| Test attachments (question papers, answer sheets) | 2 | Not started: needs object-storage decision |
| Student results view | 5 | Done (own marks only; class place shown only when it is in the top 10 and the top half). Server tested with stubs, screens checked in headless Chrome against a mock API; not yet run against MongoDB |
| Points: configurable rules, immutable ledger, automatic awards on publish (+ corrections), manual awards | 3 | Done (server tested with stubs; not yet run against MongoDB or checked in a browser) |
| Leaderboards (overall, most improved; week / month / year; per class), achievements (6 badges), point history | 3 | Done (same caveat). Students cannot see them yet (Phase 5) |
| Smartboard: board accounts (login per board), choose classes / divisions and how they rotate, full-screen game-style board (podium for the top 3 with the rest of the top 10 beside it, together and per class, most improved, new achievements, and a final neutral "Everyone" slide with kind messages), timer bar and cross-fade between slides, deactivate / reset password / view login | 4 | Done (server tested with stubs, screen checked in headless Chrome against a mock API; not yet run against MongoDB or a real TV). Push updates, themes and announcements are not built |
| Student home (points to spend / earned, place in class, class top 10, achievements, latest results), Points and Results pages | 5 | Done (same caveat) |
| Upcoming tests for students (every added test shows automatically; student Home card and Upcoming tests page; never any marks) | 5 | Done (same caveat) |
| Student photos: Cloudinary upload with in-browser crop/compress (1000 × 1000) with an optional drag-and-zoom Adjust step, add / change / remove, shown on lists, leaderboards, student home and smartboards | 5 | Done (needs the Cloudinary settings in `server/.env`; not yet checked in a browser or against Cloudinary) |
| Awaiting results for students (held but unpublished tests of the last 30 days, above the Results table; neutral wording, never any marks) | 5 | Done (same caveat) |
| Marks pending: overdue drafts shown as "Marks pending" (badge, Tests status filter), "tests waiting for marks" on the teacher and principal dashboards | 5 | Done (display state only; same caveat) |
| Rewards: catalogue (cost, stock, approval per reward), student redemption with a held spend, approve / reject with reason / hand over, refunds as new ledger rows, audit log | 5 | Done (same caveat). Point expiry is not built (open question) |
| Year-end promotion (new year, classes, students, carry-over of unspent points) | 6 | Done |
| Reports, exports, notifications, parent portal | 6 | Not started |

Update this table whenever a feature changes state.

- **Class page** (/classes/:id): one class on its own page for principals and school admins: Overview (counts, top students), Students, Subjects (with Manage subjects), Tests (principal), Points. Teachers do not have it yet.
