# Smartboard (Phase 4)

A classroom smartboard is a **user** with the role `display`. It signs in on the normal login page with a generated username and password, exactly like teachers and students, and is sent straight to a full-screen board. It cannot open any other page.

## Why a login and not a link
A link that shows the board without signing in can be copied by anyone. A login can be revoked (deactivate), rotated (reset password) and audited, and it reuses the sign-in, session, tenant and audit code that already exist.

## The account
- Created by a principal / school admin under **Smartboards** (`board:manage`). Username `b.<name>.<school unit number>`, for example `b.class6a.0001` (`b` = board). The password is generated; the principal can view the current login again (audit-logged, like teachers and students), reset the password (new password, the board is signed out), edit, and deactivate / reactivate.
- Permissions: the `display` role holds **one** permission, `board:view`. Nothing else: it cannot open staff pages, award points or read marks. A leaked board password therefore shows a top 10 and nothing more. Changing the password from the board itself is refused (the principal does it).
- Sessions: the refresh cookie lives `DISPLAY_REFRESH_TOKEN_TTL_DAYS` (default 30) instead of 7, so nobody has to type a password every week. Deactivating the board signs it out (all sessions revoked) and every board request re-checks that the account is active, so it stops at once instead of when its access token expires.
- Sign-in attempts use the same per-IP limiter as every login. Schools behind one NAT share that budget, which is fine for a handful of boards.

## What a board shows (its config, set per board)
`smartboards` collection: `userId`, `name`, `classIds[]` (empty = the whole school), `show` (`combined` | `perClass` | `both`, default `both`), `slideSeconds` (5 to 120, default 15). Active/inactive is the account's status.

Slides, in order:
1. **Together**: top 10 over all the board's classes (`combined`, `both`), drawn as a podium (below).
2. **One slide per class**: top 10 of each class (`perClass`, `both`), same podium layout.
3. **Most improved**: improvement points over the last 30 days, over the board's classes together (a scoreboard list).
4. **New achievements**: the latest 8 earned by students of the board's classes.
5. **Everyone** (always last): every student of the board's classes, alphabetical by class and name, under a rotating kind message. See "The Everyone slide".

### The podium (leaderboard slides)
The top three stand on a podium: rank 1 in the middle with the biggest photo on the tallest block (and a crown), rank 2 on the left and rank 3 on the right, a little smaller each; blocks show the place number, with name and points under each photo (gold, silver and bronze rings). Tied students share a rank and a block height. With fewer than three students only the filled places show. Ranks 4 to 10 are listed on the right ("Next in line"); a list longer than its panel scrolls slowly by itself (rests at both ends, no scrolling when it fits, off for people who ask for reduced motion). Blocks rise (third place first), photos pop in, rows slide in.

### The Everyone slide (neutral, not a ranking)
Shows all students (name, class, photo or initials) in a grid, in alphabetical order by class and then name, under a banner that rotates encouraging messages ("Every test is a chance to grow. Keep working hard for the next one!"). It has **no rank, no points and no marks**, and its data type does not even have those fields, so nobody can be read as first or last. This is the way a board includes every student, including those at the bottom of the ranking, without ever showing a bottom ranking. A roster longer than one screen scrolls once, slowly, and the slide stays longer for it (see `everyoneSeconds`). The slide is left out when the board has no students.

### Look and timing
- **Theme button** (bottom right) switches between two themes. **Obsidian** (dark, the default): flat black, one gold, panels that fade out at their ends. **Daylight** (light): the app's own look (`boardLightTheme` in `boardTheme.ts`: white surfaces, the brand colour from Settings), panels drawn as solid raised cards with rounded corners, tinted podium blocks, no pattern. It is a per-device choice (`boardLook` in the theme store). Components read their accent with `boardAccentOf(theme.app)` and get panels from `boardRow` / `boardColumn`; they never decide the look themselves. **Most improved** and **New achievements** are card grids (`PersonCards`), not lists; the top-10 slides keep the podium plus the list beside it.
- The board has its own flat black theme with a faint grid and one colour, gold (`styles/themes/boardTheme.ts`), whatever mode the rest of the app is in. Panels fade out at their ends (`BoardScreen/boardStyles.ts`); no pills, discs or sparkles.
- A thin **timer bar** across the top fills over each slide's time and starts again on the next one.
- Slides **cross-fade** (about 0.75 s): the leaving slide stays on screen as it is while the next fades in over it, so nothing jumps and no empty state flashes.
- All numbers and the kind messages are constants: `client/src/config/boardConfig.ts` (podium sizes, rows shown, list scroll speed, transition and stagger times, timer bar, Everyone slide size and messages) and `server/src/config/boardConfig.ts` (`everyoneMax`, default 300).
- Why only the top 10 is ranked: showing ranks below it would show the bottom of the ranking, which the board rules forbid (business-rules.md). The Everyone slide is the neutral alternative.

Every ranked row and achievement tile shows the student's photo (the larger `board` delivery size from `server/src/config/mediaConfig.ts`, drawn at `avatarSizes.board` from the client's `mediaConfig.ts`), or their initials when there is none. A board only ever receives the photo address, never a stored id.

A board with a single class shows just that class (the combined slide would repeat it). A board with no classes (an empty school, or every chosen class belongs to an earlier year) shows a "no classes" message. "Which divisions are on one credential" is simply which classes are ticked: one standard's three divisions can share one board and appear as a combined slide, as three slides, or both.

## What a board must never show
Marks, a bottom ranking, private remarks, or anything for a class that is not on it. Rows are `{rank, name, className, points}` only (no ids), positive points only, ties share a rank, top 10 only. The class scope is enforced on the server from the board's own config; a `classId` in a request that is not on the board is a 404. The ranking itself is the same code as the staff leaderboard (`topByPoints`), so both always agree.

## API (one endpoint per element, all `board:view`)
`GET /api/board/config` · `GET /api/board/leaderboard[?classId=&subjectId=]` · `GET /api/board/subjects` · `GET /api/board/improved` · `GET /api/board/achievements` · `GET /api/board/students` (name, class and photo address of every current, active student of the board's classes, capped at `everyoneMax`; no ids, ranks, points or marks). Management: `/api/smartboards` (see api-conventions.md).

## Screen behaviour
Only the slide on screen loads and refreshes its points (every 60 s while shown, cached otherwise); the one exception is the roster, which the page reads (and refreshes every 5 minutes) because the number of students decides whether the Everyone slide exists and how long it stays. A failed refresh keeps the old data and shows a quiet "Reconnecting…"; with nothing to show it shows skeletons, never a false "no points yet". The config is refetched every 5 minutes (every 15 s while it is failing), so edits by the principal reach the board without touching it. Cross-fade between slides, the timer bar on top, dots at the bottom, faint refresh, full-screen and sign-out buttons top right.

## Not built yet
Real-time push (Socket.IO namespace for boards), themes, announcements slide, subject leaderboards, welcome/idle mode, optional photos. Slides poll for now; revisit when push is needed.

## Look and controls (board screen)
- Obsidian colours: black, one gold, faded gradients (`palette.board` in `client/src/styles/tokens/colors.ts`). The three places are three shades of gold.
- Photos are rounded squares (`Avatar square`), bigger than before; sizes are in `client/src/config/boardConfig.ts`.
- **Swipe** left / right (or the arrow keys) goes to the next / previous slide. **Tap** (or the space bar) pauses and resumes: the timer bar freezes and a "Paused" badge shows; resuming carries on with the time that was left. Thresholds: `boardConfig.gesture`.
