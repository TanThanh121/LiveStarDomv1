import { create } from 'zustand';

interface User {
  id: string;
  username: string;
  role: string;
  avatar?: string | null;
  isStreamer?: boolean;
  streamKey?: string;
}

interface UserState {
  user: User | null;
  setUser: (user: User | null) => void;
}

export const useUserStore = create<UserState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
}));
