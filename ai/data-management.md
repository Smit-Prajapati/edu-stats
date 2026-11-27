# Client data management

- **Server state → TanStack Query. Client/UI state → Zustand.** Do not copy API responses into Zustand. Current stores: `authStore` (session, memory only), `themeStore` (persisted preference), `notificationStore` (toasts).
- **API services** (`services/<feature>/<feature>Api.ts`): typed functions using `apiClient`, accepting `signal?: AbortSignal`. No toasts, no store writes, no UI logic.
- **Query keys**: `createQueryKeys('students')` → `['students','list',filters]`, `['students','detail',id]`.
- **Queries**: `queryFn: ({ signal }) => api.getAll(signal)`. Query cancellation on unmount is automatic when a query loses its last observer; shared queries still in use are not cancelled. Cancellations normalise to `CANCELLED` and are never toasted.
- **Page data hook** (`pages/<x>/use<X>PageData.ts`) coordinates a page's independent queries and exposes data + loading/error states. Share with deep children through a page-local context (`<X>PageProvider`) only when props get unwieldy; never via global Zustand.
- **Mutations**: invalidate the affected keys on success; optimistic updates only where safe, with rollback in `onError`.
- **Session end** clears the query cache and runs resetters registered via `sessionManager.onSessionEnd`. Any new user-specific Zustand store must register a reset there.
- Defaults: `staleTime` 30 s, no retry on 4xx, max 2 retries otherwise.
