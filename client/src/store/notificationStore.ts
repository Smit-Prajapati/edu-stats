import { create } from 'zustand';

export type NotificationType = 'error' | 'success' | 'info' | 'warning';

export interface Notification {
  id: number;
  type: NotificationType;
  message: string;
}

interface NotificationState {
  items: Notification[];
  push: (n: Omit<Notification, 'id'>) => number;
  dismiss: (id: number) => void;
}

let nextId = 1;

/** UI state for the toast viewport. Use `notificationService`, not this store, to raise notifications. */
export const useNotificationStore = create<NotificationState>((set) => ({
  items: [],
  push: (n) => {
    const id = nextId++;
    set((s) => ({ items: [...s.items, { ...n, id }] }));
    return id;
  },
  dismiss: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
}));
