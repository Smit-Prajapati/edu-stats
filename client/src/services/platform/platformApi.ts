import { apiClient } from '@/services/api/apiClient';
import { createQueryKeys } from '@/services/api/queryKeys';
import type { Paginated } from '@/types/domain';

export type SchoolStatus = 'pending' | 'active' | 'suspended';

export interface PlatformSchool {
  id: string;
  name: string;
  status: SchoolStatus;
  createdAt: string;
  principal: { name: string; email: string } | null;
}

export const platformKeys = createQueryKeys('platform-schools');

/** Platform (super admin) endpoints. */
export const platformApi = {
  async schools(
    params: { page: number; pageSize: number; status?: string; search?: string; sort?: string; order?: 'asc' | 'desc' },
    signal?: AbortSignal,
  ): Promise<Paginated<PlatformSchool>> {
    const res = await apiClient.get<Paginated<PlatformSchool>>('/platform/schools', { params, signal });
    return res.data;
  },

  async setStatus(id: string, status: 'active' | 'suspended'): Promise<void> {
    await apiClient.patch(`/platform/schools/${id}/status`, { status });
  },
};
