import { create } from "zustand";
import type { SpriteName } from "@/components/pixel/PixelArt";

/**
 * Achievement-style toasts. Only push one for something that really happened
 * (nickname verified, voucher applied, item added to cart). Never for fake activity.
 */
export interface Achievement {
  id: number;
  title: string;
  detail?: string;
  sprite?: SpriteName;
  tone?: "default" | "error";
}

interface ToastState {
  items: Achievement[];
  push: (a: Omit<Achievement, "id">) => void;
  dismiss: (id: number) => void;
}

let seq = 0;

export const useToastStore = create<ToastState>((set, get) => ({
  items: [],
  push: (a) => {
    const id = ++seq;
    set({ items: [...get().items.slice(-2), { ...a, id }] });
    setTimeout(() => get().dismiss(id), a.tone === "error" ? 7000 : 4000);
  },
  dismiss: (id) => set({ items: get().items.filter((t) => t.id !== id) }),
}));

export const achievement = (a: Omit<Achievement, "id">) => useToastStore.getState().push(a);
