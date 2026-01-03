import { create } from 'zustand';

interface NotificationState {
  open: boolean;
  message: string;
  severity: 'success' | 'error' | 'info' | 'warning';
  notify: (message: string, severity?: 'success' | 'error' | 'info' | 'warning') => void;
  close: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  open: false,
  message: '',
  severity: 'info',
  notify: (message, severity = 'info') => set({ open: true, message, severity }),
  close: () => set({ open: false }),
}));

