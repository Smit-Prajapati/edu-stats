# Security

In place: Helmet, CORS limited to `CLIENT_ORIGIN` with credentials, JSON body limit, Zod env + body validation, bcrypt (cost 12) password hashing with timing-equalised login, hashed refresh tokens with rotation + reuse detection, HTTP-only scoped cookies, login/refresh rate limits, centralised error handler without leaks, tenant helper and permission middleware, student photos upload straight to Cloudinary with a short-lived server-side signature (the API secret never leaves the server or the logs; ids are unguessable, school-scoped and expire), secrets only via env (`.env` is git-ignored).

Required practice:
- Never commit `.env`; `JWT_ACCESS_SECRET` ≥ 32 random chars.
- Authorize on the server for every endpoint; never trust client-supplied tenant/user/role.
- Files (Phase 2): object storage, authenticated access or short-lived signed URLs, type/size validation, no public URLs.
- Audit logs are append-only through application code.
- Use `COOKIE_SAME_SITE=none` only with HTTPS and when client and API are on different sites; add CSRF protection if you ever add cookie-authenticated non-auth endpoints.

**Viewable passwords (product decision).** Principals/admins can see teachers' and students' *current* passwords, so these are stored AES-256-GCM encrypted (`passwordEnc`, key `CREDENTIAL_ENCRYPTION_KEY`) next to the bcrypt hash, and re-encrypted whenever the user changes their password. Consequences: a database leak plus the key exposes these passwords; changing the key makes stored values unreadable; the lookup endpoint needs `credentials:view`; the client never caches the result. Every lookup is written to the audit log (`credentials.viewed`). Principals' own passwords are never stored this way. Change-password signs out the user's other sessions.

Known gaps: no email verification/password reset/lockout yet; access tokens remain valid until expiry after logout; `npm audit` reports a dev-only ReDoS in `picomatch` (via Vite/Vitest tooling) on both packages, not shipped to production. Revisit when Vitest/Vite release a fix.
