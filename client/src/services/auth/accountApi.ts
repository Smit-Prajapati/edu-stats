import { apiClient } from '@/services/api/apiClient';

/** Account actions for the signed-in user (uses the authenticated client, unlike the bare login/refresh calls). */
export const accountApi = {
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiClient.post('/auth/change-password', { currentPassword, newPassword });
  },
};
