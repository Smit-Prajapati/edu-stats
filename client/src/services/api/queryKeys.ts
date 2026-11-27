/**
 * Consistent query-key factory: ['students'] / ['students','list',filters] / ['students','detail',id].
 * Invalidating `keys.all` refreshes every view of that resource.
 */
export const createQueryKeys = <T extends string>(resource: T) => ({
  all: [resource] as const,
  list: (filters: object = {}) => [resource, 'list', filters] as const,
  detail: (id: string) => [resource, 'detail', id] as const,
});

export const authKeys = createQueryKeys('auth');
