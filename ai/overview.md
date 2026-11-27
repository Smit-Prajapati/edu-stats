# Overview

A multi-tenant SaaS for schools focused on **academic performance, motivation and gamification**: tests and marks, rankings, configurable achievement points, leaderboards, badges, rewards and classroom smartboard displays.

It is **not** a School ERP/SMS. Do not add fees, attendance, timetables, transport or messaging.

## Experiences
Super Admin (platform) · Principal / School Admin · Teacher · Student · Smartboard display · Parent (optional, future).

## Status
Phase 1 (Foundation) is in progress. See [roadmap.md](roadmap.md) for what exists and what does not, and [features.md](features.md) for per-feature status.

## Read first
1. [architecture.md](architecture.md) and [project-structure.md](project-structure.md)
2. [coding-standards.md](coding-standards.md)
3. The doc for the area you are touching (auth, data-management, business-rules...).

## Branding
The product name is a placeholder. It lives only in `client/src/config/appConfig.ts` and the server `APP_NAME` env var. Never put it in identifiers, routes, collections, package names or business logic.
