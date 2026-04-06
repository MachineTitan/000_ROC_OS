import { create } from 'zustand';
import { User } from 'firebase/auth';

interface AppState {
  user: User | null;
  isAuthReady: boolean;
  setUser: (user: User | null) => void;
  setAuthReady: (ready: boolean) => void;
  activePanel: 'rolodex' | 'chat' | 'tools';
  setActivePanel: (panel: 'rolodex' | 'chat' | 'tools') => void;
  isListening: boolean;
  setIsListening: (isListening: boolean) => void;
  isPlaying: boolean;
  setIsPlaying: (isPlaying: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  isAuthReady: false,
  setUser: (user) => set({ user }),
  setAuthReady: (ready) => set({ isAuthReady: ready }),
  activePanel: 'chat',
  setActivePanel: (panel) => set({ activePanel: panel }),
  isListening: false,
  setIsListening: (isListening) => set({ isListening }),
  isPlaying: false,
  setIsPlaying: (isPlaying) => set({ isPlaying }),
}));
