# Roadmap

1. **Foundation** (current): structure, design system, auth/session, tenancy, then registration, academic years, classes, subjects, teachers, students.
2. **Academic engine**: tests, marks entry (spreadsheet UI, CSV paste/import, autosave), publication, attachments, calculations, audit logs.
3. **Gamification**: point rules, ledger, leaderboards, achievements/badges, improvement tracking.
4. **Smartboard**: board logins (role `display`), fullscreen rotating UI (done); themes, real-time push, announcements (later).
5. **Student experience**: home, results, points, achievements, rewards and redemptions (done); charts, profile (later).
6. **Advanced**: year-end promotion (done); reports + PDF/Excel export, announcements, notifications, optional parent portal (not started).

Deferred: WhatsApp/SMS, payments.

## Remaining Phase 1 setup
ESLint + Prettier configs, DB-backed API integration tests (use stubs or a locally installed MongoDB; avoid heavy downloads), file storage provider choice, deployment config, email provider for verification/invites.
