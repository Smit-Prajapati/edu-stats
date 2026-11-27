# Architecture

```
Browser (React SPA) ──/api──▶ Express API ──▶ MongoDB
        ▲                          │
        └────── Socket.IO ◀────────┘   (per-school rooms; display namespace in Phase 4)
```

- **Client**: React + Vite + TypeScript, Material UI (Emotion) with our own design tokens, React Router, TanStack Query (server state), Zustand (client state), Axios.
- **Server**: Express 5 + TypeScript (CommonJS output), Mongoose, Zod validation, JWT access tokens, opaque rotating refresh tokens.
- **Separation of concerns on the server**: routes → controller (HTTP only) → service (business rules) → model/repository (data). Cross-module access goes through a module's `index.ts`.
- **Same-origin by design**: in development Vite proxies `/api` and `/socket.io` to the API; in production serve both behind one origin/reverse proxy. This keeps the HTTP-only refresh cookie simple and CSRF-safe (`SameSite=Lax`, POST-only refresh).
- **The server is the authority** on authorization, tenancy, business rules and session validity. The client never decides security.

## Dependency direction (client)
`pages → components → (common) ; pages → hooks/services ; services → store/config`. `services/session/sessionManager` never imports UI; the router registers a navigator function at startup.

## Module boundaries
Features must not import another feature's internals. Share through a module `index.ts` (server) or `components/common` (client, only when genuinely cross-feature).
