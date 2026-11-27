# School Academic Performance & Gamification Platform

Multi-tenant platform for tracking academic performance, rankings, achievements and smartboard leaderboards. Working product name: see `client/src/config/appConfig.ts`.

```
client/   React + Vite + TypeScript SPA
server/   Express + MongoDB API
ai/       Architecture, rules and conventions (read before changing code)
```

## Getting started

Requirements: Node 20+ and a MongoDB instance you can reach.

```bash
# API
cd server
cp .env.example .env        # fill in MONGODB_URI and JWT_ACCESS_SECRET
npm install
# Create the platform super admin (they approve new school registrations):
SUPER_ADMIN_EMAIL=admin@edustats.com SUPER_ADMIN_PASSWORD='edustatsadmin@1234' npm run seed:super-admin
# Optional: a full demo school (teachers, classes, students, tests, marks). Dry run first, then:
npm run seed:demo -- --yes  # add --reset to delete and recreate it; see src/scripts/seedDemoData.ts
# The demo seed also prints a smartboard login: sign in with it on the normal login page and it opens the full-screen board.
# It also adds three rewards; a student signs in with the login from the principal's Students page (key icon) to try the student home.
# Optional: student photos. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to server/.env
# (Cloudinary dashboard > Settings > API Keys). Without them everything works and photo upload says it is not set up yet.
# Photo sizes and compression limits: client/src/config/mediaConfig.ts and server/src/config/mediaConfig.ts.
npm run dev                 # http://localhost:5050

# Web (second terminal)
cd client
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173 (proxies /api to the API)
```

Checks: `npm run typecheck`, `npm test`, `npm run build` in each package.

Start with [ai/overview.md](ai/overview.md).

## Deploying (Render)

`render.yaml` defines two environments, each a single web service that serves the API and the built web app:

| Environment | Branch   | Service         |
| ----------- | -------- | --------------- |
| Production  | `master` | `edustats-prod` |
| Development | `dev`    | `edustats-dev`  |

1. Render dashboard > New > Blueprint > select this repo. Render creates both services.
2. Fill the values it asks for (`MONGODB_URI`, `CLIENT_ORIGIN` = the service's own URL, `CREDENTIAL_ENCRYPTION_KEY`, Cloudinary keys). Use a separate MongoDB database for each environment.
3. Work on `dev`, open a pull request into `master` to release. GitHub Actions runs typecheck, tests and build; Render deploys a branch only after its checks pass.
