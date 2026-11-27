# Decisions

| # | Decision | Why |
|---|---|---|
| 1 | Separate `client/` and `server/` packages, no workspace tooling | Fewer moving parts; independent installs/CI. |
| 2 | Server is CommonJS output via `NodeNext` (no `"type":"module"`) | Extensionless imports work; no bundler needed. |
| 3 | Opaque, hashed, rotating refresh tokens instead of refresh JWTs | Revocable, reuse-detectable, nothing useful to steal from the DB. Spec's "JWT access and refresh tokens" is met for access; refresh is deliberately opaque. |
| 4 | Access token in memory, refresh in HTTP-only cookie scoped to `/api/auth` | Limits XSS exposure; cookie never sent to other endpoints. |
| 5 | Single-flight refresh + bare `authHttp` client | Prevents rotation races and refresh-on-refresh loops. |
| 6 | Network/5xx refresh failure does not log out | Avoids dropping users on flaky connections; only server rejection ends the session. |
| 7 | Dedupe toasts by error code (5 s window) | Parallel failures show one actionable message. |
| 8 | `bcryptjs` rather than native `bcrypt` | No native build step; acceptable cost for this workload. Revisit if login throughput matters. |
| 9 | Permissions = role defaults + per-user extras | Configurable without a permissions collection yet; can move to a collection later. |
| 10 | Dev server port 5050 | Avoids clashing with other local APIs on 4000. |
| 11 | Branding in `appConfig` / `APP_NAME` only | Name is not final. |
