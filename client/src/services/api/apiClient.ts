import { apiClient } from './httpClients';
import { installAuthInterceptors } from './interceptors/authInterceptors';

installAuthInterceptors(apiClient);

/** Feature API services import this. Always pass TanStack Query's `signal` through to requests. */
export { apiClient };
