# Error handling & notifications

## Server
Throw `AppError` (status + stable `code` + safe message). `errorHandler` is the only place that formats responses; unknown errors become `500 INTERNAL_ERROR` with a generic message (stack traces are only logged).

## Client
1. Axios failures are normalised into `ApiError` (`services/api/apiError.ts`): network, timeout, cancelled, or server `code`. 5xx messages are replaced with a friendly one.
2. `queryClient` has global `QueryCache`/`MutationCache` `onError` handlers that call `notificationService.error`. They skip: failed **background refetches** (cached data still shown), `meta.silent` queries/mutations (component renders the error itself, e.g. login form), cancellations, and session errors owned by `sessionManager`.
3. `notificationService` **dedupes by error code** within a 5 s window: five parallel network failures → one toast; a different actionable error (e.g. Forbidden) still shows. Generic notifications dedupe by key or type+message.
4. Components still get `error` from their queries and must render error/retry UI. Errors are not swallowed.
5. API service functions never show toasts.

Tests: `apiError.test.ts`, `notificationService.test.ts`, `authInterceptors.test.ts`.
