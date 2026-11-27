# Project structure

```
client/src/
  app/          App, router, providers/, layouts/, navigation/, RequireAuth
  components/   common/ (Button, Input, Skeleton, EmptyState, Toast) + feature folders as they appear
  pages/        route-level pages (auth/, dashboard/, ...), each with its own data hook
  services/     api/ (http clients, errors, queryClient, interceptors), auth/, notifications/, session/
  store/        Zustand: authStore, themeStore, notificationStore
  styles/       tokens/, themes/, muiTheme.ts (the one Material UI theme), styled.ts, mui.d.ts
  config/       appConfig (branding), env, mediaConfig (photo compression, crop frame and zoom limits, display sizes)
  hooks/ types/ utils/ constants/ assets/

server/src/
  config/       env (zod-validated), appConfig, mediaConfig (Cloudinary folder, formats, signature window, delivery sizes)
  database/     connect
  middleware/   authenticate, authorize, tenant, validate, rateLimiters, errorHandler
  common/       errors/, constants/ (roles, permissions), types/
  modules/      auth, users, schools, health, points, smartboards, rewards, me, media (Cloudinary signing and delivery URLs)   (more per phase)
  sockets/      authenticated Socket.IO bootstrap
  scripts/      createSuperAdmin, seedDemoData
  app.ts server.ts
```

Server modules follow `x.routes / controller / service / model / validator / types / index`. Add repositories only when a service needs data-access logic worth isolating.

Path alias on the client: `@/` → `client/src/`.
Folders from the original plan that do not exist yet (students, classes, tests, ...) are created when their feature is built, not before.
