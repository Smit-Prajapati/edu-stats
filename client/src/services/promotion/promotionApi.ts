import { apiClient } from '@/services/api/apiClient';
import { createQueryKeys } from '@/services/api/queryKeys';
import type { PromotionClass, PromotionInput, PromotionOverview, PromotionResult, PromotionStudent } from '@/types/domain';

interface Envelope<T> {
  data: T;
}

export const promotionKeys = createQueryKeys('promotion');

export const promotionApi = {
  async overview(signal?: AbortSignal): Promise<PromotionOverview> {
    const res = await apiClient.get<Envelope<PromotionOverview>>('/promotion/overview', { signal });
    return res.data.data;
  },
  async classes(signal?: AbortSignal): Promise<PromotionClass[]> {
    const res = await apiClient.get<Envelope<PromotionClass[]>>('/promotion/classes', { signal });
    return res.data.data;
  },
  async students(classId: string, signal?: AbortSignal): Promise<PromotionStudent[]> {
    const res = await apiClient.get<Envelope<PromotionStudent[]>>(`/promotion/classes/${classId}/students`, { signal });
    return res.data.data;
  },
  async run(input: PromotionInput): Promise<PromotionResult> {
    const res = await apiClient.post<Envelope<PromotionResult>>('/promotion/run', input);
    return res.data.data;
  },
};
