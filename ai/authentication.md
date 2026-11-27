# Authentication & session management

## Tokens
- **Access token**: JWT (HS256), claims `sub, role, schoolId, sid, perms`, TTL `ACCESS_TOKEN_TTL_SECONDS` (default 900). Held **in memory only** on the client.
- **Refresh token**: opaque 48-byte random string, only its SHA-256 hash is stored (`sessions`). Sent as an HTTP-only, `Secure` (production / `SameSite=None`), `SameSite` (default Lax) cookie scoped to `/api/auth`. TTL `REFRESH_TOKEN_TTL_DAYS` (7 by default; `DISPLAY_REFRESH_TOKEN_TTL_DAYS`, 30 by default, for smartboard accounts).
- Rotation: each refresh atomically revokes the used token and issues a new one in the same family. **Presenting an already-used token revokes the whole family** (theft detection).
- Account checks (active user, non-suspended school) run on login and on every refresh, so suspension takes effect within one access-token lifetime.

## Error codes that drive the client
`AUTH_TOKEN_EXPIRED` → client may silently refresh once. `AUTH_SESSION_EXPIRED` / `AUTH_UNAUTHORIZED` → client ends the session.

## Client flow (`services/api/interceptors/authInterceptors.ts`)
1. Request interceptor adds the Bearer token.
2. On `AUTH_TOKEN_EXPIRED`: call `refreshAccessToken()`, a **single-flight** promise, so concurrent requests share one refresh; retry the original request once (`_retried`).
3. The refresh/login/logout calls use the bare `authHttp` client with no retry interceptor, so the refresh endpoint can never trigger refresh logic.
4. Refresh rejected (401/403), second 401, or any other 401 → `sessionManager.end('expired')`: cancels queries, clears auth store, runs registered resetters, clears the query cache, shows **one** "session expired" toast, navigates to `/login`. It is idempotent until the next login.
5. On page load `bootstrapSession()` tries a refresh from the cookie; failure is silent. Routes show skeletons while status is `unknown`.

## Decisions
- A refresh that fails because of a **network error or 5xx** does not log the user out; the error surfaces normally. Only a server rejection ends the session. (Spec said "cannot be renewed"; this interpretation avoids logging users out on flaky connections. Revisit if undesired.)
- Access tokens are stateless; a revoked session's access token stays valid until it expires (≤ TTL).

## Not yet implemented
Email verification, password reset, session/device listing and revocation UI, account lockout. These belong to Phase 1 follow-up work.
