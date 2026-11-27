import { apiClient } from '@/services/api/apiClient';
import { createQueryKeys } from '@/services/api/queryKeys';
import type { Paginated, RewardInput, RewardItem, StaffRedemption } from '@/types/domain';

interface Envelope<T> {
  data: T;
}

export const rewardKeys = createQueryKeys('rewards');
export const redemptionKeys = createQueryKeys('redemptions');

export interface RewardListParams {
  page: number;
  pageSize: number;
  search?: string;
  /** Comma-separated: active, inactive. Omit for every reward. */
  status?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface RedemptionListParams {
  page: number;
  pageSize: number;
  search?: string;
  /** Comma-separated redemption statuses. Omit for every status. */
  status?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export type RedemptionDecision = 'approve' | 'reject' | 'fulfil';

/** The rewards a school offers (principal / school admin). */
export const rewardsApi = {
  async list(params: RewardListParams, signal?: AbortSignal): Promise<Paginated<RewardItem>> {
    const res = await apiClient.get<Paginated<RewardItem>>('/rewards', { params, signal });
    return res.data;
  },
  async create(input: RewardInput): Promise<RewardItem> {
    const res = await apiClient.post<Envelope<RewardItem>>('/rewards', input);
    return res.data.data;
  },
  async update(id: string, input: RewardInput): Promise<RewardItem> {
    const res = await apiClient.patch<Envelope<RewardItem>>(`/rewards/${id}`, input);
    return res.data.data;
  },
  async setActive(id: string, active: boolean): Promise<RewardItem> {
    const res = await apiClient.post<Envelope<RewardItem>>(`/rewards/${id}/${active ? 'reactivate' : 'deactivate'}`);
    return res.data.data;
  },
};

/** The redemption queue (principals, school admins, and teachers for their own classes' students). */
export const redemptionsApi = {
  async list(params: RedemptionListParams, signal?: AbortSignal): Promise<Paginated<StaffRedemption>> {
    const res = await apiClient.get<Paginated<StaffRedemption>>('/redemptions', { params, signal });
    return res.data;
  },
  async decide(id: string, decision: RedemptionDecision, reason = ''): Promise<StaffRedemption> {
    const res = await apiClient.post<Envelope<StaffRedemption>>(`/redemptions/${id}/${decision}`, { reason });
    return res.data.data;
  },
};
