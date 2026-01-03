import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { BASE_URL } from "../constants/api";

interface SettingsState {
  apiBase: string;
  setApiBase: (base: string) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      apiBase: BASE_URL,
      setApiBase: (apiBase) => set({ apiBase }),
    }),
    {
      name: "mahjong-settings",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ apiBase: state.apiBase }),
    }
  )
);

