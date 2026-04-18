import { create } from 'zustand';
import { getDashboardStats } from '../services/api';

interface GlobalState {
  stats: any | null;
  loading: boolean;
  fetchStats: () => Promise<void>;
  pendingCount: number;
}

export const useStore = create<GlobalState>((set) => ({
  stats: null,
  loading: false,
  pendingCount: 0,
  fetchStats: async () => {
    set({ loading: true });
    try {
      const res = await getDashboardStats();
      set({ 
        stats: res.data, 
        pendingCount: res.data.pending_detections || 0,
        loading: false 
      });
    } catch (err) {
      console.error('Failed to fetch stats', err);
      set({ loading: false });
    }
  },
}));
