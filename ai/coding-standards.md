# Coding standards

- TypeScript strict everywhere; avoid `any`; no silent error suppression.
- **Styling and UI**: Material UI only (see `design-system.md`). Every visible element is an MUI component, used through `components/common`; no raw HTML elements, no `style={}`, no `sx={}`, no Tailwind, no styled-components. Reusable pieces live in `components/common`; style them with `styled(MuiComponent)` from `@/styles/styled` using theme tokens (`theme.app.colors.*`, `theme.spacing(n)`) and transient `$props`. No hard-coded colours or sizes.
- **Components**: reusable, generic pieces go in `components/common`; feature pieces in `components/<feature>`. Do not promote to `common` until there is real cross-feature reuse.
- **Pages** compose components and call a page-level data hook; they hold no business logic.
- **No raw API calls in components.** Feature API services are plain typed functions that accept an `AbortSignal`; they never show toasts or touch stores.
- **Loading**: skeletons for data, never full-page spinners. Fixed labels/controls render for real while loading.
- **Naming**: no product name in identifiers. Files: `PascalCase.tsx` components, `camelCase.ts` modules, `x.service.ts` on the server.
- **Tests**: add/adjust tests when business logic changes. Prioritise auth, authorization, tenancy, ranking/points rules.
- No dead code, unused files or leftover debug logging. The build (`npm run build` in both packages) must pass.
- Prefer small, focused changes; update `ai/` docs in the same change when a rule, schema or API changes.
