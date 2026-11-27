import { beforeEach, describe, expect, it } from 'vitest';
import { ApiError, ErrorCodes } from '@/services/api/apiError';
import { useNotificationStore } from '@/store/notificationStore';
import { notificationService } from './notificationService';

const messages = () => useNotificationStore.getState().items.map((i) => i.message);

beforeEach(() => {
  notificationService.reset();
  useNotificationStore.setState({ items: [] });
});

describe('notificationService.error', () => {
  it('shows one toast when several requests fail with the same error', () => {
    for (let i = 0; i < 5; i++) {
      notificationService.error(new ApiError(ErrorCodes.Network, 'Cannot reach the server.'));
    }
    expect(messages()).toEqual(['Cannot reach the server.']);
  });

  it('shows distinct errors separately', () => {
    notificationService.error(new ApiError(ErrorCodes.Network, 'Cannot reach the server.'));
    notificationService.error(new ApiError(ErrorCodes.Forbidden, 'No permission.'));
    expect(messages()).toHaveLength(2);
  });

  it('ignores cancellations and session-managed errors', () => {
    notificationService.error(new ApiError(ErrorCodes.Cancelled, 'cancelled'));
    notificationService.error(new ApiError(ErrorCodes.SessionExpired, 'expired'));
    const handled = new ApiError(ErrorCodes.Forbidden, 'handled');
    handled.handledBySession = true;
    notificationService.error(handled);
    expect(messages()).toEqual([]);
  });
});
