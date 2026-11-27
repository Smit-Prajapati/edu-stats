import { apiClient } from '@/services/api/apiClient';
import { createQueryKeys } from '@/services/api/queryKeys';
import type { IssuedCredentials, Paginated, SmartboardInput, SmartboardItem } from '@/types/domain';

interface Envelope<T> {
  data: T;
}

export const smartboardKeys = createQueryKeys('smartboards');

export interface SmartboardListParams {
  page: number;
  pageSize: number;
  search?: string;
  /** Comma-separated: active, inactive. Omit for every board. */
  status?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

/** Managing smartboards (principal / school admin). The board screen itself reads through `boardApi`. */
export const smartboardsApi = {
  async list(params: SmartboardListParams, signal?: AbortSignal): Promise<Paginated<SmartboardItem>> {
    const res = await apiClient.get<Paginated<SmartboardItem>>('/smartboards', { params, signal });
    return res.data;
  },
  async create(input: SmartboardInput): Promise<{ smartboard: SmartboardItem; credentials: IssuedCredentials }> {
    const res = await apiClient.post<Envelope<{ smartboard: SmartboardItem; credentials: IssuedCredentials }>>('/smartboards', input);
    return res.data.data;
  },
  async update(id: string, input: SmartboardInput): Promise<SmartboardItem> {
    const res = await apiClient.patch<Envelope<SmartboardItem>>(`/smartboards/${id}`, input);
    return res.data.data;
  },
  async deactivate(id: string): Promise<void> {
    await apiClient.post(`/smartboards/${id}/deactivate`);
  },
  async reactivate(id: string): Promise<void> {
    await apiClient.post(`/smartboards/${id}/reactivate`);
  },
  /** A new generated password; the board has to sign in again with it. */
  async resetPassword(id: string): Promise<IssuedCredentials> {
    const res = await apiClient.post<Envelope<IssuedCredentials>>(`/smartboards/${id}/reset-password`);
    return res.data.data;
  },
};
